import { z } from "zod";
import {
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const DirectEmailPresetSchema = z.enum([
  "send-note",
  "hire-me",
  "ask-anonymously",
  "custom",
]);

export type DirectEmailPreset = z.infer<typeof DirectEmailPresetSchema>;

export const DIRECT_EMAIL_PRESET_CONFIGS: Record<
  Exclude<DirectEmailPreset, "custom">,
  {
    label: string;
    buttonLabel: string;
    modalTitle: string;
    description: string;
    placeholder: string;
    submitLabel: string;
    allowReplyTo: boolean;
    requireName: boolean;
  }
> = {
  "send-note": {
    label: "Send me a note",
    buttonLabel: "Send me a note",
    modalTitle: "Send me a note",
    description:
      "Drop a quick hello, link, or thoughtful note. Delivered straight to my inbox.",
    placeholder: "Hey! Loved your latest project...",
    submitLabel: "Send note",
    allowReplyTo: true,
    requireName: false,
  },
  "hire-me": {
    label: "Hire me",
    buttonLabel: "Hire me",
    modalTitle: "Project & collaboration inquiry",
    description:
      "Share your timeline, scope, or team details and I will get back to you.",
    placeholder: "Tell me about what you are building...",
    submitLabel: "Send inquiry",
    allowReplyTo: true,
    requireName: true,
  },
  "ask-anonymously": {
    label: "Ask anonymously",
    buttonLabel: "Ask anonymously",
    modalTitle: "Ask me anything",
    description:
      "Send an anonymous question or prompt. Name and reply email are completely optional.",
    placeholder: "What's on your mind?",
    submitLabel: "Send question",
    allowReplyTo: false,
    requireName: false,
  },
};

export const DirectEmailPropsSchema = z.object({
  preset: DirectEmailPresetSchema.default("send-note"),
  buttonLabel: requiredTextSchema(60, "Button label is required").default(
    "Send me a note",
  ),
  modalTitle: requiredTextSchema(80, "Modal title is required").default(
    "Send me a note",
  ),
  description: z
    .string()
    .max(220)
    .default(
      "Drop a quick hello, link, or thoughtful note. Delivered straight to my inbox.",
    ),
  placeholder: z
    .string()
    .max(160)
    .default("Hey! Loved your latest project..."),
  submitLabel: requiredTextSchema(40, "Submit label is required").default(
    "Send note",
  ),
  allowReplyTo: z.boolean().default(true),
  requireName: z.boolean().default(false),
});

export type DirectEmailProps = z.infer<typeof DirectEmailPropsSchema>;

export const DirectEmailEnvelopeSchema = createWidgetEnvelopeSchema(
  "direct-email",
  DirectEmailPropsSchema,
);

export const DEFAULT_DIRECT_EMAIL_PROPS: DirectEmailProps = {
  preset: "send-note",
  buttonLabel: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].buttonLabel,
  modalTitle: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].modalTitle,
  description: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].description,
  placeholder: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].placeholder,
  submitLabel: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].submitLabel,
  allowReplyTo: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].allowReplyTo,
  requireName: DIRECT_EMAIL_PRESET_CONFIGS["send-note"].requireName,
};

export const ContactSubmissionPayloadSchema = z.object({
  pageId: z.string().trim().min(1, "Missing pageId").max(64),
  senderName: z.string().trim().max(80).optional().default(""),
  replyToEmail: z
    .union([
      z.literal(""),
      z.string().trim().email("Please enter a valid reply-to email").max(160),
    ])
    .optional(),
  subject: z.string().trim().max(120).optional(),
  message: z
    .string()
    .trim()
    .min(1, "Please write a message before sending.")
    .max(2000, "Message must be 2000 characters or fewer."),
  honeypot: z.string().max(200).optional().default(""),
});

export type ContactSubmissionPayload = z.infer<
  typeof ContactSubmissionPayloadSchema
>;
