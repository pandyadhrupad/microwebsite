import { describe, expect, it, vi } from "vitest";
import {
  STARTER_TEMPLATES,
  cloneTemplateDocument,
} from "@/data/templates";
import {
  MAX_CUSTOM_CSS_BYTES,
  MAX_CUSTOM_CSS_Z_INDEX,
  sanitizeAndScopeCustomCss,
} from "@/lib/css-sanitizer";
import {
  EDITOR_DRAFT_STORAGE_KEY,
  loadDraftFromStorage,
  saveDraftToStorage,
  type StorageLike,
} from "@/lib/editor-storage";
import {
  adjustWidgetZIndex,
  clampCanvasGeometry,
  computeRotatedResize,
  computeRotationDegrees,
  reorderBentoWidgets,
  stepBentoWidgetOrder,
  updateWidgetBentoGeometry,
} from "@/lib/geometry";
import {
  createHistoryState,
  pushHistory,
  redoHistory,
  undoHistory,
} from "@/lib/history";
import { generateId } from "@/lib/id";
import { PageDocumentSchema, createWidgetInstance } from "@/widgets/registry";
import { SocialHubPropsSchema } from "@/widgets/social-hub/schema";
import { TextStickerPropsSchema } from "@/widgets/text-sticker/schema";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe("Milestone 2: Starter Templates", () => {
  it("provides 4 valid starter templates (2 Canvas, 2 Bento)", () => {
    expect(STARTER_TEMPLATES).toHaveLength(4);
    const canvasCount = STARTER_TEMPLATES.filter((t) => t.mode === "canvas").length;
    const bentoCount = STARTER_TEMPLATES.filter((t) => t.mode === "bento").length;
    expect(canvasCount).toBe(2);
    expect(bentoCount).toBe(2);

    for (const template of STARTER_TEMPLATES) {
      const parsed = PageDocumentSchema.parse(template.document);
      expect(parsed.widgets.length).toBeGreaterThan(0);
    }
  });

  it("clones templates independently without mutating source", () => {
    const a = cloneTemplateDocument("crisp-visiting-card");
    const b = cloneTemplateDocument("crisp-visiting-card");
    a.profile.displayName = "Changed Name";
    expect(b.profile.displayName).not.toBe("Changed Name");
  });
});

describe("Milestone 2: LocalStorage Draft Persistence", () => {
  it("seeds default template when storage is empty", () => {
    const storage = createMemoryStorage();
    const loaded = loadDraftFromStorage("scrapbook-collage", storage);
    expect(loaded.source).toBe("template-seed");
    expect(loaded.document.mode).toBe("canvas");
  });

  it("round-trips a saved PageDocument cleanly", () => {
    const storage = createMemoryStorage();
    const doc = cloneTemplateDocument("minimal-link-hub");
    doc.profile.displayName = "Local Draft User";

    const saveResult = saveDraftToStorage(doc, {
      templateId: "minimal-link-hub",
      storage,
    });
    expect(saveResult.saved).toBe(true);

    const loaded = loadDraftFromStorage("scrapbook-collage", storage);
    expect(loaded.source).toBe("local-storage");
    expect(loaded.document.profile.displayName).toBe("Local Draft User");
    expect(loaded.templateId).toBe("minimal-link-hub");
  });

  it("recovers safely when localStorage contains corrupted JSON or invalid schema", () => {
    const storage = createMemoryStorage();
    storage.setItem(EDITOR_DRAFT_STORAGE_KEY, "{not valid json");
    const corrupted = loadDraftFromStorage("scrapbook-collage", storage);
    expect(corrupted.source).toBe("recovered");
    expect(PageDocumentSchema.safeParse(corrupted.document).success).toBe(true);

    storage.setItem(
      EDITOR_DRAFT_STORAGE_KEY,
      JSON.stringify({ version: 1, document: { invalid: true } }),
    );
    const invalidSchema = loadDraftFromStorage("scrapbook-collage", storage);
    expect(invalidSchema.source).toBe("recovered");
    expect(PageDocumentSchema.safeParse(invalidSchema.document).success).toBe(true);
  });
});

describe("Milestone 2: Undo / Redo History Stack", () => {
  it("supports push, undo, redo, duplicate suppression, and max cap", () => {
    let history = createHistoryState({ count: 0 });
    history = pushHistory(history, { count: 0 }); // duplicate ignored
    expect(history.past).toHaveLength(0);

    history = pushHistory(history, { count: 1 });
    history = pushHistory(history, { count: 2 });
    expect(history.present.count).toBe(2);

    history = undoHistory(history);
    expect(history.present.count).toBe(1);
    expect(history.future).toHaveLength(1);

    history = redoHistory(history);
    expect(history.present.count).toBe(2);

    history = undoHistory(history);
    history = pushHistory(history, { count: 99 }); // clears future
    expect(history.future).toHaveLength(0);
    expect(history.present.count).toBe(99);

    for (let i = 0; i < 60; i += 1) {
      history = pushHistory(history, { count: i + 100 }, 50);
    }
    expect(history.past.length).toBeLessThanOrEqual(50);
  });
});

describe("Milestone 2: Canvas Geometry & Bento Ordering", () => {
  it("resizes unrotated and rotated widgets while respecting minimum bounds", () => {
    const base = {
      x: 100,
      y: 100,
      width: 200,
      height: 120,
      zIndex: 1,
      rotation: 0,
    };

    const expandedRight = computeRotatedResize(base, "se", 40, 30);
    expect(expandedRight.x).toBe(100);
    expect(expandedRight.y).toBe(100);
    expect(expandedRight.width).toBe(240);
    expect(expandedRight.height).toBe(150);

    const clampedMin = computeRotatedResize(base, "nw", 500, 500);
    expect(clampedMin.width).toBe(80);
    expect(clampedMin.height).toBe(60);

    const rotated = { ...base, rotation: 90 };
    const resizedRotated = computeRotatedResize(rotated, "e", 0, 50);
    expect(resizedRotated.width).toBe(250);
  });

  it("computes rotation degrees and 15-degree snapping", () => {
    expect(computeRotationDegrees(100, 100, 100, 0)).toBe(0);
    expect(computeRotationDegrees(100, 100, 200, 100)).toBe(90);
    expect(computeRotationDegrees(100, 100, 150, 100, true)).toBe(90);
    const snapped = computeRotationDegrees(100, 100, 130, 30, true);
    expect(snapped % 15).toBe(0);
  });

  it("adjusts zIndex and reorders Bento cards without losing Canvas coordinates", () => {
    const doc = cloneTemplateDocument("scrapbook-collage");
    const first = doc.widgets[0]!;
    const second = doc.widgets[1]!;

    const raised = adjustWidgetZIndex(doc.widgets, first.id, "front");
    const maxZ = Math.max(...doc.widgets.map((w) => w.canvas.zIndex));
    expect(raised.find((w) => w.id === first.id)?.canvas.zIndex).toBe(maxZ + 1);

    const originalFirstCanvas = { ...first.canvas };
    const reordered = reorderBentoWidgets(doc.widgets, first.id, second.id);
    const firstAfter = reordered.find((w) => w.id === first.id)!;
    const secondAfter = reordered.find((w) => w.id === second.id)!;
    expect(firstAfter.bento.order).toBe(1);
    expect(secondAfter.bento.order).toBe(0);
    expect(firstAfter.canvas).toEqual(originalFirstCanvas);

    const stepped = stepBentoWidgetOrder(reordered, first.id, -1);
    expect(stepped.find((w) => w.id === first.id)?.bento.order).toBe(0);

    const spanned = updateWidgetBentoGeometry(stepped, first.id, {
      colSpan: 4,
      rowSpan: 2,
    });
    expect(spanned.find((w) => w.id === first.id)?.bento.colSpan).toBe(4);
    expect(spanned.find((w) => w.id === first.id)?.bento.rowSpan).toBe(2);
  });
});

describe("Milestone 2: PostCSS AST Custom CSS Sanitizer", () => {
  it("strips malicious constructs and scopes selectors under .micro-page-root", () => {
    const maliciousCss = `
      @import url("https://evil.example/payload.css");
      @font-face { font-family: Evil; src: url("https://evil.example/font.woff2"); }
      body { display: none; background-image: url("javascript:alert(1)"); position: fixed; z-index: 99999; color: #111; }
      .card { behavior: url(xss.htc); width: expression(alert(1)); border-radius: 12px; }
    `;

    const result = sanitizeAndScopeCustomCss(maliciousCss, "page_123");
    expect(result.css).not.toContain("@import");
    expect(result.css).not.toContain("@font-face");
    expect(result.css).not.toContain("javascript:");
    expect(result.css).not.toContain("expression(");
    expect(result.css).not.toContain("behavior");
    expect(result.css).not.toContain("position: fixed");
    expect(result.css).toContain(`.micro-page-root[data-page-id="page_123"]`);
    expect(result.css).toContain(`z-index: ${MAX_CUSTOM_CSS_Z_INDEX}`);
    expect(result.css).toContain("border-radius: 12px");
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("strips </style> breakout attempts safely", () => {
    const breakout = `.card { color: green; } </style><script>alert(1)</script>`;
    const result = sanitizeAndScopeCustomCss(breakout, "page_123");
    expect(result.css.toLowerCase()).not.toContain("</style");
    expect(result.css.toLowerCase()).not.toContain("<script");

    const commentBreakout = `/* </style> */ .card { color: blue; }`;
    const commentResult = sanitizeAndScopeCustomCss(commentBreakout, "page_123");
    expect(commentResult.css.toLowerCase()).not.toContain("</style");
    expect(commentResult.css).toContain(
      `.micro-page-root[data-page-id="page_123"] .card`,
    );
  });

  it("blocks data: URLs and enforces 12 KB size limit", () => {
    const dataUrlCss = `.box { background: url("data:image/svg+xml,<svg></svg>"); color: red; }`;
    const dataRes = sanitizeAndScopeCustomCss(dataUrlCss, "demo");
    expect(dataRes.css).not.toContain("data:");
    expect(dataRes.css).toContain("color: red");

    const hugeCss = ".a { color: red; }\n".repeat(1200);
    expect(new TextEncoder().encode(hugeCss).byteLength).toBeGreaterThan(
      MAX_CUSTOM_CSS_BYTES,
    );
    const hugeRes = sanitizeAndScopeCustomCss(hugeCss, "demo");
    expect(hugeRes.truncated).toBe(true);
  });
});

describe("Milestone 2 Bugfixes: Safe IDs, Font Sizes & Artboard Clamping", () => {
  it("generates IDs even when crypto.randomUUID is unavailable (non-HTTPS LAN)", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i += 1) {
          arr[i] = i + 10;
        }
        return arr;
      },
    });
    const lanId = generateId("text-sticker");
    expect(lanId.startsWith("text-sticker-")).toBe(true);
    expect(lanId.length).toBeGreaterThan("text-sticker-".length);

    const created = createWidgetInstance("social-hub");
    expect(created.id.startsWith("social-hub-")).toBe(true);

    vi.stubGlobal("crypto", undefined);
    const fallbackId = generateId("link");
    expect(fallbackId.startsWith("link-")).toBe(true);
    vi.unstubAllGlobals();
  });

  it("validates optional font sizes (12px-48px) while preserving backward compatibility", () => {
    const legacySticker = TextStickerPropsSchema.parse({
      body: "Legacy sticker without font sizes",
    });
    expect(legacySticker.titleFontSize).toBeUndefined();
    expect(legacySticker.bodyFontSize).toBeUndefined();

    const sizedSticker = TextStickerPropsSchema.parse({
      body: "Custom sized",
      titleFontSize: 28,
      bodyFontSize: 18,
    });
    expect(sizedSticker.titleFontSize).toBe(28);
    expect(sizedSticker.bodyFontSize).toBe(18);

    expect(
      TextStickerPropsSchema.safeParse({ body: "Too big", bodyFontSize: 64 })
        .success,
    ).toBe(false);

    const sizedHub = SocialHubPropsSchema.parse({
      title: "Links",
      titleFontSize: 20,
      links: [
        {
          id: "l1",
          platform: "github",
          label: "GitHub",
          url: "https://github.com",
        },
      ],
    });
    expect(sizedHub.titleFontSize).toBe(20);
  });

  it("clamps drag/resize within artboard bounds and keeps all templates inside canvas", () => {
    const clampedLeft = clampCanvasGeometry(
      { x: -120, y: -40, width: 200, height: 120, zIndex: 1, rotation: 0 },
      960,
    );
    expect(clampedLeft.x).toBe(0);
    expect(clampedLeft.y).toBe(0);

    const clampedRight = clampCanvasGeometry(
      { x: 900, y: 100, width: 200, height: 120, zIndex: 1, rotation: 0 },
      960,
    );
    expect(clampedRight.x + clampedRight.width).toBeLessThanOrEqual(960);

    const resizedPastLeft = computeRotatedResize(
      { x: 40, y: 40, width: 200, height: 120, zIndex: 1, rotation: 0 },
      "w",
      -200,
      0,
      960,
    );
    expect(resizedPastLeft.x).toBe(0);
    expect(resizedPastLeft.width).toBe(240);

    for (const template of STARTER_TEMPLATES) {
      const width = template.document.canvasConfig.width;
      for (const widget of template.document.widgets) {
        expect(widget.canvas.x).toBeGreaterThanOrEqual(0);
        expect(widget.canvas.y).toBeGreaterThanOrEqual(0);
        expect(widget.canvas.x + widget.canvas.width).toBeLessThanOrEqual(width);
      }
    }
  });
});

