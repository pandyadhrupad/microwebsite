import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Code2,
  Globe,
  Link2,
  Linkedin,
  Play,
  Share2,
} from "lucide-react";
import type { ComponentType } from "react";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import type { SocialHubProps, SocialPlatform } from "./schema";

const PLATFORM_ICON_MAP: Record<
  SocialPlatform,
  ComponentType<{ className?: string }>
> = {
  github: Code2,
  x: Share2,
  instagram: Camera,
  youtube: Play,
  linkedin: Linkedin,
  substack: BookOpen,
  portfolio: Globe,
  custom: Link2,
};

export function SocialHubRenderer({
  props,
  style,
}: WidgetRendererProps<SocialHubProps>) {
  const inlineStyle = buildWidgetInlineStyle(style);

  return (
    <section
      aria-label={props.title ?? "Social links"}
      className="flex h-full w-full flex-col justify-start gap-2.5 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: "var(--mp-surface-bg)",
        borderColor: "var(--mp-surface-border)",
        color: "var(--mp-fg)",
        ...inlineStyle,
      }}
    >
      {props.title ? (
        <header className="flex items-center justify-between gap-2">
          <h3
            className="m-0 text-sm font-bold uppercase tracking-wider opacity-75"
            style={
              props.titleFontSize
                ? { fontSize: `${props.titleFontSize}px` }
                : undefined
            }
          >
            {props.title}
          </h3>
          <span
            className="text-xs font-medium opacity-60"
            style={{ color: "var(--mp-muted-fg)" }}
          >
            {props.links.length} links
          </span>
        </header>
      ) : null}

      {props.layout === "icon-row" ? (
        <div className="flex flex-wrap items-center gap-2.5">
          {props.links.map((item) => {
            const Icon = PLATFORM_ICON_MAP[item.platform];
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.label}
                aria-label={item.label}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: "var(--mp-surface-border)",
                  backgroundColor: "var(--mp-bg)",
                  color: "var(--mp-fg)",
                }}
              >
                <Icon className="h-4 w-4" />
              </a>
            );
          })}
        </div>
      ) : null}

      {props.layout === "pills" ? (
        <div className="flex flex-wrap gap-2">
          {props.links.map((item) => {
            const Icon = PLATFORM_ICON_MAP[item.platform];
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: "var(--mp-surface-border)",
                  backgroundColor: "var(--mp-bg)",
                  color: "var(--mp-fg)",
                }}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                <span>{item.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-55" />
              </a>
            );
          })}
        </div>
      ) : null}

      {props.layout === "grid" ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {props.links.map((item) => {
            const Icon = PLATFORM_ICON_MAP[item.platform];
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: "var(--mp-surface-border)",
                  backgroundColor: "var(--mp-bg)",
                  color: "var(--mp-fg)",
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  <span className="truncate">{item.label}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 opacity-55" />
              </a>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
