import Link from "next/link";
import type { CSSProperties } from "react";
import { LayoutGrid, Sparkles } from "lucide-react";
import { sanitizeAndScopeCustomCss } from "@/lib/css-sanitizer";
import { getThemePreset } from "@/lib/themes";
import type { PageDocument } from "@/widgets/registry";
import type { LayoutMode } from "@/widgets/schema";
import { BentoGrid } from "./BentoGrid";
import { CanvasSurface } from "./CanvasSurface";

interface PageRendererProps {
  pageId: string;
  handle: string;
  document: PageDocument;
  activeMode?: LayoutMode;
  showModeSwitch?: boolean;
  modeBasePath?: string;
}

export function PageRenderer({
  pageId,
  handle,
  document,
  activeMode,
  showModeSwitch = true,
  modeBasePath,
}: PageRendererProps) {
  const resolvedModeBasePath = modeBasePath ?? `/${handle}`;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const resolvedPageUrl =
    resolvedModeBasePath === "/preview"
      ? `${appUrl}/preview`
      : `${appUrl}/${handle}`;
  const mode = activeMode ?? document.mode;
  const preset = getThemePreset(document.theme.preset);
  const { css: scopedCustomCss } = sanitizeAndScopeCustomCss(
    document.theme.customCss,
    pageId,
  );

  const rootStyle = {
    "--mp-bg": document.theme.backgroundColor ?? preset.pageBackground,
    "--mp-fg": document.theme.textColor ?? preset.pageForeground,
    "--mp-surface-bg": preset.surfaceBackground,
    "--mp-surface-border": preset.surfaceBorder,
    "--mp-accent": document.theme.accentColor ?? preset.accentColor,
    "--mp-accent-fg": preset.accentForeground,
    "--mp-muted-fg": preset.mutedForeground,
    backgroundColor: "var(--mp-bg)",
    color: "var(--mp-fg)",
    backgroundImage: preset.backgroundPattern,
    backgroundSize: document.theme.preset === "brutalist-ink" ? "24px 24px" : "20px 20px",
  } as CSSProperties;

  return (
    <div
      className="micro-page-root min-h-screen w-full px-4 py-6 sm:px-6 sm:py-10"
      data-page-id={pageId}
      data-layout-mode={mode}
      data-theme-preset={document.theme.preset}
      style={rootStyle}
    >
      {scopedCustomCss ? <style>{scopedCustomCss}</style> : null}
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6">
        {/* Compact Public Page Top Bar */}
        <nav
          aria-label="Page display mode"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 backdrop-blur-sm"
          style={{
            backgroundColor: "var(--mp-surface-bg)",
            borderColor: "var(--mp-surface-border)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="text-xs font-bold uppercase tracking-widest no-underline opacity-75 hover:opacity-100"
              style={{ color: "var(--mp-fg)" }}
            >
              PaperCard
            </Link>
            <span aria-hidden="true" className="opacity-30">
              /
            </span>
            <span className="text-sm font-semibold">@{handle}</span>
          </div>

          {showModeSwitch ? (
            <div
              className="inline-flex items-center gap-1 rounded-full border p-1"
              style={{ borderColor: "var(--mp-surface-border)" }}
            >
              <Link
                href={`${resolvedModeBasePath}?mode=canvas`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold no-underline transition-colors"
                style={
                  mode === "canvas"
                    ? {
                        backgroundColor: "var(--mp-accent)",
                        color: "var(--mp-accent-fg)",
                      }
                    : { color: "var(--mp-muted-fg)" }
                }
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Canvas</span>
              </Link>
              <Link
                href={`${resolvedModeBasePath}?mode=bento`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold no-underline transition-colors"
                style={
                  mode === "bento"
                    ? {
                        backgroundColor: "var(--mp-accent)",
                        color: "var(--mp-accent-fg)",
                      }
                    : { color: "var(--mp-muted-fg)" }
                }
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Bento Card</span>
              </Link>
            </div>
          ) : null}
        </nav>

        {/* Canvas Identity Banner */}
        {mode === "canvas" ? (
          <header className="flex flex-col gap-1 px-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">
                {document.profile.displayName}
              </h1>
              {document.profile.badgeText ? (
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--mp-accent)",
                    color: "var(--mp-accent-fg)",
                  }}
                >
                  {document.profile.badgeText}
                </span>
              ) : null}
            </div>
            {document.profile.tagline ? (
              <p
                className="m-0 text-sm sm:text-base"
                style={{ color: "var(--mp-muted-fg)" }}
              >
                {document.profile.tagline}
              </p>
            ) : null}
          </header>
        ) : null}

        {/* Active Dual-Mode Body */}
        <main>
          {mode === "canvas" ? (
            <CanvasSurface
              widgets={document.widgets}
              canvasConfig={document.canvasConfig}
              pageId={pageId}
              handle={handle}
              pageUrl={resolvedPageUrl}
              isPreview={pageId === "editor-draft"}
            />
          ) : (
            <BentoGrid
              pageId={pageId}
              handle={handle}
              profile={document.profile}
              widgets={document.widgets}
              pageUrl={resolvedPageUrl}
              isPreview={pageId === "editor-draft"}
            />
          )}
        </main>
      </div>
    </div>
  );
}
