import { z } from "zod";
import {
  SafeHttpUrlSchema,
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const FlipCardFontFamilySchema = z.enum(["sans", "serif", "mono", "hand"]);
export type FlipCardFontFamily = z.infer<typeof FlipCardFontFamilySchema>;

export const FlipCardPropsSchema = z.object({
  name: requiredTextSchema(80, "Name is required"),
  role: z.string().max(100).default(""),
  vibePill: z.string().max(48).default(""),
  avatarUrl: SafeHttpUrlSchema.optional(),
  bio: z.string().max(280).default(""),
  websiteUrl: SafeHttpUrlSchema.optional(),
  fontFamily: FlipCardFontFamilySchema.default("sans"),
  fontSize: z.number().finite().min(12).max(24).optional(),
  defaultSide: z.enum(["front", "back"]).default("front"),
  showQrCode: z.boolean().default(true),
  showVcardButton: z.boolean().default(true),
});

export type FlipCardProps = z.infer<typeof FlipCardPropsSchema>;

export const FlipCardEnvelopeSchema = createWidgetEnvelopeSchema(
  "flip-card",
  FlipCardPropsSchema,
);

export const DEFAULT_FLIP_CARD_PROPS: FlipCardProps = {
  name: "Mina Park",
  role: "Product Designer & Zine Maker",
  vibePill: "☕ Slow web & shaders",
  bio: "Collecting quiet interfaces, risograph prints, and small creative tools on the open web.",
  fontFamily: "sans",
  defaultSide: "front",
  showQrCode: true,
  showVcardButton: true,
};
