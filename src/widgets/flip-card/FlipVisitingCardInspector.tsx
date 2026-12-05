"use client";

import { useEffect, useState } from "react";
import { FontSizeControl } from "@/components/editor/FontSizeControl";
import { SafeHttpUrlSchema, type WidgetInspectorProps } from "@/widgets/schema";
import {
  FlipCardPropsSchema,
  type FlipCardFontFamily,
  type FlipCardProps,
} from "./schema";

const FONT_OPTIONS: Array<{ value: FlipCardFontFamily; label: string }> = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
  { value: "hand", label: "Hand" },
];

const TEXT_SIZE_PRESETS = [
  { label: "S", value: 12 },
  { label: "M", value: 14 },
  { label: "L", value: 16 },
  { label: "XL", value: 20 },
];

export function FlipVisitingCardInspector({
  id,
  props,
  onChangeProps,
}: WidgetInspectorProps<FlipCardProps>) {
  const [nameDraft, setNameDraft] = useState(props.name);
  const [avatarDraft, setAvatarDraft] = useState(props.avatarUrl ?? "");
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [websiteDraft, setWebsiteDraft] = useState(props.websiteUrl ?? "");
  const [websiteError, setWebsiteError] = useState<string | null>(null);

  useEffect(() => {
    setNameDraft(props.name);
    setAvatarDraft(props.avatarUrl ?? "");
    setAvatarError(null);
    setWebsiteDraft(props.websiteUrl ?? "");
    setWebsiteError(null);
  }, [id, props.name, props.avatarUrl, props.websiteUrl]);

  const commitProps = (next: FlipCardProps) => {
    const parsed = FlipCardPropsSchema.safeParse(next);
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-stone-600">
          Preview / Default Side
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {(["front", "back"] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => commitProps({ ...props, defaultSide: side })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                props.defaultSide === side
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {side === "front" ? "Front (Identity)" : "Back (QR & vCard)"}
            </button>
          ))}
        </div>
      </div>

      <section
        data-panel="front-bio"
        aria-label="Front Bio settings"
        className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Front Bio (Identity)
        </span>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">Name</span>
          <input
            type="text"
            maxLength={80}
            value={nameDraft}
            onChange={(event) => {
              const value = event.target.value;
              setNameDraft(value);
              if (value.trim()) {
                commitProps({ ...props, name: value });
              }
            }}
            onBlur={() => {
              const trimmed = nameDraft.trim();
              if (!trimmed) {
                setNameDraft(props.name);
                return;
              }
              setNameDraft(trimmed);
              if (trimmed !== props.name) {
                commitProps({ ...props, name: trimmed });
              }
            }}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Role / Title
          </span>
          <input
            type="text"
            maxLength={100}
            value={props.role}
            onChange={(event) =>
              commitProps({ ...props, role: event.target.value })
            }
            onBlur={() => {
              const trimmed = props.role.trim();
              if (trimmed !== props.role) {
                commitProps({ ...props, role: trimmed });
              }
            }}
            placeholder="Product Designer & Zine Maker"
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Vibe Pill
          </span>
          <input
            type="text"
            maxLength={48}
            value={props.vibePill}
            onChange={(event) =>
              commitProps({ ...props, vibePill: event.target.value })
            }
            onBlur={() => {
              const trimmed = props.vibePill.trim();
              if (trimmed !== props.vibePill) {
                commitProps({ ...props, vibePill: trimmed });
              }
            }}
            placeholder="☕ Slow web & shaders"
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Avatar Image URL (optional)
          </span>
          <input
            type="url"
            value={avatarDraft}
            onChange={(event) => {
              const value = event.target.value;
              setAvatarDraft(value);
              if (!value.trim()) {
                setAvatarError(null);
                commitProps({ ...props, avatarUrl: undefined });
                return;
              }
              const parsed = SafeHttpUrlSchema.safeParse(value);
              if (!parsed.success) {
                setAvatarError("Enter a valid http:// or https:// image URL");
                return;
              }
              setAvatarError(null);
              commitProps({ ...props, avatarUrl: parsed.data });
            }}
            onBlur={() => {
              if (avatarError) {
                setAvatarDraft(props.avatarUrl ?? "");
                setAvatarError(null);
              }
            }}
            placeholder="https://..."
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
          {avatarError ? (
            <span className="text-[11px] font-medium text-red-600">
              {avatarError}
            </span>
          ) : null}
        </label>
      </section>

      <section
        data-panel="back-bio"
        aria-label="Back Bio settings"
        className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Back Bio (QR & vCard)
        </span>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Back Bio
          </span>
          <textarea
            rows={3}
            maxLength={280}
            value={props.bio}
            onChange={(event) =>
              commitProps({ ...props, bio: event.target.value })
            }
            onBlur={() => {
              const trimmed = props.bio.trim();
              if (trimmed !== props.bio) {
                commitProps({ ...props, bio: trimmed });
              }
            }}
            placeholder="Short public bio for the back of your visiting card"
            className="resize-y rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Public Website URL (optional)
          </span>
          <input
            type="url"
            value={websiteDraft}
            onChange={(event) => {
              const value = event.target.value;
              setWebsiteDraft(value);
              if (!value.trim()) {
                setWebsiteError(null);
                commitProps({ ...props, websiteUrl: undefined });
                return;
              }
              const parsed = SafeHttpUrlSchema.safeParse(value);
              if (!parsed.success) {
                setWebsiteError("Enter a valid http:// or https:// URL");
                return;
              }
              setWebsiteError(null);
              commitProps({ ...props, websiteUrl: parsed.data });
            }}
            onBlur={() => {
              if (websiteError) {
                setWebsiteDraft(props.websiteUrl ?? "");
                setWebsiteError(null);
              }
            }}
            placeholder="https://example.com"
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
          {websiteError ? (
            <span className="text-[11px] font-medium text-red-600">
              {websiteError}
            </span>
          ) : null}
        </label>

        <div className="flex flex-col gap-2 pt-0.5">
          <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
            <span>Show QR code on back</span>
            <input
              type="checkbox"
              checked={props.showQrCode}
              onChange={(event) =>
                commitProps({ ...props, showQrCode: event.target.checked })
              }
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
            <span>Show .vcf vCard download</span>
            <input
              type="checkbox"
              checked={props.showVcardButton}
              onChange={(event) =>
                commitProps({ ...props, showVcardButton: event.target.checked })
              }
            />
          </label>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-stone-600">Font Family</span>
          <div className="grid grid-cols-4 gap-1">
            {FONT_OPTIONS.map((option) => {
              const active = (props.fontFamily ?? "sans") === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    commitProps({ ...props, fontFamily: option.value })
                  }
                  className={`rounded-lg border px-2 py-1 text-xs font-semibold ${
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

        <FontSizeControl
          label="Text Size"
          value={props.fontSize}
          defaultDisplayValue={14}
          min={12}
          max={24}
          presets={TEXT_SIZE_PRESETS}
          onChange={(fontSize) => commitProps({ ...props, fontSize })}
        />
      </div>
    </div>
  );
}
