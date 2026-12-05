import { getAnyWidgetDefinition, type WidgetInstance } from "@/widgets/registry";
import type { LayoutMode } from "@/widgets/schema";

interface WidgetFrameProps {
  widget: WidgetInstance;
  mode: LayoutMode;
  pageId?: string;
  handle?: string;
  pageUrl?: string;
  isPreview?: boolean;
}

export function WidgetFrame({
  widget,
  mode,
  pageId,
  handle,
  pageUrl,
  isPreview,
}: WidgetFrameProps) {
  const definition = getAnyWidgetDefinition(widget.type);
  const Renderer = definition.Renderer;

  return (
    <Renderer
      id={widget.id}
      props={widget.props}
      style={widget.style}
      mode={mode}
      pageId={pageId}
      handle={handle}
      pageUrl={pageUrl}
      isPreview={isPreview}
    />
  );
}
