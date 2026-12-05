"use client";

import type { WidgetInspectorProps } from "@/widgets/schema";
import { GuestbookPropsSchema, type GuestbookProps } from "./schema";

export function GuestbookInspector({
  props,
  onChangeProps,
}: WidgetInspectorProps<GuestbookProps>) {
  const commitProps = (patch: Partial<GuestbookProps>) => {
    const parsed = GuestbookPropsSchema.safeParse({
      ...props,
      ...patch,
    });
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Title</span>
        <input
          type="text"
          maxLength={60}
          value={props.title}
          onChange={(event) =>
            commitProps({ title: event.target.value || "Guestbook" })
          }
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Subtitle</span>
        <textarea
          rows={2}
          maxLength={160}
          value={props.subtitle}
          onChange={(event) => commitProps({ subtitle: event.target.value })}
          className="resize-y rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <label className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span className="font-semibold">Visible Approved Notes</span>
          <span className="font-mono">{props.maxVisibleEntries}</span>
        </div>
        <input
          type="range"
          min={1}
          max={20}
          step={1}
          value={props.maxVisibleEntries}
          onChange={(event) =>
            commitProps({ maxVisibleEntries: Number(event.target.value) })
          }
        />
      </label>

      <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
        <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={props.allowDoodles}
            onChange={(event) =>
              commitProps({ allowDoodles: event.target.checked })
            }
          />
          <span>Allow freehand doodles</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={props.allowMediaRec}
            onChange={(event) =>
              commitProps({ allowMediaRec: event.target.checked })
            }
          />
          <span>Allow song/movie/anime recommendations</span>
        </label>
      </div>
    </div>
  );
}
