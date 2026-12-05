"use client";

import { useEffect, useRef, useState } from "react";
import type { CanvasConfig } from "@/widgets/schema";
import type { WidgetInstance } from "@/widgets/registry";
import { WidgetFrame } from "./WidgetFrame";

interface CanvasSurfaceProps {
  widgets: WidgetInstance[];
  canvasConfig: CanvasConfig;
  pageId?: string;
  handle?: string;
  pageUrl?: string;
  forceMobile?: boolean;
  isPreview?: boolean;
}

export function CanvasSurface({
  widgets,
  canvasConfig,
  pageId,
  handle,
  pageUrl,
  forceMobile = false,
  isPreview = false,
}: CanvasSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const canonicalWidth = canvasConfig.width;
  const maxWidgetBottom = widgets.reduce((acc, widget) => {
    const bottom = widget.canvas.y + widget.canvas.height + 48;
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

  const mobileOrderedWidgets = [...widgets].sort((a, b) => {
    if (a.canvas.y !== b.canvas.y) {
      return a.canvas.y - b.canvas.y;
    }
    return a.canvas.x - b.canvas.x;
  });

  return (
    <>
      {/* Desktop / Tablet scaled canonical collage surface */}
      {!forceMobile ? (
        <div
          ref={containerRef}
          className="hidden w-full md:block"
          style={{ height: `${Math.round(maxWidgetBottom * scale)}px` }}
        >
          <div
            className="relative origin-top-left"
            style={{
              width: `${canonicalWidth}px`,
              height: `${maxWidgetBottom}px`,
              transform: `scale(${scale})`,
            }}
          >
            {widgets.map((widget) => (
              <div
                key={widget.id}
                data-widget-id={widget.id}
                data-widget-type={widget.type}
                className="absolute"
                style={{
                  left: `${widget.canvas.x}px`,
                  top: `${widget.canvas.y}px`,
                  width: `${widget.canvas.width}px`,
                  height: `${widget.canvas.height}px`,
                  zIndex: widget.canvas.zIndex,
                  transform: `rotate(${widget.canvas.rotation}deg)`,
                }}
              >
                <WidgetFrame
                  widget={widget}
                  mode="canvas"
                  pageId={pageId}
                  handle={handle}
                  pageUrl={pageUrl}
                  isPreview={isPreview}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Mobile legible reflow stack */}
      <div className={forceMobile ? "flex flex-col gap-4" : "flex flex-col gap-4 md:hidden"}>
        {mobileOrderedWidgets.map((widget) => {
          const gentleTilt = Math.max(-2, Math.min(2, widget.canvas.rotation * 0.25));
          return (
            <div
              key={widget.id}
              data-widget-id={widget.id}
              data-widget-type={widget.type}
              className="w-full"
              style={{
                minHeight: `${Math.min(widget.canvas.height, 240)}px`,
                transform: `rotate(${gentleTilt}deg)`,
              }}
            >
              <WidgetFrame
                widget={widget}
                mode="canvas"
                pageId={pageId}
                handle={handle}
                pageUrl={pageUrl}
                isPreview={isPreview}
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
