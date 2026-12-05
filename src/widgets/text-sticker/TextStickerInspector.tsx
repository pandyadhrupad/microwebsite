"use client";

import { useEffect, useState } from "react";
import { FontSizeControl } from "@/components/editor/FontSizeControl";
import type { WidgetInspectorProps } from "@/widgets/schema";
import { TextStickerPropsSchema, type TextStickerProps } from "./schema";

const VARIANT_OPTIONS: Array<{ value: TextStickerProps["variant"]; label: string }> = [
  { value: "note", label: "Note" },
  { value: "heading", label: "Heading" },
  { value: "sticker", label: "Sticker" },
  { value: "badge", label: "Badge" },
];

const FONT_OPTIONS: Array<{ value: TextStickerProps["fontPreset"]; label: string }> = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
  { value: "handwritten", label: "Hand" },
];

const ALIGN_OPTIONS: Array<{ value: TextStickerProps["align"]; label: string }> = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const QUICK_EMOJIS = ["✨", "📓", "☕", "🎨", "📎", "⚡", "🎵", "✦"];

const TITLE_SIZE_PRESETS = [
  { label: "S", value: 14 },
  { label: "M", value: 18 },
  { label: "L", value: 24 },
  { label: "XL", value: 32 },
];

const BODY_SIZE_PRESETS = [
  { label: "S", value: 12 },
  { label: "M", value: 14 },
  { label: "L", value: 18 },
  { label: "XL", value: 24 },
];

export function TextStickerInspector({
  id,
  props,
  onChangeProps,
}: WidgetInspectorProps<TextStickerProps>) {
  const [bodyDraft, setBodyDraft] = useState(props.body);
  const [bodyError, setBodyError] = useState<string | null>(null);

  useEffect(() => {
    setBodyDraft(props.body);
    setBodyError(null);
  }, [id, props.body]);

  const commitProps = (patch: Partial<TextStickerProps>) => {
    const parsed = TextStickerPropsSchema.safeParse({
      ...props,
      ...patch,
    });
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  const handleBodyChange = (nextValue: string) => {
    setBodyDraft(nextValue);
    if (!nextValue.trim()) {
      setBodyError("Body text is required.");
      return;
    }
    if (nextValue.length > 1000) {
      setBodyError("Body text must be 1000 characters or fewer.");
      return;
    }
    setBodyError(null);
    commitProps({ body: nextValue });
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Variant
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {VARIANT_OPTIONS.map((option) => {
            const active = props.variant === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => commitProps({ variant: option.value })}
                className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-stone-900 bg-stone-900 text-stone-50"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[90px_1fr] gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">Emoji</span>
          <input
            type="text"
            maxLength={16}
            value={props.emoji ?? ""}
            onChange={(event) =>
              commitProps({
                emoji: event.target.value ? event.target.value : undefined,
              })
            }
            onBlur={() => {
              const trimmed = (props.emoji ?? "").trim();
              const next = trimmed || undefined;
              if (next !== props.emoji) {
                commitProps({ emoji: next });
              }
            }}
            placeholder="✨"
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">Title</span>
          <input
            type="text"
            maxLength={120}
            value={props.title ?? ""}
            onChange={(event) =>
              commitProps({
                title: event.target.value ? event.target.value : undefined,
              })
            }
            onBlur={() => {
              const trimmed = (props.title ?? "").trim();
              const next = trimmed || undefined;
              if (next !== props.title) {
                commitProps({ title: next });
              }
            }}
            placeholder="Optional heading"
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => commitProps({ emoji })}
            className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-sm hover:bg-stone-100"
            title={`Use ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Body</span>
        <textarea
          rows={4}
          value={bodyDraft}
          onChange={(event) => handleBodyChange(event.target.value)}
          onBlur={() => {
            const trimmed = bodyDraft.trim();
            if (!trimmed) {
              setBodyDraft(props.body);
              setBodyError(null);
              return;
            }
            setBodyDraft(trimmed);
            setBodyError(null);
            if (trimmed !== props.body) {
              commitProps({ body: trimmed });
            }
          }}
          className="resize-y rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
        {bodyError ? (
          <span className="text-xs font-medium text-red-600">{bodyError}</span>
        ) : null}
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">Font</span>
          <div className="grid grid-cols-2 gap-1">
            {FONT_OPTIONS.map((option) => {
              const active = props.fontPreset === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => commitProps({ fontPreset: option.value })}
                  className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                    active
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">Align</span>
          <div className="grid grid-cols-3 gap-1">
            {ALIGN_OPTIONS.map((option) => {
              const active = props.align === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => commitProps({ align: option.value })}
                  className={`rounded-lg border px-1.5 py-1 text-xs font-medium ${
                    active
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <FontSizeControl
          label="Title Font Size"
          value={props.titleFontSize}
          defaultDisplayValue={props.variant === "heading" ? 24 : props.variant === "note" ? 16 : 12}
          presets={TITLE_SIZE_PRESETS}
          onChange={(titleFontSize) => commitProps({ titleFontSize })}
        />
        <FontSizeControl
          label="Body Font Size"
          value={props.bodyFontSize}
          defaultDisplayValue={14}
          presets={BODY_SIZE_PRESETS}
          onChange={(bodyFontSize) => commitProps({ bodyFontSize })}
        />
      </div>
    </div>
  );
}
