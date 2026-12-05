import type { WidgetInstance } from "@/widgets/registry";
import type { BentoGeometry, CanvasGeometry } from "@/widgets/schema";

export type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export const CANVAS_BOUNDS = {
  minX: 0,
  maxX: 2000,
  minY: 0,
  maxY: 4000,
  minWidth: 80,
  maxWidth: 1200,
  minHeight: 60,
  maxHeight: 1200,
  minZ: 0,
  maxZ: 999,
  minRotation: -180,
  maxRotation: 180,
  defaultArtboardWidth: 960,
} as const;

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeRotationDegrees(degrees: number): number {
  let normalized = ((degrees + 180) % 360 + 360) % 360 - 180;
  if (normalized === -180 && degrees > 0) {
    normalized = 180;
  }
  return Math.round(normalized * 10) / 10;
}

export function clampCanvasGeometry(
  canvas: CanvasGeometry,
  artboardWidth: number = CANVAS_BOUNDS.defaultArtboardWidth,
): CanvasGeometry {
  const maxWidth = Math.max(
    CANVAS_BOUNDS.minWidth,
    Math.min(CANVAS_BOUNDS.maxWidth, artboardWidth),
  );
  const width = Math.round(
    clampNumber(canvas.width, CANVAS_BOUNDS.minWidth, maxWidth),
  );
  const height = Math.round(
    clampNumber(
      canvas.height,
      CANVAS_BOUNDS.minHeight,
      CANVAS_BOUNDS.maxHeight,
    ),
  );
  const maxX = Math.max(0, artboardWidth - width);

  return {
    x: Math.round(clampNumber(canvas.x, CANVAS_BOUNDS.minX, maxX)),
    y: Math.round(clampNumber(canvas.y, CANVAS_BOUNDS.minY, CANVAS_BOUNDS.maxY)),
    width,
    height,
    zIndex: Math.round(
      clampNumber(canvas.zIndex, CANVAS_BOUNDS.minZ, CANVAS_BOUNDS.maxZ),
    ),
    rotation: clampNumber(
      normalizeRotationDegrees(canvas.rotation),
      CANVAS_BOUNDS.minRotation,
      CANVAS_BOUNDS.maxRotation,
    ),
  };
}

/**
 * Resizes a possibly-rotated canvas widget from any of 8 handles while keeping
 * the opposite edge or corner stationary in world coordinates and staying
 * inside the artboard bounds (`x >= 0`, `y >= 0`, `x + width <= artboardWidth`).
 */
export function computeRotatedResize(
  initial: CanvasGeometry,
  handle: ResizeHandle,
  deltaCanvasX: number,
  deltaCanvasY: number,
  artboardWidth: number = CANVAS_BOUNDS.defaultArtboardWidth,
): CanvasGeometry {
  const rad = (initial.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dxLocal = deltaCanvasX * cos + deltaCanvasY * sin;
  const dyLocal = -deltaCanvasX * sin + deltaCanvasY * cos;

  const hasLeft = handle.includes("w");
  const hasRight = handle.includes("e");
  const hasTop = handle.includes("n");
  const hasBottom = handle.includes("s");

  const maxAllowedWidth = Math.max(
    CANVAS_BOUNDS.minWidth,
    Math.min(CANVAS_BOUNDS.maxWidth, artboardWidth),
  );

  let nextWidth = initial.width;
  let localShiftX = 0;

  if (hasLeft) {
    const unrotatedMaxWidth =
      initial.rotation === 0
        ? Math.min(maxAllowedWidth, initial.x + initial.width)
        : maxAllowedWidth;
    nextWidth = clampNumber(
      initial.width - dxLocal,
      CANVAS_BOUNDS.minWidth,
      Math.max(CANVAS_BOUNDS.minWidth, unrotatedMaxWidth),
    );
    const dw = nextWidth - initial.width;
    localShiftX = -dw / 2;
  } else if (hasRight) {
    const unrotatedMaxWidth =
      initial.rotation === 0
        ? Math.min(maxAllowedWidth, artboardWidth - initial.x)
        : maxAllowedWidth;
    nextWidth = clampNumber(
      initial.width + dxLocal,
      CANVAS_BOUNDS.minWidth,
      Math.max(CANVAS_BOUNDS.minWidth, unrotatedMaxWidth),
    );
    const dw = nextWidth - initial.width;
    localShiftX = dw / 2;
  }

  let nextHeight = initial.height;
  let localShiftY = 0;

  if (hasTop) {
    const unrotatedMaxHeight =
      initial.rotation === 0
        ? Math.min(CANVAS_BOUNDS.maxHeight, initial.y + initial.height)
        : CANVAS_BOUNDS.maxHeight;
    nextHeight = clampNumber(
      initial.height - dyLocal,
      CANVAS_BOUNDS.minHeight,
      Math.max(CANVAS_BOUNDS.minHeight, unrotatedMaxHeight),
    );
    const dh = nextHeight - initial.height;
    localShiftY = -dh / 2;
  } else if (hasBottom) {
    nextHeight = clampNumber(
      initial.height + dyLocal,
      CANVAS_BOUNDS.minHeight,
      CANVAS_BOUNDS.maxHeight,
    );
    const dh = nextHeight - initial.height;
    localShiftY = dh / 2;
  }

  const worldShiftX = localShiftX * cos - localShiftY * sin;
  const worldShiftY = localShiftX * sin + localShiftY * cos;

  const oldCenterX = initial.x + initial.width / 2;
  const oldCenterY = initial.y + initial.height / 2;
  const newCenterX = oldCenterX + worldShiftX;
  const newCenterY = oldCenterY + worldShiftY;

  return clampCanvasGeometry(
    {
      ...initial,
      x: newCenterX - nextWidth / 2,
      y: newCenterY - nextHeight / 2,
      width: nextWidth,
      height: nextHeight,
    },
    artboardWidth,
  );
}

export function computeRotationDegrees(
  centerX: number,
  centerY: number,
  pointerX: number,
  pointerY: number,
  snapTo15: boolean = false,
): number {
  const raw =
    (Math.atan2(pointerY - centerY, pointerX - centerX) * 180) / Math.PI + 90;
  let normalized = normalizeRotationDegrees(raw);
  if (snapTo15) {
    normalized = Math.round(normalized / 15) * 15;
    if (normalized === -180) {
      normalized = 180;
    }
  }
  return clampNumber(
    normalized,
    CANVAS_BOUNDS.minRotation,
    CANVAS_BOUNDS.maxRotation,
  );
}

export type ZIndexAction = "forward" | "backward" | "front" | "back";

export function adjustWidgetZIndex(
  widgets: WidgetInstance[],
  widgetId: string,
  action: ZIndexAction,
): WidgetInstance[] {
  const target = widgets.find((w) => w.id === widgetId);
  if (!target) {
    return widgets;
  }

  const zValues = widgets.map((w) => w.canvas.zIndex);
  const maxZ = zValues.length > 0 ? Math.max(...zValues) : 0;
  const minZ = zValues.length > 0 ? Math.min(...zValues) : 0;

  let nextZ = target.canvas.zIndex;
  switch (action) {
    case "forward":
      nextZ = clampNumber(target.canvas.zIndex + 1, 0, CANVAS_BOUNDS.maxZ);
      break;
    case "backward":
      nextZ = clampNumber(target.canvas.zIndex - 1, 0, CANVAS_BOUNDS.maxZ);
      break;
    case "front":
      nextZ = clampNumber(
        target.canvas.zIndex >= maxZ ? maxZ : maxZ + 1,
        0,
        CANVAS_BOUNDS.maxZ,
      );
      break;
    case "back":
      nextZ = clampNumber(
        target.canvas.zIndex <= minZ ? Math.max(0, minZ - 1) : Math.max(0, minZ - 1),
        0,
        CANVAS_BOUNDS.maxZ,
      );
      break;
  }

  return widgets.map((widget) =>
    widget.id === widgetId
      ? {
          ...widget,
          canvas: {
            ...widget.canvas,
            zIndex: nextZ,
          },
        }
      : widget,
  );
}

export function reorderBentoWidgets(
  widgets: WidgetInstance[],
  draggedId: string,
  targetId: string,
): WidgetInstance[] {
  if (draggedId === targetId) {
    return widgets;
  }

  const sorted = [...widgets].sort((a, b) => a.bento.order - b.bento.order);
  const fromIndex = sorted.findIndex((w) => w.id === draggedId);
  const toIndex = sorted.findIndex((w) => w.id === targetId);
  if (fromIndex === -1 || toIndex === -1) {
    return widgets;
  }

  const [moved] = sorted.splice(fromIndex, 1);
  if (!moved) {
    return widgets;
  }
  sorted.splice(toIndex, 0, moved);

  const orderById = new Map<string, number>();
  sorted.forEach((widget, index) => {
    orderById.set(widget.id, index);
  });

  return widgets.map((widget) => ({
    ...widget,
    bento: {
      ...widget.bento,
      order: orderById.get(widget.id) ?? widget.bento.order,
    },
  }));
}

export function stepBentoWidgetOrder(
  widgets: WidgetInstance[],
  widgetId: string,
  direction: -1 | 1,
): WidgetInstance[] {
  const visibleSorted = [...widgets]
    .filter((w) => !w.bento.hidden)
    .sort((a, b) => a.bento.order - b.bento.order);
  const currentIndex = visibleSorted.findIndex((w) => w.id === widgetId);
  if (currentIndex === -1) {
    return widgets;
  }
  const targetIndex = currentIndex + direction;
  if (targetIndex < 0 || targetIndex >= visibleSorted.length) {
    return widgets;
  }
  const target = visibleSorted[targetIndex];
  if (!target) {
    return widgets;
  }
  return reorderBentoWidgets(widgets, widgetId, target.id);
}

export function updateWidgetBentoGeometry(
  widgets: WidgetInstance[],
  widgetId: string,
  patch: Partial<BentoGeometry>,
): WidgetInstance[] {
  return widgets.map((widget) => {
    if (widget.id !== widgetId) {
      return widget;
    }
    return {
      ...widget,
      bento: {
        colSpan: clampNumber(
          Math.round(patch.colSpan ?? widget.bento.colSpan),
          1,
          4,
        ),
        rowSpan: clampNumber(
          Math.round(patch.rowSpan ?? widget.bento.rowSpan),
          1,
          4,
        ),
        order: clampNumber(
          Math.round(patch.order ?? widget.bento.order),
          0,
          500,
        ),
        hidden: patch.hidden ?? widget.bento.hidden,
      },
    };
  });
}
