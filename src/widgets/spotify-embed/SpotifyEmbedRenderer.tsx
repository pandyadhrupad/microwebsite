"use client";

import { ArrowUpRight, Disc3, Music2 } from "lucide-react";
import { useEffect, useState } from "react";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import type { SpotifyEmbedProps, SpotifyItemType } from "./schema";

const ITEM_TYPE_LABEL: Record<SpotifyItemType, string> = {
  track: "Track",
  album: "Album",
  playlist: "Playlist",
  episode: "Episode",
  show: "Podcast",
};

export function SpotifyEmbedRenderer({
  props,
  style,
}: WidgetRendererProps<SpotifyEmbedProps>) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
    setIframeFailed(false);
  }, [props.thumbnailUrl, props.embedUrl]);

  const inlineStyle = buildWidgetInlineStyle(style);
  const iframeHeight = props.compact ? 80 : 152;

  return (
    <section
      aria-label={`Spotify ${props.itemType}: ${props.title}`}
      className="flex h-full w-full flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border p-3.5 sm:p-4"
      style={{
        backgroundColor: "var(--mp-surface-bg)",
        borderColor: "var(--mp-surface-border)",
        color: "var(--mp-fg)",
        isolation: "isolate",
        ...inlineStyle,
      }}
    >
      {props.showHeader ? (
        <header className="flex min-w-0 items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {props.thumbnailUrl && !thumbFailed ? (
              <img
                src={props.thumbnailUrl}
                alt={props.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="h-10 w-10 shrink-0 rounded-lg border object-cover"
                style={{ borderColor: "var(--mp-surface-border)" }}
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  backgroundColor: "var(--mp-media-placeholder-bg)",
                  borderColor: "var(--mp-surface-border)",
                  color: "var(--mp-accent)",
                }}
              >
                <Disc3 className="h-5 w-5" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--mp-pill-bg)",
                    borderColor: "var(--mp-pill-border)",
                    color: "var(--mp-pill-fg)",
                  }}
                >
                  {ITEM_TYPE_LABEL[props.itemType]}
                </span>
                {props.isFallback ? (
                  <span
                    className="truncate text-[10px] font-medium"
                    style={{ color: "var(--mp-muted-fg)" }}
                  >
                    Cached card
                  </span>
                ) : null}
              </div>
              <h3 className="m-0 mt-0.5 truncate text-sm font-bold leading-tight">
                {props.title}
              </h3>
              {props.authorName ? (
                <p
                  className="m-0 truncate text-xs"
                  style={{ color: "var(--mp-muted-fg)" }}
                >
                  {props.authorName}
                </p>
              ) : null}
            </div>
          </div>

          <a
            href={props.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open on Spotify"
            aria-label={`Open ${props.title} on Spotify`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border no-underline transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: "var(--mp-bg)",
              borderColor: "var(--mp-surface-border)",
              color: "var(--mp-fg)",
            }}
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </header>
      ) : null}

      {!iframeFailed ? (
        <div
          className="relative w-full flex-1 overflow-hidden rounded-xl border"
          style={{
            minHeight: `${iframeHeight}px`,
            borderColor: "var(--mp-surface-border)",
            backgroundColor: "var(--mp-media-placeholder-bg)",
          }}
        >
          <iframe
            src={props.embedUrl}
            title={`Spotify player for ${props.title}`}
            width="100%"
            height="100%"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
            onError={() => setIframeFailed(true)}
            className="block h-full w-full border-0"
            style={{ minHeight: `${iframeHeight}px` }}
          />
        </div>
      ) : (
        <div
          className="flex flex-1 items-center justify-between gap-3 rounded-xl border px-3.5 py-3"
          style={{
            backgroundColor: "var(--mp-media-placeholder-bg)",
            borderColor: "var(--mp-surface-border)",
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Music2
              className="h-5 w-5 shrink-0"
              style={{ color: "var(--mp-accent)" }}
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold">{props.title}</div>
              <div
                className="truncate text-[11px]"
                style={{ color: "var(--mp-muted-fg)" }}
              >
                {props.authorName ?? "Listen on Spotify"}
              </div>
            </div>
          </div>
          <a
            href={props.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold no-underline"
            style={{
              backgroundColor: "var(--mp-accent)",
              color: "var(--mp-accent-fg)",
            }}
          >
            <span>Play</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}
