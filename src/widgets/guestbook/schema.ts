import { z } from "zod";
import {
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const DOODLE_WIDTH = 320;
export const DOODLE_HEIGHT = 160;
export const MAX_DOODLE_STROKES = 24;
export const MAX_POINTS_PER_STROKE = 120;

export const DOODLE_COLORS = [
  "#1F1B18",
  "#D95D39",
  "#2563EB",
  "#16A34A",
  "#7C3AED",
  "#E11D48",
] as const;

export const GUESTBOOK_STAMPS = [
  "✨",
  "☕",
  "🌸",
  "🎵",
  "📚",
  "⚡",
  "💌",
  "🪴",
] as const;

export const DoodlePointSchema = z.object({
  x: z.number().finite().min(0).max(DOODLE_WIDTH),
  y: z.number().finite().min(0).max(DOODLE_HEIGHT),
});

export const DoodleStrokeSchema = z.object({
  color: z.enum(DOODLE_COLORS),
  size: z.number().finite().min(2).max(10).default(4),
  points: z
    .array(DoodlePointSchema)
    .min(2, "Each stroke needs at least 2 points")
    .max(
      MAX_POINTS_PER_STROKE,
      `Each stroke may contain at most ${MAX_POINTS_PER_STROKE} points`,
    ),
});

export const DoodleDataSchema = z.object({
  width: z.literal(DOODLE_WIDTH),
  height: z.literal(DOODLE_HEIGHT),
  strokes: z
    .array(DoodleStrokeSchema)
    .min(1)
    .max(
      MAX_DOODLE_STROKES,
      `Doodles may contain at most ${MAX_DOODLE_STROKES} strokes`,
    ),
});

export type DoodlePoint = z.infer<typeof DoodlePointSchema>;
export type DoodleStroke = z.infer<typeof DoodleStrokeSchema>;
export type DoodleData = z.infer<typeof DoodleDataSchema>;

export const MediaRecommendationSchema = z.object({
  mediaType: z.enum(["song", "movie", "anime"]),
  title: z.string().trim().min(1).max(100),
  creatorOrYear: z.string().trim().max(60).optional(),
});

export type MediaRecommendation = z.infer<typeof MediaRecommendationSchema>;

export const GuestbookPropsSchema = z.object({
  title: requiredTextSchema(60, "Title is required").default(
    "Guestbook & Doodle Box",
  ),
  subtitle: z
    .string()
    .max(160)
    .default("Leave a note, stamp, doodle, or media recommendation."),
  allowDoodles: z.boolean().default(true),
  allowMediaRec: z.boolean().default(true),
  maxVisibleEntries: z.number().int().min(1).max(20).default(6),
});

export type GuestbookProps = z.infer<typeof GuestbookPropsSchema>;

export const GuestbookEnvelopeSchema = createWidgetEnvelopeSchema(
  "guestbook",
  GuestbookPropsSchema,
);

export const DEFAULT_GUESTBOOK_PROPS: GuestbookProps = {
  title: "Guestbook & Doodle Box",
  subtitle: "Leave a note, stamp, doodle, or media recommendation.",
  allowDoodles: true,
  allowMediaRec: true,
  maxVisibleEntries: 6,
};

export const GuestbookSubmissionPayloadSchema = z.object({
  pageId: z.string().trim().min(1, "Missing pageId").max(64),
  senderName: z.string().trim().max(60).optional().default(""),
  message: z
    .string()
    .trim()
    .min(1, "Please write a short guestbook note.")
    .max(360, "Guestbook note must be 360 characters or fewer."),
  stamp: z.enum(GUESTBOOK_STAMPS).default("✨"),
  doodleStrokes: DoodleDataSchema.nullable().optional(),
  mediaRec: MediaRecommendationSchema.nullable().optional(),
  honeypot: z.string().max(200).optional().default(""),
});

export type GuestbookSubmissionPayload = z.infer<
  typeof GuestbookSubmissionPayloadSchema
>;
