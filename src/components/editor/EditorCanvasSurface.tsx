"use client";

import {
  ArrowDown,
  ArrowUp,
  Copy,
  RotateCw,
  Trash2,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { WidgetFrame } from "@/components/renderer/WidgetFrame";
import {
  clampCanvasGeometry,
  computeRotatedResize,
  computeRotationDegrees,
  type ResizeHandle,
  type ZIndexAction,
} from "@/lib/geometry";
import type { WidgetInstance } from "@/widgets/registry";
import type { CanvasConfig, CanvasGeometry } from "@/widgets/schema";

interface EditorCanvasSurfaceProps {
  widgets: WidgetInstance[];
  canvasConfig: CanvasConfig;
  pageUrl?: string;
  selectedWidgetId: string | null;
  onSelectWidget: (widgetId: string | null) => void;
  onLiveGeometryChange: (widgetId: string, canvas: CanvasGeometry) => void;
  onCommitGeometryChange: (
    beforeWidgets: WidgetInstance[],
    afterWidgets: WidgetInstance[],
  ) => void;
  onZIndexAction: (widgetId: string, action: ZIndexAction) => void;
  onDuplicateWidget: (widgetId: string) => void;
  onDeleteWidget: (widgetId: string) => void;
}

type InteractionState =
  | {
      kind: "move";
      widgetId: string;
      startClientX: number;
      startClientY: number;
      initialCanvas: CanvasGeometry;
      snapshotBefore: WidgetInstance[];
    }
  | {
      kind: "resize";
      widgetId: string;
      handle: ResizeHandle;
      startClientX: number;
      startClientY: number;
      initialCanvas: CanvasGeometry;
      snapshotBefore: WidgetInstance[];
    }
  | {
      kind: "rotate";
      widgetId: string;
      centerClientX: number;
      centerClientY: number;
      initialCanvas: CanvasGeometry;
      snapshotBefore: WidgetInstance[];
    };

const RESIZE_HANDLES: Array<{
  handle: ResizeHandle;
  positionClass: string;
  cursorClass: string;
}> = [
  { handle: "nw", positionClass: "-left-1.5 -top-1.5", cursorClass: "cursor-nwse-resize" },
  { handle: "n", positionClass: "left-1/2 -top-1.5 -translate-x-1/2", cursorClass: "cursor-ns-resize" },
  { handle: "ne", positionClass: "-right-1.5 -top-1.5", cursorClass: "cursor-nesw-resize" },
  { handle: "e", positionClass: "-right-1.5 top-1/2 -translate-y-1/2", cursorClass: "cursor-ew-resize" },
  { handle: "se", positionClass: "-bottom-1.5 -right-1.5", cursorClass: "cursor-nwse-resize" },
  { handle: "s", positionClass: "-bottom-1.5 left-1/2 -translate-x-1/2", cursorClass: "cursor-ns-resize" },
  { handle: "sw", positionClass: "-bottom-1.5 -left-1.5", cursorClass: "cursor-nesw-resize" },
  { handle: "w", positionClass: "-left-1.5 top-1/2 -translate-y-1/2", cursorClass: "cursor-ew-resize" },
];

export function EditorCanvasSurface({
  widgets,
  canvasConfig,
  pageUrl,
  selectedWidgetId,
  onSelectWidget,
  onLiveGeometryChange,
  onCommitGeometryChange,
  onZIndexAction,
  onDuplicateWidget,
  onDeleteWidget,
}: EditorCanvasSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const widgetsRef = useRef(widgets);
  widgetsRef.current = widgets;

  const [scale, setScale] = useState(1);
  const [interaction, setInteraction] = useState<InteractionState | null>(null);

  const canonicalWidth = canvasConfig.width;
  const maxWidgetBottom = widgets.reduce((acc, widget) => {
    const bottom = widget.canvas.y + widget.canvas.height + 72;
    return Math.max(acc, bottom);
  }, canvasConfig.minHeight);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const updateScale = () => {
      const availableWidth = element.clientWidth;
      if (availableWidth > 0) {
        setScale(Math.min(1, availableWidth / canonicalWidth));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(element);
    return () => observer.disconnect();
  }, [canonicalWidth]);

  useEffect(() => {
    if (!interaction) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const currentScale = scale > 0 ? scale : 1;

      if (interaction.kind === "move") {
        const dx = (event.clientX - interaction.startClientX) / currentScale;
        const dy = (event.clientY - interaction.startClientY) / currentScale;
        const nextCanvas = clampCanvasGeometry(
          {
            ...interaction.initialCanvas,
            x: interaction.initialCanvas.x + dx,
            y: interaction.initialCanvas.y + dy,
          },
          canonicalWidth,
        );
        onLiveGeometryChange(interaction.widgetId, nextCanvas);
        return;
      }

      if (interaction.kind === "resize") {
        const dx = (event.clientX - interaction.startClientX) / currentScale;
        const dy = (event.clientY - interaction.startClientY) / currentScale;
        const nextCanvas = computeRotatedResize(
          interaction.initialCanvas,
          interaction.handle,
          dx,
          dy,
          canonicalWidth,
        );
        onLiveGeometryChange(interaction.widgetId, nextCanvas);
        return;
      }

      if (interaction.kind === "rotate") {
        const nextRotation = computeRotationDegrees(
          interaction.centerClientX,
          interaction.centerClientY,
          event.clientX,
          event.clientY,
          event.shiftKey,
        );
        const nextCanvas = clampCanvasGeometry(
          {
            ...interaction.initialCanvas,
            rotation: nextRotation,
          },
          canonicalWidth,
        );
        onLiveGeometryChange(interaction.widgetId, nextCanvas);
      }
    };

    const handlePointerUp = () => {
      const afterWidgets = widgetsRef.current;
      onCommitGeometryChange(interaction.snapshotBefore, afterWidgets);
      setInteraction(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [
    interaction,
    scale,
    canonicalWidth,
    onLiveGeometryChange,
    onCommitGeometryChange,
  ]);

  const startMove = (
    event: ReactPointerEvent<HTMLDivElement>,
    widget: WidgetInstance,
  ) => {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    onSelectWidget(widget.id);
    setInteraction({
      kind: "move",
      widgetId: widget.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      initialCanvas: { ...widget.canvas },
      snapshotBefore: structuredClone(widgetsRef.current),
    });
  };

  const startResize = (
    event: ReactPointerEvent<HTMLButtonElement>,
    widget: WidgetInstance,
    handle: ResizeHandle,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    onSelectWidget(widget.id);
    setInteraction({
      kind: "resize",
      widgetId: widget.id,
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      initialCanvas: { ...widget.canvas },
      snapshotBefore: structuredClone(widgetsRef.current),
    });
  };

  const startRotate = (
    event: ReactPointerEvent<HTMLButtonElement>,
    widget: WidgetInstance,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    onSelectWidget(widget.id);

    const surfaceRect = surfaceRef.current?.getBoundingClientRect();
    if (!surfaceRect) {
      return;
    }

    const centerCanvasX = widget.canvas.x + widget.canvas.width / 2;
    const centerCanvasY = widget.canvas.y + widget.canvas.height / 2;
    const centerClientX = surfaceRect.left + centerCanvasX * scale;
    const centerClientY = surfaceRect.top + centerCanvasY * scale;

    setInteraction({
      kind: "rotate",
      widgetId: widget.id,
      centerClientX,
      centerClientY,
      initialCanvas: { ...widget.canvas },
      snapshotBefore: structuredClone(widgetsRef.current),
    });
  };

  return (
    <div
      ref={containerRef}
      className="w-full select-none"
      style={{ height: `${Math.round(maxWidgetBottom * scale)}px` }}
      onPointerDown={() => onSelectWidget(null)}
    >
      <div
        ref={surfaceRef}
        className="relative origin-top-left rounded-3xl border border-dashed border-stone-400/40"
        style={{
          width: `${canonicalWidth}px`,
          height: `${maxWidgetBottom}px`,
          transform: `scale(${scale})`,
        }}
      >
        {widgets.map((widget) => {
          const isSelected = widget.id === selectedWidgetId;
          const isInteracting = interaction?.widgetId === widget.id;

          return (
            <div
              key={widget.id}
              data-editor-widget-id={widget.id}
              onPointerDown={(event) => startMove(event, widget)}
              className={`group absolute touch-none transition-shadow ${
                isSelected
                  ? "cursor-grab active:cursor-grabbing"
                  : "cursor-pointer hover:ring-2 hover:ring-amber-500/60 hover:ring-offset-2"
              }`}
              style={{
                left: `${widget.canvas.x}px`,
                top: `${widget.canvas.y}px`,
                width: `${widget.canvas.width}px`,
                height: `${widget.canvas.height}px`,
                zIndex: widget.canvas.zIndex,
                transform: `rotate(${widget.canvas.rotation}deg)`,
              }}
            >
              {/* Prevent accidental link navigation while manipulating widgets in edit mode */}
              <div className="pointer-events-none h-full w-full">
                <WidgetFrame
                  widget={widget}
                  mode="canvas"
                  pageUrl={pageUrl}
                  isPreview
                />
              </div>

              {isSelected ? (
                <>
                  {/* Selection border */}
                  <div className="pointer-events-none absolute -inset-0.5 rounded-[20px] ring-2 ring-amber-600" />

                  {/* Rotation stem & handle */}
                  <div className="absolute -top-9 left-1/2 flex -translate-x-1/2 flex-col items-center">
                    <button
                      type="button"
                      aria-label="Rotate widget"
                      title="Drag to rotate (hold Shift to snap 15°)"
                      onPointerDown={(event) => startRotate(event, widget)}
                      className="flex h-6 w-6 cursor-grab items-center justify-center rounded-full border border-amber-700 bg-white text-amber-700 shadow-sm hover:bg-amber-50 active:cursor-grabbing"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <div className="h-3 w-0.5 bg-amber-600" />
                  </div>

                  {/* Floating widget toolbar */}
                  <div
                    onPointerDown={(event) => event.stopPropagation()}
                    className="absolute -bottom-11 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-stone-300 bg-white/95 px-2 py-1 text-xs text-stone-800 shadow-lg backdrop-blur-sm"
                  >
                    <span className="px-1.5 font-mono text-[11px] font-semibold text-stone-500">
                      z:{widget.canvas.zIndex}
                    </span>
                    <button
                      type="button"
                      title="Bring forward"
                      onClick={() => onZIndexAction(widget.id, "forward")}
                      className="rounded-full p-1 hover:bg-stone-100"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Send backward"
                      onClick={() => onZIndexAction(widget.id, "backward")}
                      className="rounded-full p-1 hover:bg-stone-100"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate widget"
                      onClick={() => onDuplicateWidget(widget.id)}
                      className="rounded-full p-1 hover:bg-stone-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete widget"
                      onClick={() => onDeleteWidget(widget.id)}
                      className="rounded-full p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Live telemetry pill while dragging/resizing/rotating */}
                  {isInteracting ? (
                    <div className="pointer-events-none absolute -top-16 left-0 whitespace-nowrap rounded-md bg-stone-900 px-2 py-0.5 font-mono text-[11px] font-medium text-white shadow">
                      {Math.round(widget.canvas.x)},{Math.round(widget.canvas.y)}{" "}
                      · {Math.round(widget.canvas.width)}×
                      {Math.round(widget.canvas.height)} ·{" "}
                      {Math.round(widget.canvas.rotation)}°
                    </div>
                  ) : null}

                  {/* 8-point resize handles */}
                  {RESIZE_HANDLES.map(({ handle, positionClass, cursorClass }) => (
                    <button
                      key={handle}
                      type="button"
                      aria-label={`Resize ${handle}`}
                      onPointerDown={(event) => startResize(event, widget, handle)}
                      className={`absolute h-3.5 w-3.5 rounded-full border-2 border-amber-700 bg-white shadow-sm transition-transform hover:scale-125 ${positionClass} ${cursorClass}`}
                    />
                  ))}
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
