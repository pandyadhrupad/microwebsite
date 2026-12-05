"use client";

import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { clampCanvasGeometry, type ZIndexAction } from "@/lib/geometry";
import { getAnyWidgetDefinition, type WidgetInstance } from "@/widgets/registry";
import {
  PublicProfileSchema,
  SafeHttpUrlSchema,
  type BentoGeometry,
  type CanvasGeometry,
  type LayoutMode,
  type PublicProfile,
  type WidgetStyle,
} from "@/widgets/schema";

interface WidgetInspectorPanelProps {
  mode: LayoutMode;
  artboardWidth: number;
  profile: PublicProfile;
  selectedWidget: WidgetInstance | null;
  onChangeProfile: (nextProfile: PublicProfile) => void;
  onChangeWidgetProps: (widgetId: string, nextProps: unknown) => void;
  onChangeWidgetStyle: (widgetId: string, patch: Partial<WidgetStyle>) => void;
  onChangeWidgetCanvas: (widgetId: string, nextCanvas: CanvasGeometry) => void;
  onChangeWidgetBento: (widgetId: string, patch: Partial<BentoGeometry>) => void;
  onZIndexAction: (widgetId: string, action: ZIndexAction) => void;
  onDuplicateWidget: (widgetId: string) => void;
  onDeleteWidget: (widgetId: string) => void;
}

export function WidgetInspectorPanel({
  mode,
  artboardWidth,
  profile,
  selectedWidget,
  onChangeProfile,
  onChangeWidgetProps,
  onChangeWidgetStyle,
  onChangeWidgetCanvas,
  onChangeWidgetBento,
  onZIndexAction,
  onDuplicateWidget,
  onDeleteWidget,
}: WidgetInspectorPanelProps) {
  const [websiteDraft, setWebsiteDraft] = useState(profile.publicWebsite ?? "");
  const [websiteError, setWebsiteError] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState(profile.displayName);

  useEffect(() => {
    setWebsiteDraft(profile.publicWebsite ?? "");
    setWebsiteError(null);
    setNameDraft(profile.displayName);
  }, [profile.publicWebsite, profile.displayName]);

  if (!selectedWidget) {
    const commitProfile = (patch: Partial<PublicProfile>) => {
      const parsed = PublicProfileSchema.safeParse({
        ...profile,
        ...patch,
      });
      if (parsed.success) {
        onChangeProfile(parsed.data);
      }
    };

    return (
      <div className="flex flex-col gap-4 text-sm">
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
          Select any widget on the {mode === "canvas" ? "Canvas" : "Bento Grid"}{" "}
          to edit its content, geometry, and styling—or customize your public
          visiting card header below.
        </div>

        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Visiting Card Identity
          </span>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-600">
              Display Name
            </span>
            <input
              type="text"
              maxLength={80}
              value={nameDraft}
              onChange={(event) => {
                const value = event.target.value;
                setNameDraft(value);
                if (value.trim()) {
                  commitProfile({ displayName: value });
                }
              }}
              onBlur={() => {
                const trimmed = nameDraft.trim();
                if (!trimmed) {
                  setNameDraft(profile.displayName);
                  return;
                }
                setNameDraft(trimmed);
                if (trimmed !== profile.displayName) {
                  commitProfile({ displayName: trimmed });
                }
              }}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-600">
              Tagline
            </span>
            <input
              type="text"
              maxLength={160}
              value={profile.tagline ?? ""}
              onChange={(event) =>
                commitProfile({
                  tagline: event.target.value ? event.target.value : undefined,
                })
              }
              onBlur={() => {
                const trimmed = (profile.tagline ?? "").trim();
                const next = trimmed || undefined;
                if (next !== profile.tagline) {
                  commitProfile({ tagline: next });
                }
              }}
              placeholder="Designer, tinkerer & writer"
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-600">
              Badge Pill
            </span>
            <input
              type="text"
              maxLength={40}
              value={profile.badgeText ?? ""}
              onChange={(event) =>
                commitProfile({
                  badgeText: event.target.value
                    ? event.target.value
                    : undefined,
                })
              }
              onBlur={() => {
                const trimmed = (profile.badgeText ?? "").trim();
                const next = trimmed || undefined;
                if (next !== profile.badgeText) {
                  commitProfile({ badgeText: next });
                }
              }}
              placeholder="Available for collabs"
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-600">Bio</span>
            <textarea
              rows={3}
              maxLength={400}
              value={profile.bio ?? ""}
              onChange={(event) =>
                commitProfile({
                  bio: event.target.value ? event.target.value : undefined,
                })
              }
              onBlur={() => {
                const trimmed = (profile.bio ?? "").trim();
                const next = trimmed || undefined;
                if (next !== profile.bio) {
                  commitProfile({ bio: next });
                }
              }}
              placeholder="Short bio shown on your Bento visiting card"
              className="resize-y rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-stone-600">
              Public Website URL
            </span>
            <input
              type="url"
              value={websiteDraft}
              onChange={(event) => {
                const value = event.target.value;
                setWebsiteDraft(value);
                if (!value.trim()) {
                  setWebsiteError(null);
                  commitProfile({ publicWebsite: undefined });
                  return;
                }
                const parsed = SafeHttpUrlSchema.safeParse(value);
                if (!parsed.success) {
                  setWebsiteError("Enter a valid http:// or https:// URL");
                  return;
                }
                setWebsiteError(null);
                commitProfile({ publicWebsite: parsed.data });
              }}
              onBlur={() => {
                if (websiteError) {
                  setWebsiteDraft(profile.publicWebsite ?? "");
                  setWebsiteError(null);
                }
              }}
              placeholder="https://example.com"
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
            />
            {websiteError ? (
              <span className="text-xs font-medium text-red-600">
                {websiteError}
              </span>
            ) : null}
          </label>
        </div>
      </div>
    );
  }

  const definition = getAnyWidgetDefinition(selectedWidget.type);
  const RegistryInspector = definition.Inspector;

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Widget Header + Quick Actions */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
            {definition.label}
          </div>
          <div className="font-mono text-[11px] text-stone-400">
            {selectedWidget.id}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Duplicate widget"
            onClick={() => onDuplicateWidget(selectedWidget.id)}
            className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Delete widget"
            onClick={() => onDeleteWidget(selectedWidget.id)}
            className="rounded-lg border border-stone-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Registry-resolved Widget Props Inspector */}
      <RegistryInspector
        id={selectedWidget.id}
        props={selectedWidget.props}
        onChangeProps={(nextProps) =>
          onChangeWidgetProps(selectedWidget.id, nextProps)
        }
      />

      {/* Geometry Controls */}
      <section className="flex flex-col gap-2.5 border-t border-stone-200 pt-4">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {mode === "canvas" ? "Canvas Geometry & Layers" : "Bento Card Layout"}
        </span>

        {mode === "canvas" ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-stone-500">
                  X (px)
                </span>
                <input
                  type="number"
                  value={Math.round(selectedWidget.canvas.x)}
                  onChange={(event) =>
                    onChangeWidgetCanvas(
                      selectedWidget.id,
                      clampCanvasGeometry(
                        {
                          ...selectedWidget.canvas,
                          x: Number(event.target.value) || 0,
                        },
                        artboardWidth,
                      ),
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-stone-500">
                  Y (px)
                </span>
                <input
                  type="number"
                  value={Math.round(selectedWidget.canvas.y)}
                  onChange={(event) =>
                    onChangeWidgetCanvas(
                      selectedWidget.id,
                      clampCanvasGeometry(
                        {
                          ...selectedWidget.canvas,
                          y: Number(event.target.value) || 0,
                        },
                        artboardWidth,
                      ),
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-stone-500">
                  Width (px)
                </span>
                <input
                  type="number"
                  value={Math.round(selectedWidget.canvas.width)}
                  onChange={(event) =>
                    onChangeWidgetCanvas(
                      selectedWidget.id,
                      clampCanvasGeometry(
                        {
                          ...selectedWidget.canvas,
                          width: Number(event.target.value) || 80,
                        },
                        artboardWidth,
                      ),
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-stone-500">
                  Height (px)
                </span>
                <input
                  type="number"
                  value={Math.round(selectedWidget.canvas.height)}
                  onChange={(event) =>
                    onChangeWidgetCanvas(
                      selectedWidget.id,
                      clampCanvasGeometry(
                        {
                          ...selectedWidget.canvas,
                          height: Number(event.target.value) || 60,
                        },
                        artboardWidth,
                      ),
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs text-stone-600">
                <span className="font-medium">Rotation</span>
                <span className="font-mono">
                  {Math.round(selectedWidget.canvas.rotation)}°
                </span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={selectedWidget.canvas.rotation}
                onChange={(event) =>
                  onChangeWidgetCanvas(
                    selectedWidget.id,
                    clampCanvasGeometry(
                      {
                        ...selectedWidget.canvas,
                        rotation: Number(event.target.value),
                      },
                      artboardWidth,
                    ),
                  )
                }
              />
            </label>

            <div className="flex items-center justify-between gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1.5">
              <span className="px-1.5 font-mono text-xs font-semibold text-stone-600">
                Layer z:{selectedWidget.canvas.zIndex}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Send to back"
                  onClick={() => onZIndexAction(selectedWidget.id, "back")}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Send backward"
                  onClick={() => onZIndexAction(selectedWidget.id, "backward")}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Bring forward"
                  onClick={() => onZIndexAction(selectedWidget.id, "forward")}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Bring to front"
                  onClick={() => onZIndexAction(selectedWidget.id, "front")}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
                >
                  <ArrowUpToLine className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-stone-600">
                  Columns (1–4)
                </span>
                <select
                  value={selectedWidget.bento.colSpan}
                  onChange={(event) =>
                    onChangeWidgetBento(selectedWidget.id, {
                      colSpan: Number(event.target.value),
                    })
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  {[1, 2, 3, 4].map((span) => (
                    <option key={span} value={span}>
                      {span} {span === 1 ? "column" : "columns"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-stone-600">
                  Rows (1–4)
                </span>
                <select
                  value={selectedWidget.bento.rowSpan}
                  onChange={(event) =>
                    onChangeWidgetBento(selectedWidget.id, {
                      rowSpan: Number(event.target.value),
                    })
                  }
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  {[1, 2, 3, 4].map((span) => (
                    <option key={span} value={span}>
                      {span} {span === 1 ? "row" : "rows"}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={Boolean(selectedWidget.bento.hidden)}
                onChange={(event) =>
                  onChangeWidgetBento(selectedWidget.id, {
                    hidden: event.target.checked,
                  })
                }
              />
              <span>Hide this card in Bento mode</span>
            </label>
          </div>
        )}
      </section>

      {/* Card Surface Appearance */}
      <section className="flex flex-col gap-2.5 border-t border-stone-200 pt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Card Surface Style
          </span>
          <button
            type="button"
            onClick={() =>
              onChangeWidgetStyle(selectedWidget.id, {
                backgroundColor: undefined,
                textColor: undefined,
                borderColor: undefined,
              })
            }
            className="text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            Use theme colors
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-500">Fill</span>
            <input
              type="color"
              value={selectedWidget.style.backgroundColor ?? "#FFFDF8"}
              onChange={(event) =>
                onChangeWidgetStyle(selectedWidget.id, {
                  backgroundColor: event.target.value,
                })
              }
              className="h-8 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-0.5"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-500">Text</span>
            <input
              type="color"
              value={selectedWidget.style.textColor ?? "#1F1B18"}
              onChange={(event) =>
                onChangeWidgetStyle(selectedWidget.id, {
                  textColor: event.target.value,
                })
              }
              className="h-8 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-0.5"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-500">
              Border
            </span>
            <input
              type="color"
              value={selectedWidget.style.borderColor ?? "#E4DAC7"}
              onChange={(event) =>
                onChangeWidgetStyle(selectedWidget.id, {
                  borderColor: event.target.value,
                })
              }
              className="h-8 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-0.5"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-500">
              Border Style
            </span>
            <select
              value={selectedWidget.style.borderStyle ?? "solid"}
              onChange={(event) =>
                onChangeWidgetStyle(selectedWidget.id, {
                  borderStyle: event.target.value as WidgetStyle["borderStyle"],
                })
              }
              className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
              <option value="none">None</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-500">
              Shadow
            </span>
            <select
              value={selectedWidget.style.shadow ?? "soft"}
              onChange={(event) =>
                onChangeWidgetStyle(selectedWidget.id, {
                  shadow: event.target.value as WidgetStyle["shadow"],
                })
              }
              className="rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="soft">Soft</option>
              <option value="hard">Hard Ink</option>
              <option value="none">None</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span className="font-medium">Corner Radius</span>
            <span className="font-mono">
              {selectedWidget.style.borderRadius ?? 18}px
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={48}
            step={2}
            value={selectedWidget.style.borderRadius ?? 18}
            onChange={(event) =>
              onChangeWidgetStyle(selectedWidget.id, {
                borderRadius: Number(event.target.value),
              })
            }
          />
        </label>

        <label className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span className="font-medium">Opacity</span>
            <span className="font-mono">
              {Math.round((selectedWidget.style.opacity ?? 1) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.05}
            value={selectedWidget.style.opacity ?? 1}
            onChange={(event) =>
              onChangeWidgetStyle(selectedWidget.id, {
                opacity: Number(event.target.value),
              })
            }
          />
        </label>
      </section>
    </div>
  );
}
