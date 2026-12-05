export interface VisitingCardVCardInput {
  name: string;
  role?: string;
  bio?: string;
  pageUrl?: string;
  websiteUrl?: string;
}

function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function splitNameParts(fullName: string): { given: string; family: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { given: parts[0] ?? "", family: "" };
  }
  const family = parts[parts.length - 1] ?? "";
  const given = parts.slice(0, -1).join(" ");
  return { given, family };
}

/**
 * Generates a vCard 3.0 payload strictly from public profile fields explicitly
 * authored on the visiting card. Never includes an owner account email.
 */
export function buildVisitingCardVCard(input: VisitingCardVCardInput): string {
  const cleanName = input.name.trim() || "Visiting Card";
  const { given, family } = splitNameParts(cleanName);

  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCardValue(cleanName)}`,
    `N:${escapeVCardValue(family)};${escapeVCardValue(given)};;;`,
  ];

  if (input.role?.trim()) {
    lines.push(`TITLE:${escapeVCardValue(input.role.trim())}`);
  }

  if (input.bio?.trim()) {
    lines.push(`NOTE:${escapeVCardValue(input.bio.trim())}`);
  }

  if (input.pageUrl?.trim()) {
    lines.push(`URL:${escapeVCardValue(input.pageUrl.trim())}`);
  }

  if (
    input.websiteUrl?.trim() &&
    input.websiteUrl.trim() !== input.pageUrl?.trim()
  ) {
    lines.push(`URL:${escapeVCardValue(input.websiteUrl.trim())}`);
  }

  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

export function sanitizeVCardFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "visiting-card"}.vcf`;
}
