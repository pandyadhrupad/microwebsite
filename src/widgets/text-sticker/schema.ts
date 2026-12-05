import { z } from "zod";
import { createWidgetEnvelopeSchema } from "@/widgets/schema";

export const TextStickerPropsSchema = z.object({
  variant: z.enum(["note", "heading", "badge", "sticker"]).default("note"),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(1).max(1000),
  emoji: z.string().trim().max(16).optional(),
  align: z.enum(["left", "center", "right"]).default("left"),
  fontPreset: z.enum(["sans", "serif", "mono", "handwritten"]).default("sans"),
  titleFontSize: z.number().finite().min(12).max(48).optional(),
  bodyFontSize: z.number().finite().min(12).max(48).optional(),
});

export type TextStickerProps = z.infer<typeof TextStickerPropsSchema>;

export const TextStickerEnvelopeSchema = createWidgetEnvelopeSchema(
  "text-sticker",
  TextStickerPropsSchema,
);

export const DEFAULT_TEXT_STICKER_PROPS: TextStickerProps = {
  variant: "note",
  title: "Pinned Note",
  body: "Hello from my tiny corner of the internet.",
  emoji: "✨",
  align: "left",
  fontPreset: "sans",
};
