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
import {
  DEFAULT_SPOTIFY_EMBED_PROPS,
  SpotifyEmbedEnvelopeSchema,
  SpotifyEmbedPropsSchema,
} from "./spotify-embed/schema";
import { SpotifyEmbedInspector } from "./spotify-embed/SpotifyEmbedInspector";
import { SpotifyEmbedRenderer } from "./spotify-embed/SpotifyEmbedRenderer";
import {
  CultureShelfEnvelopeSchema,
  CultureShelfPropsSchema,
  DEFAULT_CULTURE_SHELF_PROPS,
} from "./culture-shelf/schema";
import { CultureShelfInspector } from "./culture-shelf/CultureShelfInspector";
import { CultureShelfRenderer } from "./culture-shelf/CultureShelfRenderer";
import {
  DEFAULT_FLIP_CARD_PROPS,
  FlipCardEnvelopeSchema,
  FlipCardPropsSchema,
} from "./flip-card/schema";
import { FlipVisitingCardInspector } from "./flip-card/FlipVisitingCardInspector";
import { FlipVisitingCardRenderer } from "./flip-card/FlipVisitingCardRenderer";
import {
  DEFAULT_DIRECT_EMAIL_PROPS,
  DirectEmailEnvelopeSchema,
  DirectEmailPropsSchema,
} from "./direct-email/schema";
import { DirectEmailInspector } from "./direct-email/DirectEmailInspector";
import { DirectEmailRenderer } from "./direct-email/DirectEmailRenderer";
import {
  DEFAULT_GUESTBOOK_PROPS,
  GuestbookEnvelopeSchema,
  GuestbookPropsSchema,
} from "./guestbook/schema";
import { GuestbookInspector } from "./guestbook/GuestbookInspector";
import { GuestbookRenderer } from "./guestbook/GuestbookRenderer";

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
  "spotify-embed": {
    type: "spotify-embed",
    label: "Spotify Embed",
    description: "Embed any Spotify track, album, or playlist with cached metadata.",
    category: "media",
    icon: "Music2",
    propsSchema: SpotifyEmbedPropsSchema,
    envelopeSchema: SpotifyEmbedEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 360,
      height: 245,
      zIndex: 1,
      rotation: 0,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 2,
      order: 2,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_SPOTIFY_EMBED_PROPS,
    Renderer: SpotifyEmbedRenderer,
    Inspector: SpotifyEmbedInspector,
  } satisfies WidgetRegistryEntry<"spotify-embed", typeof SpotifyEmbedPropsSchema>,
  "culture-shelf": {
    type: "culture-shelf",
    label: "Culture Shelf",
    description: "Movies, TV shows, and anime shelf with status badges.",
    category: "media",
    icon: "Clapperboard",
    propsSchema: CultureShelfPropsSchema,
    envelopeSchema: CultureShelfEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 460,
      height: 360,
      zIndex: 1,
      rotation: 0,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 2,
      order: 3,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_CULTURE_SHELF_PROPS,
    Renderer: CultureShelfRenderer,
    Inspector: CultureShelfInspector,
  } satisfies WidgetRegistryEntry<"culture-shelf", typeof CultureShelfPropsSchema>,
  "flip-card": {
    type: "flip-card",
    label: "3D Visiting Card",
    description: "Interactive flip card with bio, page QR code, and .vcf download.",
    category: "interactive",
    icon: "CreditCard",
    propsSchema: FlipCardPropsSchema,
    envelopeSchema: FlipCardEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 350,
      height: 225,
      zIndex: 1,
      rotation: 0,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 2,
      order: 4,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_FLIP_CARD_PROPS,
    Renderer: FlipVisitingCardRenderer,
    Inspector: FlipVisitingCardInspector,
  } satisfies WidgetRegistryEntry<"flip-card", typeof FlipCardPropsSchema>,
  "direct-email": {
    type: "direct-email",
    label: "Direct-to-Email",
    description: "Customizable contact button and modal relayed privately to your inbox.",
    category: "interactive",
    icon: "Mail",
    propsSchema: DirectEmailPropsSchema,
    envelopeSchema: DirectEmailEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 310,
      height: 175,
      zIndex: 1,
      rotation: 0,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 1,
      order: 5,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_DIRECT_EMAIL_PROPS,
    Renderer: DirectEmailRenderer,
    Inspector: DirectEmailInspector,
  } satisfies WidgetRegistryEntry<"direct-email", typeof DirectEmailPropsSchema>,
  "guestbook": {
    type: "guestbook",
    label: "Guestbook & Doodles",
    description: "Moderated visitor notes, stamps, freehand doodles, and media picks.",
    category: "interactive",
    icon: "BookHeart",
    propsSchema: GuestbookPropsSchema,
    envelopeSchema: GuestbookEnvelopeSchema,
    defaultCanvas: {
      x: 48,
      y: 48,
      width: 420,
      height: 340,
      zIndex: 1,
      rotation: 0,
    },
    defaultBento: {
      colSpan: 2,
      rowSpan: 2,
      order: 6,
      hidden: false,
    },
    defaultStyle: {
      borderStyle: "solid",
      borderRadius: 18,
      shadow: "soft",
      opacity: 1,
    },
    defaultProps: DEFAULT_GUESTBOOK_PROPS,
    Renderer: GuestbookRenderer,
    Inspector: GuestbookInspector,
  } satisfies WidgetRegistryEntry<"guestbook", typeof GuestbookPropsSchema>,
} as const;

export type WidgetType = keyof typeof WIDGET_REGISTRY;

export const WidgetSchema = z.discriminatedUnion("type", [
  WIDGET_REGISTRY["text-sticker"].envelopeSchema,
  WIDGET_REGISTRY["social-hub"].envelopeSchema,
  WIDGET_REGISTRY["spotify-embed"].envelopeSchema,
  WIDGET_REGISTRY["culture-shelf"].envelopeSchema,
  WIDGET_REGISTRY["flip-card"].envelopeSchema,
  WIDGET_REGISTRY["direct-email"].envelopeSchema,
  WIDGET_REGISTRY["guestbook"].envelopeSchema,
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

export function trimPageDocumentTextFields(doc: PageDocument): PageDocument {
  const trimOptional = (value: string | undefined): string | undefined => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  };

  return {
    ...doc,
    profile: {
      ...doc.profile,
      displayName: doc.profile.displayName.trim(),
      tagline: trimOptional(doc.profile.tagline),
      bio: trimOptional(doc.profile.bio),
      badgeText: trimOptional(doc.profile.badgeText),
    },
    widgets: doc.widgets.map((widget) => {
      switch (widget.type) {
        case "text-sticker":
          return {
            ...widget,
            props: {
              ...widget.props,
              title: trimOptional(widget.props.title),
              body: widget.props.body.trim(),
              emoji: trimOptional(widget.props.emoji),
            },
          };
        case "social-hub":
          return {
            ...widget,
            props: {
              ...widget.props,
              title: trimOptional(widget.props.title),
              links: widget.props.links.map((link) => ({
                ...link,
                label: link.label.trim(),
              })),
            },
          };
        case "spotify-embed":
          return {
            ...widget,
            props: {
              ...widget.props,
              title: widget.props.title.trim(),
              authorName: trimOptional(widget.props.authorName),
            },
          };
        case "culture-shelf":
          return {
            ...widget,
            props: {
              ...widget.props,
              title: widget.props.title.trim(),
              items: widget.props.items.map((item) => ({
                ...item,
                title: item.title.trim(),
                note: trimOptional(item.note),
              })),
            },
          };
        case "flip-card":
          return {
            ...widget,
            props: {
              ...widget.props,
              name: widget.props.name.trim(),
              role: widget.props.role.trim(),
              vibePill: widget.props.vibePill.trim(),
              bio: widget.props.bio.trim(),
            },
          };
        case "direct-email":
          return {
            ...widget,
            props: {
              ...widget.props,
              buttonLabel: widget.props.buttonLabel.trim(),
              modalTitle: widget.props.modalTitle.trim(),
              description: widget.props.description.trim(),
              placeholder: widget.props.placeholder.trim(),
              submitLabel: widget.props.submitLabel.trim(),
            },
          };
        case "guestbook":
          return {
            ...widget,
            props: {
              ...widget.props,
              title: widget.props.title.trim(),
              subtitle: widget.props.subtitle.trim(),
            },
          };
      }
    }),
  };
}

export function validatePageDocument(input: unknown): PageDocument {
  return PageDocumentSchema.parse(input);
}
