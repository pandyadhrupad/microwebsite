"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { FontSizeControl } from "@/components/editor/FontSizeControl";
import { generateId } from "@/lib/id";
import type { WidgetInspectorProps } from "@/widgets/schema";
import {
  SocialHubPropsSchema,
  SocialLinkItemSchema,
  SocialPlatformSchema,
  type SocialHubProps,
  type SocialLinkItem,
  type SocialPlatform,
} from "./schema";

const LAYOUT_OPTIONS: Array<{ value: SocialHubProps["layout"]; label: string }> = [
  { value: "pills", label: "Pills" },
  { value: "grid", label: "Grid" },
  { value: "icon-row", label: "Icons" },
];

const PLATFORM_OPTIONS: SocialPlatform[] = SocialPlatformSchema.options;

const HEADING_SIZE_PRESETS = [
  { label: "S", value: 12 },
  { label: "M", value: 14 },
  { label: "L", value: 18 },
  { label: "XL", value: 24 },
];

export function SocialHubInspector({
  id,
  props,
  onChangeProps,
}: WidgetInspectorProps<SocialHubProps>) {
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});
  const [urlErrors, setUrlErrors] = useState<Record<string, string>>({});
  const [labelDrafts, setLabelDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const initialUrls: Record<string, string> = {};
    const initialLabels: Record<string, string> = {};
    for (const item of props.links) {
      initialUrls[item.id] = item.url;
      initialLabels[item.id] = item.label;
    }
    setUrlDrafts(initialUrls);
    setUrlErrors({});
    setLabelDrafts(initialLabels);
  }, [id, props.links]);

  const commitProps = (next: SocialHubProps) => {
    const parsed = SocialHubPropsSchema.safeParse(next);
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  const updateLink = (linkId: string, patch: Partial<SocialLinkItem>) => {
    const nextLinks = props.links.map((item) =>
      item.id === linkId ? { ...item, ...patch } : item,
    );
    commitProps({ ...props, links: nextLinks });
  };

  const handleUrlChange = (link: SocialLinkItem, nextUrl: string) => {
    setUrlDrafts((prev) => ({ ...prev, [link.id]: nextUrl }));
    const candidate = { ...link, url: nextUrl };
    const parsed = SocialLinkItemSchema.safeParse(candidate);
    if (!parsed.success) {
      setUrlErrors((prev) => ({
        ...prev,
        [link.id]: "Enter a valid http:// or https:// URL",
      }));
      return;
    }

    setUrlErrors((prev) => {
      const copy = { ...prev };
      delete copy[link.id];
      return copy;
    });
    updateLink(link.id, { url: parsed.data.url });
  };

  const addLink = () => {
    if (props.links.length >= 16) {
      return;
    }
    const newItem: SocialLinkItem = {
      id: generateId("link"),
      platform: "custom",
      label: "New Link",
      url: "https://example.com",
    };
    commitProps({
      ...props,
      links: [...props.links, newItem],
    });
  };

  const removeLink = (linkId: string) => {
    if (props.links.length <= 1) {
      return;
    }
    commitProps({
      ...props,
      links: props.links.filter((item) => item.id !== linkId),
    });
  };

  const moveLink = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= props.links.length) {
      return;
    }
    const nextLinks = [...props.links];
    const [item] = nextLinks.splice(index, 1);
    if (!item) {
      return;
    }
    nextLinks.splice(targetIndex, 0, item);
    commitProps({ ...props, links: nextLinks });
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Header Title</span>
        <input
          type="text"
          maxLength={80}
          value={props.title ?? ""}
          onChange={(event) =>
            commitProps({
              ...props,
              title: event.target.value ? event.target.value : undefined,
            })
          }
          onBlur={() => {
            const trimmed = (props.title ?? "").trim();
            const next = trimmed || undefined;
            if (next !== props.title) {
              commitProps({ ...props, title: next });
            }
          }}
          placeholder="Elsewhere"
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      {props.title ? (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5">
          <FontSizeControl
            label="Heading Font Size"
            value={props.titleFontSize}
            defaultDisplayValue={14}
            presets={HEADING_SIZE_PRESETS}
            onChange={(titleFontSize) =>
              commitProps({ ...props, titleFontSize })
            }
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-stone-600">Layout Style</span>
        <div className="grid grid-cols-3 gap-1.5">
          {LAYOUT_OPTIONS.map((option) => {
            const active = props.layout === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => commitProps({ ...props, layout: option.value })}
                className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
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

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Links ({props.links.length}/16)
          </span>
          <button
            type="button"
            onClick={addLink}
            disabled={props.links.length >= 16}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add link</span>
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {props.links.map((item, index) => {
            const urlValue = urlDrafts[item.id] ?? item.url;
            const urlError = urlErrors[item.id];
            const labelValue = labelDrafts[item.id] ?? item.label;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <select
                    value={item.platform}
                    onChange={(event) =>
                      updateLink(item.id, {
                        platform: event.target.value as SocialPlatform,
                      })
                    }
                    aria-label="Platform"
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-800"
                  >
                    {PLATFORM_OPTIONS.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveLink(index, -1)}
                      disabled={index === 0}
                      title="Move link up"
                      className="rounded-md border border-stone-200 bg-white p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLink(index, 1)}
                      disabled={index === props.links.length - 1}
                      title="Move link down"
                      className="rounded-md border border-stone-200 bg-white p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLink(item.id)}
                      disabled={props.links.length <= 1}
                      title="Remove link"
                      className="rounded-md border border-stone-200 bg-white p-1 text-red-600 hover:bg-red-50 disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={60}
                  value={labelValue}
                  onChange={(event) => {
                    const value = event.target.value;
                    setLabelDrafts((prev) => ({ ...prev, [item.id]: value }));
                    if (value.trim()) {
                      updateLink(item.id, { label: value });
                    }
                  }}
                  onBlur={() => {
                    const trimmed = (labelDrafts[item.id] ?? item.label).trim();
                    if (!trimmed) {
                      setLabelDrafts((prev) => ({
                        ...prev,
                        [item.id]: item.label,
                      }));
                      return;
                    }
                    setLabelDrafts((prev) => ({ ...prev, [item.id]: trimmed }));
                    if (trimmed !== item.label) {
                      updateLink(item.id, { label: trimmed });
                    }
                  }}
                  placeholder="Label"
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-900 outline-none focus:border-stone-500"
                />

                <input
                  type="url"
                  value={urlValue}
                  onChange={(event) => handleUrlChange(item, event.target.value)}
                  onBlur={() => {
                    if (urlError) {
                      setUrlDrafts((prev) => ({ ...prev, [item.id]: item.url }));
                      setUrlErrors((prev) => {
                        const copy = { ...prev };
                        delete copy[item.id];
                        return copy;
                      });
                    }
                  }}
                  placeholder="https://..."
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-800 outline-none focus:border-stone-500"
                />
                {urlError ? (
                  <span className="text-[11px] font-medium text-red-600">
                    {urlError}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
