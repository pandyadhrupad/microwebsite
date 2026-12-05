"use client";

import { Check, Copy, Download, ExternalLink, RotateCw } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { buildQrSvgData } from "@/lib/qr";
import { buildVisitingCardVCard, sanitizeVCardFilename } from "@/lib/vcard";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import type { FlipCardFontFamily, FlipCardProps } from "./schema";

const FONT_FAMILY_MAP: Record<FlipCardFontFamily, string> = {
  sans: "var(--font-sans)",
  serif: "var(--font-serif)",
  mono: "var(--font-mono)",
  hand: "var(--font-handwritten)",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "PC";
  }
  if (parts.length === 1) {
    return (parts[0] ?? "PC").slice(0, 2).toUpperCase();
  }
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

export function FlipVisitingCardRenderer({
  props,
  style,
  mode,
  pageUrl,
}: WidgetRendererProps<FlipCardProps>) {
  const [isFlipped, setIsFlipped] = useState(props.defaultSide === "back");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liveUrl, setLiveUrl] = useState<string>(
    pageUrl ?? props.websiteUrl ?? "https://example.com",
  );

  useEffect(() => {
    setIsFlipped(props.defaultSide === "back");
  }, [props.defaultSide]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [props.avatarUrl]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (pageUrl) {
      try {
        const parsed = new URL(pageUrl);
        if (window.location.origin && parsed.hostname === "localhost") {
          setLiveUrl(`${window.location.origin}${parsed.pathname}`);
          return;
        }
        setLiveUrl(pageUrl);
        return;
      } catch {
        // Fallback to window location below.
      }
    }
    setLiveUrl(`${window.location.origin}${window.location.pathname}`);
  }, [pageUrl]);

  const inlineStyle = buildWidgetInlineStyle(style);
  const resolvedFontFamily =
    style.fontFamily ?? FONT_FAMILY_MAP[props.fontFamily ?? "sans"];
  const baseFontStyle: CSSProperties = {
    backgroundColor: "var(--mp-surface-bg)",
    borderColor: "var(--mp-surface-border)",
    color: "var(--mp-fg)",
    isolation: "isolate",
    ...inlineStyle,
    fontFamily: resolvedFontFamily,
  };
  const nameFontStyle = props.fontSize
    ? { fontSize: `${Math.round(props.fontSize * 1.25)}px` }
    : undefined;
  const bodyFontStyle = props.fontSize
    ? { fontSize: `${props.fontSize}px` }
    : undefined;
  const pillFontStyle = props.fontSize
    ? { fontSize: `${Math.max(10, Math.round(props.fontSize * 0.85))}px` }
    : undefined;
  const qrData = useMemo(() => buildQrSvgData(liveUrl, 2), [liveUrl]);
  const initials = useMemo(() => getInitials(props.name), [props.name]);

  const handleToggleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const handleDownloadVCard = () => {
    const vcf = buildVisitingCardVCard({
      name: props.name,
      role: props.role,
      bio: props.bio,
      pageUrl: liveUrl,
      websiteUrl: props.websiteUrl,
    });
    const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = sanitizeVCardFilename(props.name);
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  return (
    <div
      className={`mp-flip-scene h-full w-full ${
        mode === "bento" ? "min-h-[220px]" : ""
      }`}
    >
      <div
        className="mp-flip-card"
        data-flipped={isFlipped ? "true" : "false"}
      >
        {/* Front Face */}
        <article
          aria-hidden={isFlipped}
          onClick={handleToggleFlip}
          className={`mp-flip-face mp-flip-face--front flex cursor-pointer flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5 ${
            isFlipped ? "pointer-events-none" : "pointer-events-auto"
          }`}
          style={baseFontStyle}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {props.avatarUrl && !avatarFailed ? (
                <img
                  src={props.avatarUrl}
                  alt={props.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-14 w-14 shrink-0 rounded-2xl border object-cover"
                  style={{ borderColor: "var(--mp-surface-border)" }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-base font-extrabold tracking-tight"
                  style={{
                    backgroundColor: "var(--mp-accent)",
                    borderColor: "var(--mp-surface-border)",
                    color: "var(--mp-accent-fg)",
                  }}
                >
                  {initials}
                </div>
              )}

              <div className="min-w-0">
                <h3
                  className="m-0 truncate text-base font-extrabold tracking-tight sm:text-lg"
                  style={nameFontStyle}
                >
                  {props.name}
                </h3>
                {props.role ? (
                  <p
                    className="m-0 mt-0.5 line-clamp-2 text-xs font-medium leading-snug sm:text-sm"
                    style={{ color: "var(--mp-muted-fg)", ...bodyFontStyle }}
                  >
                    {props.role}
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              aria-pressed={isFlipped}
              aria-label="Flip card to back"
              onClick={(event) => {
                event.stopPropagation();
                handleToggleFlip();
              }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform hover:rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: "var(--mp-bg)",
                borderColor: "var(--mp-surface-border)",
                color: "var(--mp-fg)",
              }}
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {props.vibePill ? (
              <span
                className="inline-flex max-w-full items-center truncate rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--mp-pill-bg)",
                  borderColor: "var(--mp-pill-border)",
                  color: "var(--mp-pill-fg)",
                  ...pillFontStyle,
                }}
              >
                {props.vibePill}
              </span>
            ) : (
              <span />
            )}

            <span
              className="text-[11px] font-semibold uppercase tracking-wider opacity-70"
              style={{ color: "var(--mp-muted-fg)" }}
            >
              Tap to flip →
            </span>
          </div>
        </article>

        {/* Back Face */}
        <article
          aria-hidden={!isFlipped}
          onClick={handleToggleFlip}
          className={`mp-flip-face mp-flip-face--back flex cursor-pointer flex-col justify-between gap-2.5 rounded-2xl border p-4 sm:p-5 ${
            isFlipped ? "pointer-events-auto" : "pointer-events-none"
          }`}
          style={{
            ...baseFontStyle,
            backgroundImage: style.backgroundColor
              ? undefined
              : "linear-gradient(135deg, var(--mp-card-back-bg), var(--mp-surface-bg))",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="truncate text-xs font-extrabold uppercase tracking-wider"
                  style={pillFontStyle}
                >
                  {props.name}
                </span>
                {props.websiteUrl ? (
                  <a
                    href={props.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Open website"
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold no-underline hover:underline"
                    style={{ color: "var(--mp-accent)" }}
                  >
                    <span>Site</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>

              {props.bio ? (
                <p
                  className="m-0 mt-1.5 line-clamp-4 text-xs leading-relaxed"
                  style={{ color: "var(--mp-muted-fg)", ...bodyFontStyle }}
                >
                  {props.bio}
                </p>
              ) : (
                <p
                  className="m-0 mt-1.5 text-xs italic"
                  style={{ color: "var(--mp-muted-fg)", ...bodyFontStyle }}
                >
                  Digital visiting card
                </p>
              )}
            </div>

            {props.showQrCode ? (
              <div
                onClick={(event) => event.stopPropagation()}
                className="shrink-0 rounded-xl border p-1.5"
                style={{
                  backgroundColor: "var(--mp-qr-bg)",
                  borderColor: "var(--mp-surface-border)",
                  color: "var(--mp-qr-fg)",
                }}
              >
                <svg
                  role="img"
                  aria-label={`QR code for ${liveUrl}`}
                  viewBox={`0 0 ${qrData.viewBoxSize} ${qrData.viewBoxSize}`}
                  className="block h-16 w-16 sm:h-20 sm:w-20"
                  shapeRendering="crispEdges"
                >
                  <rect
                    width={qrData.viewBoxSize}
                    height={qrData.viewBoxSize}
                    fill="transparent"
                  />
                  <path d={qrData.pathData} fill="currentColor" />
                </svg>
              </div>
            ) : null}
          </div>

          <div
            onClick={(event) => event.stopPropagation()}
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
            style={{ borderColor: "var(--mp-surface-border)" }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {props.showVcardButton ? (
                <button
                  type="button"
                  onClick={handleDownloadVCard}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: "var(--mp-accent)",
                    color: "var(--mp-accent-fg)",
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save .vcf</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: "var(--mp-bg)",
                  borderColor: "var(--mp-surface-border)",
                  color: "var(--mp-fg)",
                }}
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              aria-pressed={!isFlipped}
              aria-label="Flip card to front"
              onClick={handleToggleFlip}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: "var(--mp-bg)",
                borderColor: "var(--mp-surface-border)",
                color: "var(--mp-fg)",
              }}
            >
              <RotateCw className="h-3 w-3" />
              <span>Front</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
