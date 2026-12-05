import { z } from "zod";
import {
  SafeHttpUrlSchema,
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const SocialPlatformSchema = z.enum([
  "github",
  "x",
  "instagram",
  "youtube",
  "linkedin",
  "substack",
  "portfolio",
  "custom",
]);

export type SocialPlatform = z.infer<typeof SocialPlatformSchema>;

export const SocialLinkItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  platform: SocialPlatformSchema.default("custom"),
  label: requiredTextSchema(60, "Label is required"),
  url: SafeHttpUrlSchema,
});

export type SocialLinkItem = z.infer<typeof SocialLinkItemSchema>;

export const SocialHubPropsSchema = z.object({
  title: z.string().max(80).optional(),
  titleFontSize: z.number().finite().min(12).max(48).optional(),
  layout: z.enum(["pills", "grid", "icon-row"]).default("pills"),
  links: z.array(SocialLinkItemSchema).min(1).max(16),
});

export type SocialHubProps = z.infer<typeof SocialHubPropsSchema>;

export const SocialHubEnvelopeSchema = createWidgetEnvelopeSchema(
  "social-hub",
  SocialHubPropsSchema,
);

export const DEFAULT_SOCIAL_HUB_PROPS: SocialHubProps = {
  title: "Elsewhere",
  layout: "pills",
  links: [
    {
      id: "link-github",
      platform: "github",
      label: "GitHub",
      url: "https://github.com",
    },
    {
      id: "link-portfolio",
      platform: "portfolio",
      label: "Portfolio",
      url: "https://example.com",
    },
  ],
};
