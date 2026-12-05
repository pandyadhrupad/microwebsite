"use client";

import { Clapperboard, Film, Sparkles, Tv } from "lucide-react";
import { useState, type ComponentType } from "react";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import {
  CULTURE_MEDIA_LABELS,
  CULTURE_STATUS_LABELS,
  type CultureMediaType,
  type CultureShelfItem,
  type CultureShelfProps,
} from "./schema";

const MEDIA_ICON_MAP: Record<
  CultureMediaType,
  ComponentType<{ className?: string }>
> = {
  movie: Film,
  tv: Tv,
  anime: Sparkles,
};

function PosterThumbnail({
  item,
  compact = false,
}: {
  item: CultureShelfItem;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = MEDIA_ICON_MAP[item.mediaType];

  if (item.posterUrl && !failed) {
    return (
      <img
        src={item.posterUrl}
        alt={`${item.title} poster`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={
          compact
            ? "h-14 w-10 shrink-0 rounded-lg border object-cover"
            : "aspect-[2/3] w-full rounded-xl border object-cover"
        }
        style={{ borderColor: "var(--mp-surface-border)" }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={
        compact
          ? "flex h-14 w-10 shrink-0 flex-col items-center justify-center rounded-lg border"
          : "flex aspect-[2/3] w-full flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-center"
      }
      style={{
        backgroundColor: "var(--mp-media-placeholder-bg)",
        borderColor: "var(--mp-surface-border)",
        color: "var(--mp-muted-fg)",
      }}
    >
      <Icon className={compact ? "h-4 w-4" : "h-6 w-6"} />
      {!compact ? (
        <span className="line-clamp-2 text-[10px] font-semibold leading-tight">
          {item.year ?? CULTURE_MEDIA_LABELS[item.mediaType]}
        </span>
      ) : null}
    </div>
  );
}

export function CultureShelfRenderer({
  props,
  style,
}: WidgetRendererProps<CultureShelfProps>) {
  const inlineStyle = buildWidgetInlineStyle(style);

  return (
    <section
      aria-label={props.title || "Culture Shelf"}
      className="flex h-full w-full flex-col gap-3 overflow-hidden rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: "var(--mp-surface-bg)",
        borderColor: "var(--mp-surface-border)",
        color: "var(--mp-fg)",
        isolation: "isolate",
        ...inlineStyle,
      }}
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Clapperboard
            className="h-4 w-4 shrink-0"
            style={{ color: "var(--mp-accent)" }}
          />
          <h3 className="m-0 truncate text-sm font-bold uppercase tracking-wider opacity-85">
            {props.title || "Culture Shelf"}
          </h3>
        </div>
        <span
          className="shrink-0 text-xs font-medium"
          style={{ color: "var(--mp-muted-fg)" }}
        >
          {props.items.length} {props.items.length === 1 ? "pick" : "picks"}
        </span>
      </header>

      {props.items.length === 0 ? (
        <div
          className="flex flex-1 items-center justify-center rounded-xl border border-dashed p-4 text-center text-xs"
          style={{
            borderColor: "var(--mp-surface-border)",
            color: "var(--mp-muted-fg)",
          }}
        >
          Search Movies, TV Shows, or Anime in the inspector to stock this shelf.
        </div>
      ) : props.layout === "list" ? (
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {props.items.map((item) => (
            <article
              key={item.id}
              className="flex items-center gap-3 rounded-xl border p-2"
              style={{
                backgroundColor: "var(--mp-bg)",
                borderColor: "var(--mp-surface-border)",
              }}
            >
              <PosterThumbnail item={item} compact />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none mp-status-badge--${item.status}`}
                  >
                    {CULTURE_STATUS_LABELS[item.status]}
                  </span>
                  <span
                    className="text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--mp-muted-fg)" }}
                  >
                    {CULTURE_MEDIA_LABELS[item.mediaType]}
                    {item.year ? ` · ${item.year}` : ""}
                  </span>
                </div>
                <h4 className="m-0 mt-1 truncate text-xs font-bold leading-snug">
                  {item.title}
                </h4>
                {item.note ? (
                  <p
                    className="m-0 mt-0.5 truncate text-[11px]"
                    style={{ color: "var(--mp-muted-fg)" }}
                  >
                    {item.note}
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-3">
          {props.items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-2 rounded-xl border p-2"
              style={{
                backgroundColor: "var(--mp-bg)",
                borderColor: "var(--mp-surface-border)",
              }}
            >
              <div className="relative">
                <PosterThumbnail item={item} />
                <span
                  className={`absolute left-1.5 top-1.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none shadow-xs mp-status-badge--${item.status}`}
                >
                  {CULTURE_STATUS_LABELS[item.status]}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="m-0 line-clamp-2 text-xs font-bold leading-tight">
                  {item.title}
                </h4>
                <div
                  className="mt-1 flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--mp-muted-fg)" }}
                >
                  <span>{CULTURE_MEDIA_LABELS[item.mediaType]}</span>
                  {item.year ? <span>{item.year}</span> : null}
                </div>
                {item.note ? (
                  <p
                    className="m-0 mt-1 line-clamp-2 text-[11px] leading-snug"
                    style={{ color: "var(--mp-muted-fg)" }}
                  >
                    {item.note}
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
