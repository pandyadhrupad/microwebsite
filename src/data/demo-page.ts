import { PageDocumentSchema, type PageDocument } from "@/widgets/registry";

export const DEMO_PAGE_HANDLE = "demo";
export const DEMO_PAGE_ID = "demo-page-v1";
export const DEMO_PAGE_TITLE = "Mina Park — Studio Notebook & Visiting Card";

const rawDemoPageDocument: PageDocument = {
  version: 1,
  mode: "canvas",
  theme: {
    preset: "paper-cream",
  },
  profile: {
    displayName: "Mina Park",
    tagline: "Product designer, zine maker & late-night shader tinkerer",
    bio: "Collecting quiet interfaces, risograph prints, and small creative tools on the open web.",
    publicWebsite: "https://example.com",
    badgeText: "Available for Q2 collabs",
  },
  canvasConfig: {
    width: 960,
    minHeight: 700,
  },
  widgets: [
    {
      id: "demo-intro-heading",
      type: "text-sticker",
      canvas: {
        x: 40,
        y: 36,
        width: 440,
        height: 175,
        zIndex: 2,
        rotation: -1.5,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 0,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFDF8",
        borderColor: "#1F1B18",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        variant: "heading",
        emoji: "📓",
        title: "Hello, I'm Mina",
        body: "This is a dual-mode micro-site: switch between free-form Collage Canvas and structured Bento Visiting Card above.",
        align: "left",
        fontPreset: "serif",
      },
    },
    {
      id: "demo-status-sticker",
      type: "text-sticker",
      canvas: {
        x: 520,
        y: 44,
        width: 240,
        height: 112,
        zIndex: 4,
        rotation: 4,
      },
      bento: {
        colSpan: 1,
        rowSpan: 1,
        order: 1,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFE69A",
        textColor: "#2C2208",
        borderColor: "#2C2208",
        borderStyle: "dashed",
        borderRadius: 18,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "sticker",
        emoji: "☕",
        title: "Currently",
        body: "Brewing pour-overs & sketching micro-interactions.",
        align: "left",
        fontPreset: "handwritten",
      },
    },
    {
      id: "demo-coord-badge",
      type: "text-sticker",
      canvas: {
        x: 740,
        y: 120,
        width: 180,
        height: 92,
        zIndex: 5,
        rotation: -6,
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
        borderColor: "#1F1B18",
        borderStyle: "solid",
        borderRadius: 48,
        shadow: "hard",
        opacity: 1,
      },
      props: {
        variant: "badge",
        emoji: "✦",
        title: "Edition",
        body: "Issue No. 04",
        align: "center",
        fontPreset: "mono",
      },
    },
    {
      id: "demo-social-links",
      type: "social-hub",
      canvas: {
        x: 495,
        y: 235,
        width: 415,
        height: 225,
        zIndex: 3,
        rotation: 1.5,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 3,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFDF8",
        borderColor: "#E4DAC7",
        borderStyle: "solid",
        borderRadius: 22,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        title: "Find Me Around The Web",
        layout: "grid",
        links: [
          {
            id: "demo-link-github",
            platform: "github",
            label: "GitHub",
            url: "https://github.com",
          },
          {
            id: "demo-link-substack",
            platform: "substack",
            label: "Field Notes",
            url: "https://substack.com",
          },
          {
            id: "demo-link-youtube",
            platform: "youtube",
            label: "Process Logs",
            url: "https://youtube.com",
          },
          {
            id: "demo-link-portfolio",
            platform: "portfolio",
            label: "Print Archive",
            url: "https://example.com",
          },
        ],
      },
    },
    {
      id: "demo-studio-note",
      type: "text-sticker",
      canvas: {
        x: 56,
        y: 255,
        width: 390,
        height: 220,
        zIndex: 1,
        rotation: 1,
      },
      bento: {
        colSpan: 2,
        rowSpan: 1,
        order: 4,
        hidden: false,
      },
      style: {
        backgroundColor: "#F2E9D8",
        textColor: "#1F1B18",
        borderColor: "#C8B89E",
        borderStyle: "solid",
        borderRadius: 18,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        variant: "note",
        emoji: "📎",
        title: "Scrapbook Manifesto",
        body: "Personal sites should feel like a desk covered in postcards, cassette tapes, and dog-eared paperbacks—yet still stay fast, structured, and shareable as a crisp visiting card.",
        align: "left",
        fontPreset: "sans",
      },
    },
    {
      id: "demo-compact-links",
      type: "social-hub",
      canvas: {
        x: 240,
        y: 515,
        width: 470,
        height: 130,
        zIndex: 6,
        rotation: -1,
      },
      bento: {
        colSpan: 4,
        rowSpan: 1,
        order: 5,
        hidden: false,
      },
      style: {
        backgroundColor: "#FFFDF8",
        borderColor: "#1F1B18",
        borderStyle: "solid",
        borderRadius: 20,
        shadow: "soft",
        opacity: 1,
      },
      props: {
        title: "Quick Shortcuts",
        layout: "pills",
        links: [
          {
            id: "demo-pill-x",
            platform: "x",
            label: "Updates",
            url: "https://x.com",
          },
          {
            id: "demo-pill-ig",
            platform: "instagram",
            label: "Sketchbook",
            url: "https://instagram.com",
          },
          {
            id: "demo-pill-li",
            platform: "linkedin",
            label: "CV & Roles",
            url: "https://linkedin.com",
          },
        ],
      },
    },
  ],
};

export const DEMO_PAGE_DOCUMENT: PageDocument =
  PageDocumentSchema.parse(rawDemoPageDocument);
