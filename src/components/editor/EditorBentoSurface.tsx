"use client";

import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Trash2,
} from "lucide-react";
import { useState, type DragEvent } from "react";
import { WidgetFrame } from "@/components/renderer/WidgetFrame";
import type { WidgetInstance } from "@/widgets/registry";
import type { BentoGeometry, PublicProfile } from "@/widgets/schema";

interface EditorBentoSurfaceProps {
  profile: PublicProfile;
  widgets: WidgetInstance[];
  pageUrl?: string;
  selectedWidgetId: string | null;
  onSelectWidget: (widgetId: string | null) => void;
  onReorderWidgets: (draggedId: string, targetId: string) => void;
  onStepOrder: (widgetId: string, direction: -1 | 1) => void;
  onUpdateBento: (widgetId: string, patch: Partial<BentoGeometry>) => void;
  onDuplicateWidget: (widgetId: string) => void;
  onDeleteWidget: (widgetId: string) => void;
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

export function EditorBentoSurface({
  profile,
  widgets,
  pageUrl,
  selectedWidgetId,
  onSelectWidget,
  onReorderWidgets,
  onStepOrder,
  onUpdateBento,
  onDuplicateWidget,
  onDeleteWidget,
}: EditorBentoSurfaceProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const visibleWidgets = [...widgets]
    .filter((w) => !w.bento.hidden)
    .sort((a, b) => a.bento.order - b.bento.order);

  const hiddenWidgets = [...widgets]
    .filter((w) => w.bento.hidden)
    .sort((a, b) => a.bento.order - b.bento.order);

  const handleDragStart = (
    event: DragEvent<HTMLDivElement>,
    widgetId: string,
  ) => {
    setDraggedId(widgetId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", widgetId);
  };

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>,
    widgetId: string,
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverId !== widgetId) {
      setDragOverId(widgetId);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData("text/plain");
    if (sourceId && sourceId !== targetId) {
      onReorderWidgets(sourceId, targetId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <div
      className="flex flex-col gap-5"
      onClick={() => onSelectWidget(null)}
    >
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
              @draft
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
          <span
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-4 py-2 text-sm font-medium sm:self-center"
            style={{
              borderColor: "var(--mp-surface-border)",
              backgroundColor: "var(--mp-bg)",
              color: "var(--mp-fg)",
            }}
          >
            <Globe className="h-4 w-4" />
            <span>Website</span>
          </span>
        ) : null}
      </header>

      {/* Reorderable 4-Column Bento Grid */}
      <div className="grid auto-rows-[minmax(160px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        {visibleWidgets.map((widget, index) => {
          const colClass =
            COL_SPAN_CLASSES[widget.bento.colSpan] ?? COL_SPAN_CLASSES[2];
          const rowClass =
            ROW_SPAN_CLASSES[widget.bento.rowSpan] ?? ROW_SPAN_CLASSES[1];
          const isSelected = widget.id === selectedWidgetId;
          const isDragOver = dragOverId === widget.id && draggedId !== widget.id;

          return (
            <div
              key={widget.id}
              draggable
              onDragStart={(event) => handleDragStart(event, widget.id)}
              onDragOver={(event) => handleDragOver(event, widget.id)}
              onDrop={(event) => handleDrop(event, widget.id)}
              onDragEnd={handleDragEnd}
              onClick={(event) => {
                event.stopPropagation();
                onSelectWidget(widget.id);
              }}
              className={`group relative min-h-[160px] rounded-2xl transition-all ${colClass} ${rowClass} ${
                isSelected
                  ? "ring-2 ring-amber-600 ring-offset-2"
                  : "hover:ring-2 hover:ring-amber-500/50 hover:ring-offset-1"
              } ${isDragOver ? "scale-[0.98] ring-2 ring-dashed ring-amber-600" : ""} ${
                draggedId === widget.id ? "opacity-50" : "opacity-100"
              }`}
            >
              <div className="pointer-events-none h-full w-full">
                <WidgetFrame
                  widget={widget}
                  mode="bento"
                  pageUrl={pageUrl}
                  isPreview
                />
              </div>

              {/* Bento card inline controls */}
              <div
                onClick={(event) => event.stopPropagation()}
                className={`absolute right-2.5 top-2.5 z-20 flex flex-wrap items-center gap-1 rounded-xl border border-stone-200 bg-white/95 px-1.5 py-1 text-[11px] font-medium text-stone-800 shadow-md backdrop-blur-sm transition-opacity ${
                  isSelected
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
              >
                <span
                  title="Drag card to reorder"
                  className="inline-flex cursor-grab items-center px-0.5 text-stone-400 active:cursor-grabbing"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </span>

                <button
                  type="button"
                  title="Move earlier"
                  disabled={index === 0}
                  onClick={() => onStepOrder(widget.id, -1)}
                  className="rounded p-0.5 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Move later"
                  disabled={index === visibleWidgets.length - 1}
                  onClick={() => onStepOrder(widget.id, 1)}
                  className="rounded p-0.5 hover:bg-stone-100 disabled:opacity-30"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <span className="mx-0.5 h-3 w-px bg-stone-200" />

                <label className="inline-flex items-center gap-0.5 text-[10px] text-stone-500">
                  <span>W</span>
                  <select
                    aria-label="Column span"
                    value={widget.bento.colSpan}
                    onChange={(event) =>
                      onUpdateBento(widget.id, {
                        colSpan: Number(event.target.value),
                      })
                    }
                    className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 text-[11px] font-semibold text-stone-800"
                  >
                    {[1, 2, 3, 4].map((span) => (
                      <option key={span} value={span}>
                        {span}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-0.5 text-[10px] text-stone-500">
                  <span>H</span>
                  <select
                    aria-label="Row span"
                    value={widget.bento.rowSpan}
                    onChange={(event) =>
                      onUpdateBento(widget.id, {
                        rowSpan: Number(event.target.value),
                      })
                    }
                    className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 text-[11px] font-semibold text-stone-800"
                  >
                    {[1, 2, 3, 4].map((span) => (
                      <option key={span} value={span}>
                        {span}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  title="Hide in Bento mode"
                  onClick={() => onUpdateBento(widget.id, { hidden: true })}
                  className="rounded p-0.5 hover:bg-stone-100"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplicate widget"
                  onClick={() => onDuplicateWidget(widget.id)}
                  className="rounded p-0.5 hover:bg-stone-100"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete widget"
                  onClick={() => onDeleteWidget(widget.id)}
                  className="rounded p-0.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hidden Widgets Tray */}
      {hiddenWidgets.length > 0 ? (
        <div
          onClick={(event) => event.stopPropagation()}
          className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-4 text-stone-700"
        >
          <p className="m-0 mb-2.5 text-xs font-bold uppercase tracking-wider text-stone-500">
            Hidden in Bento Mode ({hiddenWidgets.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {hiddenWidgets.map((widget) => (
              <button
                key={widget.id}
                type="button"
                onClick={() => onUpdateBento(widget.id, { hidden: false })}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Show {widget.type}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
