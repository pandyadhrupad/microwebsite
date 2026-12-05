import { DEMO_PAGE_DOCUMENT } from "@/data/demo-page";
import { PageDocumentSchema, type PageDocument } from "@/widgets/registry";
import type { LayoutMode, ThemePresetId } from "@/widgets/schema";

export type StarterTemplateId =
  | "scrapbook-collage"
  | "indie-creator-zine"
  | "crisp-visiting-card"
  | "minimal-link-hub";

export interface StarterTemplate {
  id: StarterTemplateId;
  name: string;
  description: string;
  mode: LayoutMode;
  preset: ThemePresetId;
  accentSwatch: string;
  document: PageDocument;
}

const scrapbookCollageDoc: PageDocument = PageDocumentSchema.parse({
  ...DEMO_PAGE_DOCUMENT,
  mode: "canvas",
});

const indieCreatorZineDoc: PageDocument = PageDocumentSchema.parse({
  version: 1,
  mode: "canvas",
  theme: {
    preset: "brutalist-ink",
  },
  profile: {
    displayName: "Kai Takahashi",
    tagline: "Creative technologist, synth builder & open-source zine editor",
    bio: "Shipping weird audio toys, shader experiments, and monthly print issues.",
    publicWebsite: "https://example.com",
    badgeText: "ISSUE #09 LIVE",
  },
  canvasConfig: {
    width: 960,
    minHeight: 700,
  },
  widgets: [
    {
      id: "zine-masthead",
      type: "text-sticker",
      canvas: {
        x: 42,
        y: 36,
        width: 470,
        height: 176,
        zIndex: 2,
        rotation: -1,
      },
      bento: {
        colSpan: 3,
        rowSpan: 1,
        order: 0,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFFFF",
        textColor: "#111111",
        borderColor: "#111111",
        borderStyle: "solid",
        borderRadius: 12,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        variant: "heading",
        emoji: "⚡",
        title: "SYNTH & PIXEL ZINE",
        body: "Bi-weekly dispatches on WebAudio hacks, physical knobs, and DIY web typography.",
        align: "left",
        fontPreset: "mono",
      },
    },
    {
      id: "zine-drop-badge",
      type: "text-sticker",
      canvas: {
        x: 560,
        y: 44,
        width: 240,
        height: 108,
        zIndex: 4,
        rotation: 5,
      },
      bento: {
        colSpan: 1,
        rowSpan: 1,
        order: 1,
        hidden: false,
      },
      style: {
        backgroundColor: "#FF3B30",
        textColor: "#FFFFFF",
        borderColor: "#111111",
        borderStyle: "solid",
        borderRadius: 12,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        variant: "badge",
        emoji: "📼",
        title: "Drop 09",
        body: "Tape Loops & CSS Grids",
        align: "center",
        fontPreset: "mono",
      },
    },
    {
      id: "zine-links-grid",
      type: "social-hub",
      canvas: {
        x: 488,
        y: 204,
        width: 420,
        height: 230,
        zIndex: 3,
        rotation: -1.5,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 2,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFFFF",
        textColor: "#111111",
        borderColor: "#111111",
        borderStyle: "solid",
        borderRadius: 12,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        title: "Transmission Channels",
        layout: "grid",
        links: [
          {
            id: "zine-gh",
            platform: "github",
            label: "Open Source Repos",
            url: "https://github.com",
          },
          {
            id: "zine-yt",
            platform: "youtube",
            label: "Synth Demos",
            url: "https://youtube.com",
          },
          {
            id: "zine-sub",
            platform: "substack",
            label: "Read the Zine",
            url: "https://substack.com",
          },
          {
            id: "zine-web",
            platform: "portfolio",
            label: "Studio Archive",
            url: "https://example.com",
          },
        ],
      },
    },
    {
      id: "zine-colophon",
      type: "text-sticker",
      canvas: {
        x: 68,
        y: 256,
        width: 375,
        height: 215,
        zIndex: 1,
        rotation: 2,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 3,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFF3B0",
        textColor: "#111111",
        borderColor: "#111111",
        borderStyle: "dashed",
        borderRadius: 12,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        variant: "note",
        emoji: "✂️",
        title: "Colophon & Studio Notes",
        body: "Cut, paste, rotate, and layer freely. Switch to Bento mode anytime to inspect the clean visiting card layout.",
        align: "left",
        fontPreset: "sans",
      },
    },
  ],
});

const crispVisitingCardDoc: PageDocument = PageDocumentSchema.parse({
  version: 1,
  mode: "bento",
  theme: {
    preset: "paper-cream",
  },
  profile: {
    displayName: "Elena Vance",
    tagline: "Independent Design Engineer & Systems Architect",
    bio: "Helping early-stage teams turn complex workflows into tactile, fast web software.",
    publicWebsite: "https://example.com",
    badgeText: "Consulting Open",
  },
  canvasConfig: {
    width: 960,
    minHeight: 680,
  },
  widgets: [
    {
      id: "card-practice-note",
      type: "text-sticker",
      canvas: {
        x: 48,
        y: 48,
        width: 420,
        height: 190,
        zIndex: 1,
        rotation: -1,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 0,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFDF8",
        borderColor: "#E4DAC7",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "note",
        emoji: "🏛️",
        title: "Practice Focus",
        body: "Design systems, interactive editors, and resilient full-stack TypeScript products built for speed and craft.",
        align: "left",
        fontPreset: "serif",
      },
    },
    {
      id: "card-links-hub",
      type: "social-hub",
      canvas: {
        x: 500,
        y: 48,
        width: 410,
        height: 190,
        zIndex: 2,
        rotation: 1,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 1,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFDF8",
        borderColor: "#E4DAC7",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        title: "Direct Links",
        layout: "grid",
        links: [
          {
            id: "card-gh",
            platform: "github",
            label: "GitHub",
            url: "https://github.com",
          },
          {
            id: "card-li",
            platform: "linkedin",
            label: "LinkedIn",
            url: "https://linkedin.com",
          },
          {
            id: "card-sub",
            platform: "substack",
            label: "Essays",
            url: "https://substack.com",
          },
          {
            id: "card-web",
            platform: "portfolio",
            label: "Case Studies",
            url: "https://example.com",
          },
        ],
      },
    },
    {
      id: "card-availability-badge",
      type: "text-sticker",
      canvas: {
        x: 48,
        y: 268,
        width: 240,
        height: 140,
        zIndex: 3,
        rotation: -2,
      },
      bento: {
        colSpan: 1,
        rowSpan: 1,
        order: 2,
        hidden: false,
      },
      style: {
        backgroundColor: "#D95D39",
        textColor: "#FFFDF8",
        borderColor: "#D95D39",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "badge",
        emoji: "📅",
        title: "Booking",
        body: "2 Advisory Slots",
        align: "center",
        fontPreset: "sans",
      },
    },
    {
      id: "card-selected-work",
      type: "text-sticker",
      canvas: {
        x: 320,
        y: 268,
        width: 590,
        height: 165,
        zIndex: 2,
        rotation: 0.5,
      },
      bento: {
        colSpan: 3,
        rowSpan: 1,
        order: 3,
        hidden: false,
      },
      style: {
        backgroundColor: "#F2E9D8",
        textColor: "#1F1B18",
        borderColor: "#E4DAC7",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "heading",
        emoji: "✦",
        title: "Previously at Studio North & Forma",
        body: "Led frontend architecture for multiplayer canvas tooling and shipped zero-latency design tokens across 40+ product surfaces.",
        align: "left",
        fontPreset: "sans",
      },
    },
  ],
});

const minimalLinkHubDoc: PageDocument = PageDocumentSchema.parse({
  version: 1,
  mode: "bento",
  theme: {
    preset: "midnight-crt",
  },
  profile: {
    displayName: "dev.soren",
    tagline: "Systems engineer • shaders • mechanical keyboards",
    bio: "Night-owl builder writing Rust compilers, tiny web utilities, and ambient playlists.",
    publicWebsite: "https://example.com",
    badgeText: "ONLINE",
  },
  canvasConfig: {
    width: 960,
    minHeight: 680,
  },
  widgets: [
    {
      id: "hub-primary-links",
      type: "social-hub",
      canvas: {
        x: 48,
        y: 48,
        width: 540,
        height: 170,
        zIndex: 2,
        rotation: 0,
      },
      bento: {
        colSpan: 4,
        rowSpan: 1,
        order: 0,
        hidden: false,
      },
      style: {
        backgroundColor: "#161B22",
        textColor: "#E6EDF3",
        borderColor: "#30363D",
        borderStyle: "solid",
        borderRadius: 18,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        title: "Pinned Destinations",
        layout: "pills",
        links: [
          {
            id: "hub-gh",
            platform: "github",
            label: "GitHub",
            url: "https://github.com",
          },
          {
            id: "hub-x",
            platform: "x",
            label: "Changelog",
            url: "https://x.com",
          },
          {
            id: "hub-yt",
            platform: "youtube",
            label: "Devlogs",
            url: "https://youtube.com",
          },
          {
            id: "hub-web",
            platform: "portfolio",
            label: "Dotfiles & Docs",
            url: "https://example.com",
          },
        ],
      },
    },
    {
      id: "hub-terminal-note",
      type: "text-sticker",
      canvas: {
        x: 48,
        y: 245,
        width: 420,
        height: 170,
        zIndex: 1,
        rotation: -1,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 1,
        hidden: false,
      },
      style: {
        backgroundColor: "#161B22",
        textColor: "#E6EDF3",
        borderColor: "#30363D",
        borderStyle: "solid",
        borderRadius: 18,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "note",
        emoji: "⌘",
        title: "Now Building",
        body: "Local-first micro-tools that boot in <50ms with zero tracking pixels.",
        align: "left",
        fontPreset: "mono",
      },
    },
    {
      id: "hub-icon-strip",
      type: "social-hub",
      canvas: {
        x: 500,
        y: 245,
        width: 360,
        height: 150,
        zIndex: 3,
        rotation: 1,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 2,
        hidden: false,
      },
      style: {
        backgroundColor: "#161B22",
        textColor: "#E6EDF3",
        borderColor: "#3FB950",
        borderStyle: "dashed",
        borderRadius: 18,
        shadow: "none",
        opacity: 1,
      },
      props: {
        title: "Quick Icons",
        layout: "icon-row",
        links: [
          {
            id: "hub-icon-gh",
            platform: "github",
            label: "GitHub",
            url: "https://github.com",
          },
          {
            id: "hub-icon-li",
            platform: "linkedin",
            label: "LinkedIn",
            url: "https://linkedin.com",
          },
          {
            id: "hub-icon-ig",
            platform: "instagram",
            label: "Desk Setup",
            url: "https://instagram.com",
          },
          {
            id: "hub-icon-sub",
            platform: "substack",
            label: "Notes",
            url: "https://substack.com",
          },
        ],
      },
    },
  ],
});

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "scrapbook-collage",
    name: "Scrapbook Collage",
    description:
      "Warm stationery canvas with tilted stickers, manifesto notes, and layered social hubs.",
    mode: "canvas",
    preset: "paper-cream",
    accentSwatch: "#D95D39",
    document: scrapbookCollageDoc,
  },
  {
    id: "indie-creator-zine",
    name: "Indie Creator Zine",
    description:
      "High-contrast brutalist collage with crisp hard shadows, monospace badges, and grid links.",
    mode: "canvas",
    preset: "brutalist-ink",
    accentSwatch: "#FF3B30",
    document: indieCreatorZineDoc,
  },
  {
    id: "crisp-visiting-card",
    name: "Crisp Visiting Card",
    description:
      "Structured 4-column Bento visiting card with editorial bio, booking badge, and link grid.",
    mode: "bento",
    preset: "paper-cream",
    accentSwatch: "#D95D39",
    document: crispVisitingCardDoc,
  },
  {
    id: "minimal-link-hub",
    name: "Minimal Link Hub",
    description:
      "Midnight CRT terminal Bento hub with compact pill links, status note, and icon bar.",
    mode: "bento",
    preset: "midnight-crt",
    accentSwatch: "#3FB950",
    document: minimalLinkHubDoc,
  },
];

export function getStarterTemplate(id: StarterTemplateId): StarterTemplate {
  return (
    STARTER_TEMPLATES.find((template) => template.id === id) ??
    STARTER_TEMPLATES[0]!
  );
}

export function cloneTemplateDocument(id: StarterTemplateId): PageDocument {
  const template = getStarterTemplate(id);
  return PageDocumentSchema.parse(structuredClone(template.document));
}
