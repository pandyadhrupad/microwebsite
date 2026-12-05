import { z } from "zod";
import type { CSSProperties, ComponentType } from "react";

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .max(2048)
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL must use http: or https:");

export const ThemePresetIdSchema = z.enum([
  "paper-cream",
  "midnight-crt",
  "brutalist-ink",
  "pastel-stickerbook",
]);

export type ThemePresetId = z.infer<typeof ThemePresetIdSchema>;

export const LayoutModeSchema = z.enum(["canvas", "bento"]);
export type LayoutMode = z.infer<typeof LayoutModeSchema>;

export const CanvasGeometrySchema = z.object({
  x: z.number().finite().min(-200).max(2000),
  y: z.number().finite().min(-200).max(4000),
  width: z.number().finite().min(80).max(1200),
  height: z.number().finite().min(60).max(1200),
  zIndex: z.number().int().min(0).max(999),
  rotation: z.number().finite().min(-180).max(180),
});

export type CanvasGeometry = z.infer<typeof CanvasGeometrySchema>;

export const BentoGeometrySchema = z.object({
  colSpan: z.number().int().min(1).max(4),
  rowSpan: z.number().int().min(1).max(4),
  order: z.number().int().min(0).max(500),
  hidden: z.boolean().optional(),
});

export type BentoGeometry = z.infer<typeof BentoGeometrySchema>;

export const WidgetStyleSchema = z.object({
  backgroundColor: z.string().trim().max(64).optional(),
  textColor: z.string().trim().max(64).optional(),
  borderColor: z.string().trim().max(64).optional(),
  borderRadius: z.number().finite().min(0).max(64).optional(),
  borderStyle: z.enum(["none", "solid", "dashed", "dotted"]).optional(),
  shadow: z.enum(["none", "soft", "hard"]).optional(),
  fontFamily: z.string().trim().max(64).optional(),
  opacity: z.number().finite().min(0.1).max(1).optional(),
});

export type WidgetStyle = z.infer<typeof WidgetStyleSchema>;

export const ThemeSettingsSchema = z.object({
  preset: ThemePresetIdSchema.default("paper-cream"),
  backgroundColor: z.string().trim().max(64).optional(),
  textColor: z.string().trim().max(64).optional(),
  accentColor: z.string().trim().max(64).optional(),
  customCss: z.string().max(12288).optional(),
});

export type ThemeSettings = z.infer<typeof ThemeSettingsSchema>;

export function requiredTextSchema(max: number, message = "Value is required") {
  return z
    .string()
    .min(1, message)
    .max(max)
    .refine((value) => value.trim().length > 0, message);
}

export const PublicProfileSchema = z.object({
  displayName: requiredTextSchema(80, "Display name is required"),
  tagline: z.string().max(160).optional(),
  bio: z.string().max(400).optional(),
  avatarUrl: SafeHttpUrlSchema.optional(),
  publicWebsite: SafeHttpUrlSchema.optional(),
  badgeText: z.string().max(40).optional(),
});

export type PublicProfile = z.infer<typeof PublicProfileSchema>;

export const CanvasConfigSchema = z.object({
  width: z.number().int().min(640).max(1440).default(960),
  minHeight: z.number().int().min(480).max(3200).default(720),
});

export type CanvasConfig = z.infer<typeof CanvasConfigSchema>;

export function createWidgetEnvelopeSchema<
  TType extends string,
  TPropsSchema extends z.ZodTypeAny,
>(type: TType, propsSchema: TPropsSchema) {
  return z.object({
    id: z.string().trim().min(1).max(64),
    type: z.literal(type),
    canvas: CanvasGeometrySchema,
    bento: BentoGeometrySchema,
    style: WidgetStyleSchema.default({}),
    props: propsSchema,
  });
}

export interface WidgetRendererProps<TProps> {
  id: string;
  props: TProps;
  style: WidgetStyle;
  mode: LayoutMode;
  pageId?: string;
  handle?: string;
  pageUrl?: string;
  isPreview?: boolean;
}

export interface WidgetInspectorProps<TProps> {
  id: string;
  props: TProps;
  onChangeProps: (nextProps: TProps) => void;
}

export interface WidgetRegistryEntry<
  TType extends string = string,
  TPropsSchema extends z.ZodTypeAny = z.ZodTypeAny,
> {
  type: TType;
  label: string;
  description: string;
  category: "content" | "links" | "media" | "interactive";
  icon: string;
  propsSchema: TPropsSchema;
  envelopeSchema: ReturnType<typeof createWidgetEnvelopeSchema<TType, TPropsSchema>>;
  defaultCanvas: CanvasGeometry;
  defaultBento: BentoGeometry;
  defaultStyle: WidgetStyle;
  defaultProps: z.infer<TPropsSchema>;
  Renderer: ComponentType<WidgetRendererProps<z.infer<TPropsSchema>>>;
  Inspector: ComponentType<WidgetInspectorProps<z.infer<TPropsSchema>>>;
}

export function buildWidgetInlineStyle(style: WidgetStyle): CSSProperties {
  const result: CSSProperties = {
    borderStyle: style.borderStyle ?? "solid",
  };

  if (style.backgroundColor) {
    result.backgroundColor = style.backgroundColor;
  }
  if (style.textColor) {
    result.color = style.textColor;
  }
  if (style.borderColor) {
    result.borderColor = style.borderColor;
  }
  if (style.borderStyle) {
    result.borderWidth = style.borderStyle !== "none" ? "2px" : "0px";
  }
  if (style.borderRadius !== undefined) {
    result.borderRadius = `${style.borderRadius}px`;
  }
  if (style.shadow === "soft") {
    result.boxShadow = "0 10px 25px -8px rgba(15, 23, 42, 0.16)";
  } else if (style.shadow === "hard") {
    result.boxShadow = "4px 4px 0px 0px rgba(17, 24, 39, 0.9)";
  } else if (style.shadow === "none") {
    result.boxShadow = "none";
  }
  if (style.fontFamily) {
    result.fontFamily = style.fontFamily;
  }
  if (style.opacity !== undefined) {
    result.opacity = style.opacity;
  }

  return result;
}
