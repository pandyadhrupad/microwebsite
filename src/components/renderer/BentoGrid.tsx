import { Globe } from "lucide-react";
import type { WidgetInstance } from "@/widgets/registry";
import type { PublicProfile } from "@/widgets/schema";
import { WidgetFrame } from "./WidgetFrame";

interface BentoGridProps {
  pageId?: string;
  handle: string;
  profile: PublicProfile;
  widgets: WidgetInstance[];
  pageUrl?: string;
  forceMobile?: boolean;
  isPreview?: boolean;
}

const COL_SPAN_CLASSES: Record<number, string> = {
  1: "sm:col-span-1 md:col-span-1",
  2: "sm:col-span-2 md:col-span-2",
  3: "sm:col-span-2 md:col-span-3",
  4: "sm:col-span-2 md:col-span-4",
};

const ROW_SPAN_CLASSES: Record<number, string> = {
  1: "md:row-span-1",
  2: "md:row-span-2",
  3: "md:row-span-3",
  4: "md:row-span-4",
};

export function BentoGrid({
  pageId,
  handle,
  profile,
  widgets,
  pageUrl,
  forceMobile = false,
  isPreview = false,
}: BentoGridProps) {
  const visibleWidgets = widgets
    .filter((widget) => !widget.bento.hidden)
    .sort((a, b) => a.bento.order - b.bento.order);

  return (
    <div className="flex flex-col gap-5">
      {/* Structured Visiting Card Header */}
      <header
        className="flex flex-col justify-between gap-4 rounded-3xl border p-6 sm:flex-row sm:items-center sm:p-7"
        style={{
          backgroundColor: "var(--mp-surface-bg)",
          borderColor: "var(--mp-surface-border)",
          boxShadow: "0 14px 30px -12px rgba(15, 23, 42, 0.14)",
        }}
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">
              {profile.displayName}
            </h1>
            <span
              className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={{
                borderColor: "var(--mp-surface-border)",
                color: "var(--mp-muted-fg)",
              }}
            >
              @{handle}
            </span>
            {profile.badgeText ? (
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--mp-accent)",
                  color: "var(--mp-accent-fg)",
                }}
              >
                {profile.badgeText}
              </span>
            ) : null}
          </div>

          {profile.tagline ? (
            <p className="m-0 text-base font-medium opacity-90">
              {profile.tagline}
            </p>
          ) : null}

          {profile.bio ? (
            <p
              className="m-0 max-w-2xl text-sm leading-relaxed"
              style={{ color: "var(--mp-muted-fg)" }}
            >
              {profile.bio}
            </p>
          ) : null}
        </div>

        {profile.publicWebsite ? (
          <a
            href={profile.publicWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-4 py-2 text-sm font-medium no-underline transition-transform hover:-translate-y-0.5 sm:self-center"
            style={{
              borderColor: "var(--mp-surface-border)",
              backgroundColor: "var(--mp-bg)",
              color: "var(--mp-fg)",
            }}
          >
            <Globe className="h-4 w-4" />
            <span>Website</span>
          </a>
        ) : null}
      </header>

      {/* Responsive 4-column Bento Grid */}
      <div
        className={
          forceMobile
            ? "grid auto-rows-[minmax(150px,auto)] grid-cols-1 gap-4"
            : "grid auto-rows-[minmax(150px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4"
        }
      >
        {visibleWidgets.map((widget) => {
          const colClass = forceMobile
            ? ""
            : (COL_SPAN_CLASSES[widget.bento.colSpan] ?? COL_SPAN_CLASSES[2]);
          const rowClass = forceMobile
            ? ""
            : (ROW_SPAN_CLASSES[widget.bento.rowSpan] ?? ROW_SPAN_CLASSES[1]);
          return (
            <div
              key={widget.id}
              data-widget-id={widget.id}
              data-widget-type={widget.type}
              className={`min-h-[150px] ${colClass} ${rowClass}`}
            >
              <WidgetFrame
                widget={widget}
                mode="bento"
                pageId={pageId}
                handle={handle}
                pageUrl={pageUrl}
                isPreview={isPreview}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
