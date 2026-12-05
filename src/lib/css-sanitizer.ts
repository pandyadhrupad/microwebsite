import postcss, { type AtRule, type Declaration, type Root, type Rule } from "postcss";

export const MAX_CUSTOM_CSS_BYTES = 12 * 1024; // 12 KB
export const MAX_CUSTOM_CSS_Z_INDEX = 50;

export interface CssSanitizeResult {
  css: string;
  warnings: string[];
  truncated: boolean;
}

export interface CssSanitizeOptions {
  allowedAssetOrigins?: string[];
}

const FORBIDDEN_AT_RULES = new Set([
  "import",
  "charset",
  "namespace",
  "font-face",
  "document",
  "page",
]);

const ALLOWED_CONTAINER_AT_RULES = new Set(["media", "supports", "layer"]);
const KEYFRAME_AT_RULES = new Set(["keyframes", "-webkit-keyframes"]);
const FORBIDDEN_PROPERTIES = new Set([
  "behavior",
  "-moz-binding",
  "-webkit-binding",
]);

const URL_FUNCTION_REGEX = /url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;

function sanitizePageIdForSelector(pageId: string): string {
  const cleaned = pageId.replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.length > 0 ? cleaned : "default";
}

function truncateToMaxUtf8Bytes(input: string, maxBytes: number): {
  value: string;
  truncated: boolean;
} {
  const encoder = new TextEncoder();
  const encoded = encoder.encode(input);
  if (encoded.byteLength <= maxBytes) {
    return { value: input, truncated: false };
  }

  let end = maxBytes;
  // Walk back from any UTF-8 continuation bytes (10xxxxxx) so we do not split a multibyte char.
  while (end > 0 && (encoded[end]! & 0xc0) === 0x80) {
    end -= 1;
  }
  const decoder = new TextDecoder();
  return {
    value: decoder.decode(encoded.subarray(0, end)),
    truncated: true,
  };
}

function stripDangerousSequences(input: string): string {
  // Strip ASCII control characters except tab, LF, CR.
  const withoutControls = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  // Prevent breaking out of a <style> tag.
  return withoutControls.replace(/<\s*\/\s*style/gi, "");
}

function isAllowedUrl(rawUrl: string, allowedAssetOrigins: string[]): boolean {
  const trimmed = rawUrl.trim();
  if (trimmed === "") {
    return true;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:")
  ) {
    return false;
  }

  if (allowedAssetOrigins.length === 0) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      allowedAssetOrigins.includes(parsed.origin)
    );
  } catch {
    return false;
  }
}

function sanitizeDeclaration(
  decl: Declaration,
  allowedAssetOrigins: string[],
  warnings: string[],
): boolean {
  const prop = decl.prop.trim().toLowerCase();
  const value = decl.value.trim();
  const lowerValue = value.toLowerCase();

  if (FORBIDDEN_PROPERTIES.has(prop)) {
    warnings.push(`Removed unsupported property "${decl.prop}".`);
    return false;
  }

  if (
    lowerValue.includes("expression(") ||
    lowerValue.includes("javascript:") ||
    lowerValue.includes("vbscript:") ||
    lowerValue.includes("-moz-binding")
  ) {
    warnings.push(`Removed unsafe CSS value in "${decl.prop}".`);
    return false;
  }

  if (/url\s*\(/i.test(value)) {
    let blockedUrl = false;
    URL_FUNCTION_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = URL_FUNCTION_REGEX.exec(value)) !== null) {
      const target = match[2] ?? "";
      if (!isAllowedUrl(target, allowedAssetOrigins)) {
        blockedUrl = true;
        break;
      }
    }
    if (blockedUrl) {
      warnings.push(
        `Removed url(...) in "${decl.prop}" (external or data URLs are blocked).`,
      );
      return false;
    }
  }

  if (prop === "position" && lowerValue === "fixed") {
    decl.value = "relative";
    warnings.push(
      `Downgraded "position: fixed" to "position: relative" to keep editor and page controls accessible.`,
    );
  }

  if (prop === "z-index") {
    if (/^[+-]?\d+$/.test(value)) {
      const numeric = Number.parseInt(value, 10);
      if (numeric > MAX_CUSTOM_CSS_Z_INDEX) {
        decl.value = String(MAX_CUSTOM_CSS_Z_INDEX);
        warnings.push(
          `Clamped z-index ${numeric} to ${MAX_CUSTOM_CSS_Z_INDEX}.`,
        );
      } else if (numeric < -10) {
        decl.value = "-10";
        warnings.push("Clamped z-index below -10 to -10.");
      }
    } else if (lowerValue !== "auto" && lowerValue !== "inherit") {
      warnings.push(`Removed non-numeric z-index value "${value}".`);
      return false;
    }
  }

  return true;
}

function scopeSelector(selector: string, scopePrefix: string): string | null {
  const trimmed = selector.trim();
  if (!trimmed) {
    return null;
  }

  // Remap leading root-like tokens (`html`, `body`, `:root`, `.micro-page-root`)
  // onto the scoped root selector, even when chained (e.g., `html body .card`).
  const rootTokenPattern =
    /^(?:html|body|:root|\.micro-page-root)(?=$|[\s>+~.#[:])/i;
  let remaining = trimmed;
  let matchedRoot = false;

  while (rootTokenPattern.test(remaining)) {
    matchedRoot = true;
    remaining = remaining.replace(rootTokenPattern, "");
    // Strip simple class/id qualifiers attached directly to html/body/:root (e.g. body.dark)
    if (remaining.startsWith(".") || remaining.startsWith("#")) {
      remaining = remaining.replace(/^[.#][a-zA-Z0-9_-]+/, "");
    }
    remaining = remaining.trimStart();
  }

  if (matchedRoot) {
    if (!remaining) {
      return scopePrefix;
    }
    if (/^[>+~]/.test(remaining)) {
      return `${scopePrefix} ${remaining}`;
    }
    if (remaining.startsWith(":") || remaining.startsWith("[")) {
      return `${scopePrefix}${remaining}`;
    }
    return `${scopePrefix} ${remaining}`;
  }

  return `${scopePrefix} ${trimmed}`;
}

function sanitizeRule(
  rule: Rule,
  scopePrefix: string,
  allowedAssetOrigins: string[],
  warnings: string[],
  scopeSelectors: boolean,
): boolean {
  const keptDeclarations: Declaration[] = [];
  rule.each((node) => {
    if (node.type === "decl") {
      if (sanitizeDeclaration(node, allowedAssetOrigins, warnings)) {
        keptDeclarations.push(node);
      } else {
        node.remove();
      }
    } else {
      node.remove();
    }
  });

  if (keptDeclarations.length === 0) {
    return false;
  }

  if (scopeSelectors) {
    const scopedSelectors = rule.selectors
      .map((selector) => scopeSelector(selector, scopePrefix))
      .filter((item): item is string => item !== null);

    if (scopedSelectors.length === 0) {
      return false;
    }
    rule.selector = scopedSelectors.join(", ");
  }

  return true;
}

function sanitizeContainerNodes(
  container: Root | AtRule,
  scopePrefix: string,
  allowedAssetOrigins: string[],
  warnings: string[],
  scopeSelectors: boolean,
): void {
  const children = [...(container.nodes ?? [])];
  for (const node of children) {
    if (node.type === "comment") {
      node.remove();
      continue;
    }

    if (node.type === "rule") {
      const keep = sanitizeRule(
        node,
        scopePrefix,
        allowedAssetOrigins,
        warnings,
        scopeSelectors,
      );
      if (!keep) {
        node.remove();
      }
      continue;
    }

    if (node.type === "atrule") {
      const name = node.name.trim().toLowerCase();
      if (FORBIDDEN_AT_RULES.has(name)) {
        warnings.push(`Removed disallowed @${name} rule.`);
        node.remove();
        continue;
      }

      if (ALLOWED_CONTAINER_AT_RULES.has(name)) {
        sanitizeContainerNodes(
          node,
          scopePrefix,
          allowedAssetOrigins,
          warnings,
          true,
        );
        if (!node.nodes || node.nodes.length === 0) {
          node.remove();
        }
        continue;
      }

      if (KEYFRAME_AT_RULES.has(name)) {
        sanitizeContainerNodes(
          node,
          scopePrefix,
          allowedAssetOrigins,
          warnings,
          false,
        );
        if (!node.nodes || node.nodes.length === 0) {
          node.remove();
        }
        continue;
      }

      warnings.push(`Removed unsupported @${name} at-rule.`);
      node.remove();
    }
  }
}

/**
 * Parses, sanitizes, and scopes user custom CSS under
 * `.micro-page-root[data-page-id="<pageId>"]` using PostCSS AST traversal.
 */
export function sanitizeAndScopeCustomCss(
  rawCss: string | undefined,
  pageId: string,
  options?: CssSanitizeOptions,
): CssSanitizeResult {
  if (!rawCss || !rawCss.trim()) {
    return { css: "", warnings: [], truncated: false };
  }

  const warnings: string[] = [];
  const cleaned = stripDangerousSequences(rawCss);
  if (cleaned !== rawCss) {
    warnings.push("Removed disallowed control characters or </style> sequences.");
  }

  const { value: boundedCss, truncated } = truncateToMaxUtf8Bytes(
    cleaned,
    MAX_CUSTOM_CSS_BYTES,
  );
  if (truncated) {
    warnings.push("Custom CSS exceeded 12 KB and was truncated.");
  }

  let root: Root;
  try {
    root = postcss.parse(boundedCss);
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Could not parse CSS.";
    return {
      css: "",
      warnings: [...warnings, `Invalid CSS syntax: ${reason}`],
      truncated,
    };
  }

  const safePageId = sanitizePageIdForSelector(pageId);
  const scopePrefix = `.micro-page-root[data-page-id="${safePageId}"]`;
  const allowedOrigins = options?.allowedAssetOrigins ?? [];

  sanitizeContainerNodes(root, scopePrefix, allowedOrigins, warnings, true);

  const output = stripDangerousSequences(root.toString().trim());
  const uniqueWarnings = Array.from(new Set(warnings));

  return {
    css: output,
    warnings: uniqueWarnings,
    truncated,
  };
}
