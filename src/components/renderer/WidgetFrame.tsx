import { getAnyWidgetDefinition, type WidgetInstance } from "@/widgets/registry";
import type { LayoutMode } from "@/widgets/schema";

interface WidgetFrameProps {
  widget: WidgetInstance;
  mode: LayoutMode;
  pageUrl?: string;
  isPreview?: boolean;
}

export function WidgetFrame({
  widget,
  mode,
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
      pageUrl={pageUrl}
      isPreview={isPreview}
    />
  );
}
