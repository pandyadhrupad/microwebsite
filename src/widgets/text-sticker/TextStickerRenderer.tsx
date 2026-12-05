import type { CSSProperties } from "react";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import type { TextStickerProps } from "./schema";

const FONT_PRESET_MAP: Record<TextStickerProps["fontPreset"], string> = {
  sans: "var(--font-sans)",
  serif: "var(--font-serif)",
  mono: "var(--font-mono)",
  handwritten: "var(--font-handwritten)",
};

const ALIGN_CLASS_MAP: Record<TextStickerProps["align"], string> = {
  left: "text-left items-start",
  center: "text-center items-center",
  right: "text-right items-end",
};

export function TextStickerRenderer({
  props,
  style,
}: WidgetRendererProps<TextStickerProps>) {
  const inlineStyle: CSSProperties = {
    ...buildWidgetInlineStyle(style),
    fontFamily: style.fontFamily ?? FONT_PRESET_MAP[props.fontPreset],
  };

  const alignClasses = ALIGN_CLASS_MAP[props.align];
  const titleFontStyle = props.titleFontSize
    ? { fontSize: `${props.titleFontSize}px` }
    : undefined;
  const bodyFontStyle = props.bodyFontSize
    ? { fontSize: `${props.bodyFontSize}px` }
    : undefined;

  if (props.variant === "badge" || props.variant === "sticker") {
    return (
      <div
        className={`flex h-full w-full flex-col justify-center gap-1 rounded-2xl border px-4 py-3 transition-transform ${alignClasses}`}
        style={{
          backgroundColor: "var(--mp-surface-bg)",
          borderColor: "var(--mp-surface-border)",
          color: "var(--mp-fg)",
          ...inlineStyle,
        }}
      >
        <div className="flex items-center gap-2">
          {props.emoji ? (
            <span aria-hidden="true" className="text-xl leading-none">
              {props.emoji}
            </span>
          ) : null}
          {props.title ? (
            <span
              className="text-xs font-bold uppercase tracking-wider opacity-80"
              style={titleFontStyle}
            >
              {props.title}
            </span>
          ) : null}
        </div>
        <p
          className="m-0 text-sm font-semibold leading-snug break-words"
          style={bodyFontStyle}
        >
          {props.body}
        </p>
      </div>
    );
  }

  if (props.variant === "heading") {
    return (
      <div
        className={`flex h-full w-full flex-col justify-center gap-1.5 rounded-2xl border p-5 ${alignClasses}`}
        style={{
          backgroundColor: "var(--mp-surface-bg)",
          borderColor: "var(--mp-surface-border)",
          color: "var(--mp-fg)",
          ...inlineStyle,
        }}
      >
        <div className="flex items-center gap-2">
          {props.emoji ? (
            <span aria-hidden="true" className="text-2xl leading-none">
              {props.emoji}
            </span>
          ) : null}
          {props.title ? (
            <h2
              className="m-0 text-xl font-bold tracking-tight sm:text-2xl"
              style={titleFontStyle}
            >
              {props.title}
            </h2>
          ) : null}
        </div>
        <p
          className="m-0 text-sm leading-relaxed opacity-85 break-words"
          style={bodyFontStyle}
        >
          {props.body}
        </p>
      </div>
    );
  }

  return (
    <article
      className={`flex h-full w-full flex-col justify-between gap-2 rounded-2xl border p-4 sm:p-5 ${alignClasses}`}
      style={{
        backgroundColor: "var(--mp-surface-bg)",
        borderColor: "var(--mp-surface-border)",
        color: "var(--mp-fg)",
        ...inlineStyle,
      }}
    >
      <div className="flex w-full flex-col gap-1.5">
        {props.title || props.emoji ? (
          <header className="flex items-center gap-2">
            {props.emoji ? (
              <span aria-hidden="true" className="text-lg leading-none">
                {props.emoji}
              </span>
            ) : null}
            {props.title ? (
              <h3
                className="m-0 text-base font-semibold leading-tight tracking-tight"
                style={titleFontStyle}
              >
                {props.title}
              </h3>
            ) : null}
          </header>
        ) : null}
        <p
          className="m-0 whitespace-pre-line text-sm leading-relaxed opacity-90 break-words"
          style={bodyFontStyle}
        >
          {props.body}
        </p>
      </div>
    </article>
  );
}
