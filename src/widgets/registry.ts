import type { ComponentType } from "react";
import { z } from "zod";
import { generateId } from "@/lib/id";
import {
  CanvasConfigSchema,
  LayoutModeSchema,
  PublicProfileSchema,
  ThemeSettingsSchema,
  type BentoGeometry,
  type CanvasGeometry,
  type WidgetInspectorProps,
  type WidgetRegistryEntry,
  type WidgetRendererProps,
  type WidgetStyle,
} from "./schema";
import {
  DEFAULT_SOCIAL_HUB_PROPS,
  SocialHubEnvelopeSchema,
  SocialHubPropsSchema,
} from "./social-hub/schema";
import { SocialHubInspector } from "./social-hub/SocialHubInspector";
import { SocialHubRenderer } from "./social-hub/SocialHubRenderer";
import {
  DEFAULT_TEXT_STICKER_PROPS,
  TextStickerEnvelopeSchema,
  TextStickerPropsSchema,
} from "./text-sticker/schema";
import { TextStickerInspector } from "./text-sticker/TextStickerInspector";
import { TextStickerRenderer } from "./text-sticker/TextStickerRenderer";

export const WIDGET_REGISTRY = {
  "text-sticker": {
    type: "text-sticker",
    label: "Text & Sticker",
    description: "Bio blocks, headings, handwritten notes, badges, and stickers.",
    category: "content",
    icon: "StickyNote",
    propsSchema: TextStickerPropsSchema,
    envelopeSchema: TextStickerEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 280,
      height: 180,
      zIndex: 1,
      rotation: -2,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 1,
      order: 0,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_TEXT_STICKER_PROPS,
    Renderer: TextStickerRenderer,
    Inspector: TextStickerInspector,
  } satisfies WidgetRegistryEntry<"text-sticker", typeof TextStickerPropsSchema>,
  "social-hub": {
    type: "social-hub",
    label: "Social & Link Hub",
    description: "Curated external links rendered as pills, tiles, or an icon row.",
    category: "links",
    icon: "Link2",
    propsSchema: SocialHubPropsSchema,
    envelopeSchema: SocialHubEnvelopeSchema,
    defaultCanvas: {
      x: 360,
      y: 72,
      width: 340,
      height: 170,
      zIndex: 2,
      rotation: 1,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 1,
      order: 1,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_SOCIAL_HUB_PROPS,
    Renderer: SocialHubRenderer,
    Inspector: SocialHubInspector,
  } satisfies WidgetRegistryEntry<"social-hub", typeof SocialHubPropsSchema>,
} as const;

export type WidgetType = keyof typeof WIDGET_REGISTRY;

export const WidgetSchema = z.discriminatedUnion("type", [
  WIDGET_REGISTRY["text-sticker"].envelopeSchema,
  WIDGET_REGISTRY["social-hub"].envelopeSchema,
]);

export type WidgetInstance = z.infer<typeof WidgetSchema>;

export const PageDocumentSchema = z.object({
  version: z.literal(1),
  mode: LayoutModeSchema,
  theme: ThemeSettingsSchema,
  profile: PublicProfileSchema,
  canvasConfig: CanvasConfigSchema.default({ width: 960, minHeight: 720 }),
  widgets: z.array(WidgetSchema).max(60),
});

export type PageDocument = z.infer<typeof PageDocumentSchema>;

export function getWidgetDefinition<TType extends WidgetType>(
  type: TType,
): (typeof WIDGET_REGISTRY)[TType] {
  return WIDGET_REGISTRY[type];
}

export function getAnyWidgetDefinition(type: WidgetType): {
  type: WidgetType;
  label: string;
  description: string;
  category: "content" | "links" | "media" | "interactive";
  icon: string;
  Renderer: ComponentType<WidgetRendererProps<unknown>>;
  Inspector: ComponentType<WidgetInspectorProps<unknown>>;
} {
  return WIDGET_REGISTRY[type] as unknown as {
    type: WidgetType;
    label: string;
    description: string;
    category: "content" | "links" | "media" | "interactive";
    icon: string;
    Renderer: ComponentType<WidgetRendererProps<unknown>>;
    Inspector: ComponentType<WidgetInspectorProps<unknown>>;
  };
}

export function listWidgetDefinitions() {
  return Object.values(WIDGET_REGISTRY);
}

export function createWidgetInstance<TType extends WidgetType>(
  type: TType,
  overrides?: {
    id?: string;
    canvas?: Partial<CanvasGeometry>;
    bento?: Partial<BentoGeometry>;
    style?: Partial<WidgetStyle>;
    props?: Partial<(typeof WIDGET_REGISTRY)[TType]["defaultProps"]>;
  },
): WidgetInstance {
  const entry = WIDGET_REGISTRY[type];
  const candidate = {
    id: overrides?.id ?? generateId(type),
    type,
    canvas: {
      ...entry.defaultCanvas,
      ...overrides?.canvas,
    },
    bento: {
      ...entry.defaultBento,
      ...overrides?.bento,
    },
    style: {
      ...entry.defaultStyle,
      ...overrides?.style,
    },
    props: {
      ...entry.defaultProps,
      ...overrides?.props,
    },
  };

  return WidgetSchema.parse(candidate);
}

export function validatePageDocument(input: unknown): PageDocument {
  return PageDocumentSchema.parse(input);
}
