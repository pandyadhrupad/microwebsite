"use client";

import { AlertTriangle, RotateCcw, Sparkles } from "lucide-react";
import { useMemo } from "react";
import {
  MAX_CUSTOM_CSS_BYTES,
  sanitizeAndScopeCustomCss,
} from "@/lib/css-sanitizer";
import { THEME_PRESETS } from "@/lib/themes";
import type { ThemePresetId, ThemeSettings } from "@/widgets/schema";

interface ThemePanelProps {
  pageId: string;
  theme: ThemeSettings;
  onChangeTheme: (nextTheme: ThemeSettings) => void;
}

const EXAMPLE_CUSTOM_CSS = `/* Scoped automatically to your page */
header h1 {
  letter-spacing: -0.03em;
}

[data-widget-type="text-sticker"] {
  transition: transform 180ms ease;
}`;

export function ThemePanel({
  pageId,
  theme,
  onChangeTheme,
}: ThemePanelProps) {
  const activePreset = THEME_PRESETS[theme.preset];
  const presets = Object.values(THEME_PRESETS);

  const customCssValue = theme.customCss ?? "";
  const cssByteCount = useMemo(
    () => new TextEncoder().encode(customCssValue).byteLength,
    [customCssValue],
  );

  const cssAnalysis = useMemo(
    () => sanitizeAndScopeCustomCss(customCssValue, pageId),
    [customCssValue, pageId],
  );

  const handleSelectPreset = (presetId: ThemePresetId) => {
    onChangeTheme({
      ...theme,
      preset: presetId,
      backgroundColor: undefined,
      textColor: undefined,
      accentColor: undefined,
    });
  };

  const resetColors = () => {
    onChangeTheme({
      ...theme,
      backgroundColor: undefined,
      textColor: undefined,
      accentColor: undefined,
    });
  };

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Theme Presets */}
      <section className="flex flex-col gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Theme Presets
        </span>
        <div className="grid grid-cols-1 gap-2">
          {presets.map((preset) => {
            const active = theme.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? "border-stone-900 bg-stone-900/5 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-400"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-stone-900">
                    {preset.name}
                  </div>
                  <div className="truncate text-[11px] text-stone-500">
                    {preset.description}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className="h-5 w-5 rounded-full border border-stone-300"
                    style={{ backgroundColor: preset.pageBackground }}
                  />
                  <span
                    className="h-5 w-5 rounded-full border border-stone-300"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Color Overrides */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Color Overrides
          </span>
          <button
            type="button"
            onClick={resetColors}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600">
              Background
            </span>
            <input
              type="color"
              value={theme.backgroundColor ?? activePreset.pageBackground}
              onChange={(event) =>
                onChangeTheme({
                  ...theme,
                  backgroundColor: event.target.value,
                })
              }
              className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600">Text</span>
            <input
              type="color"
              value={theme.textColor ?? activePreset.pageForeground}
              onChange={(event) =>
                onChangeTheme({
                  ...theme,
                  textColor: event.target.value,
                })
              }
              className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-stone-600">
              Accent
            </span>
            <input
              type="color"
              value={theme.accentColor ?? activePreset.accentColor}
              onChange={(event) =>
                onChangeTheme({
                  ...theme,
                  accentColor: event.target.value,
                })
              }
              className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
            />
          </label>
        </div>
      </section>

      {/* Tumblr-style Scoped Custom CSS */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Scoped Custom CSS
          </span>
          <span className="font-mono text-[11px] text-stone-500">
            {cssByteCount}/{MAX_CUSTOM_CSS_BYTES} B
          </span>
        </div>

        <p className="m-0 text-xs leading-relaxed text-stone-500">
          Parsed via PostCSS AST and automatically scoped inside{" "}
          <code className="rounded bg-stone-100 px-1 py-0.5 text-[11px]">
            .micro-page-root
          </code>
          . Disallowed rules (
          <code className="rounded bg-stone-100 px-1 py-0.5 text-[11px]">
            @import
          </code>
          ,{" "}
          <code className="rounded bg-stone-100 px-1 py-0.5 text-[11px]">
            url(...)
          </code>
          ,{" "}
          <code className="rounded bg-stone-100 px-1 py-0.5 text-[11px]">
            position: fixed
          </code>
          ) are stripped or clamped.
        </p>

        <textarea
          rows={7}
          spellCheck={false}
          value={customCssValue}
          onChange={(event) =>
            onChangeTheme({
              ...theme,
              customCss: event.target.value.slice(0, MAX_CUSTOM_CSS_BYTES),
            })
          }
          placeholder={EXAMPLE_CUSTOM_CSS}
          className="resize-y rounded-xl border border-stone-200 bg-stone-950 p-3 font-mono text-xs leading-relaxed text-emerald-200 outline-none focus:border-stone-500"
        />

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              onChangeTheme({
                ...theme,
                customCss: EXAMPLE_CUSTOM_CSS,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <Sparkles className="h-3 w-3" />
            <span>Insert snippet</span>
          </button>

          {customCssValue ? (
            <button
              type="button"
              onClick={() =>
                onChangeTheme({
                  ...theme,
                  customCss: undefined,
                })
              }
              className="text-xs font-medium text-stone-500 hover:text-stone-900"
            >
              Clear CSS
            </button>
          ) : null}
        </div>

        {cssAnalysis.warnings.length > 0 ? (
          <div className="flex flex-col gap-1 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Sanitizer Notices</span>
            </div>
            <ul className="m-0 list-disc pl-4">
              {cssAnalysis.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
