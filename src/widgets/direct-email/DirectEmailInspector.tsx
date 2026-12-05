"use client";

import type { WidgetInspectorProps } from "@/widgets/schema";
import {
  DIRECT_EMAIL_PRESET_CONFIGS,
  DirectEmailPropsSchema,
  type DirectEmailPreset,
  type DirectEmailProps,
} from "./schema";

const PRESET_OPTIONS: Array<{
  id: Exclude<DirectEmailPreset, "custom">;
  label: string;
}> = [
  { id: "send-note", label: "Send me a note" },
  { id: "hire-me", label: "Hire me" },
  { id: "ask-anonymously", label: "Ask anonymously" },
];

export function DirectEmailInspector({
  props,
  onChangeProps,
}: WidgetInspectorProps<DirectEmailProps>) {
  const commitProps = (patch: Partial<DirectEmailProps>) => {
    const parsed = DirectEmailPropsSchema.safeParse({
      ...props,
      ...patch,
    });
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  const applyPreset = (presetId: Exclude<DirectEmailPreset, "custom">) => {
    const config = DIRECT_EMAIL_PRESET_CONFIGS[presetId];
    commitProps({
      preset: presetId,
      buttonLabel: config.buttonLabel,
      modalTitle: config.modalTitle,
      description: config.description,
      placeholder: config.placeholder,
      submitLabel: config.submitLabel,
      allowReplyTo: config.allowReplyTo,
      requireName: config.requireName,
    });
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Dialog Preset
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {PRESET_OPTIONS.map((option) => {
            const active = props.preset === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => applyPreset(option.id)}
                className={`rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition-colors ${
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

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">
          Button Label
        </span>
        <input
          type="text"
          maxLength={60}
          value={props.buttonLabel}
          onChange={(event) =>
            commitProps({
              preset: "custom",
              buttonLabel: event.target.value || "Send me a note",
            })
          }
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">
          Modal & Card Title
        </span>
        <input
          type="text"
          maxLength={80}
          value={props.modalTitle}
          onChange={(event) =>
            commitProps({
              preset: "custom",
              modalTitle: event.target.value || "Send me a note",
            })
          }
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">
          Description
        </span>
        <textarea
          rows={2}
          maxLength={220}
          value={props.description}
          onChange={(event) =>
            commitProps({
              preset: "custom",
              description: event.target.value,
            })
          }
          className="resize-y rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Submit Label
          </span>
          <input
            type="text"
            maxLength={40}
            value={props.submitLabel}
            onChange={(event) =>
              commitProps({
                submitLabel: event.target.value || "Send note",
              })
            }
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Placeholder
          </span>
          <input
            type="text"
            maxLength={160}
            value={props.placeholder}
            onChange={(event) =>
              commitProps({ placeholder: event.target.value })
            }
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
        <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={props.allowReplyTo}
            onChange={(event) =>
              commitProps({ allowReplyTo: event.target.checked })
            }
          />
          <span>Show optional Reply-To Email field</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={props.requireName}
            onChange={(event) =>
              commitProps({ requireName: event.target.checked })
            }
          />
          <span>Require visitor name</span>
        </label>
      </div>
    </div>
  );
}
