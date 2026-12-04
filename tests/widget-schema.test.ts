import { describe, expect, it } from "vitest";
import { DEMO_PAGE_DOCUMENT } from "@/data/demo-page";
import {
  PageDocumentSchema,
  WidgetSchema,
  createWidgetInstance,
  listWidgetDefinitions,
} from "@/widgets/registry";

describe("PageDocumentSchema & Widget Registry", () => {
  it("registers initial Milestone 1 widgets", () => {
    const types = listWidgetDefinitions().map((entry) => entry.type);
    expect(types).toContain("text-sticker");
    expect(types).toContain("social-hub");
  });

  it("validates sample Canvas and Bento PageDocuments", () => {
    const canvasDoc = PageDocumentSchema.parse({
      ...DEMO_PAGE_DOCUMENT,
      mode: "canvas",
    });
    expect(canvasDoc.mode).toBe("canvas");
    expect(canvasDoc.widgets.length).toBeGreaterThan(0);

    const bentoDoc = PageDocumentSchema.parse({
      ...DEMO_PAGE_DOCUMENT,
      mode: "bento",
    });
    expect(bentoDoc.mode).toBe("bento");
  });

  it("creates valid widget instances via registry helper", () => {
    const sticker = createWidgetInstance("text-sticker", {
      props: { body: "Custom sticker body" },
    });
    const hub = createWidgetInstance("social-hub");

    expect(WidgetSchema.parse(sticker).type).toBe("text-sticker");
    expect(WidgetSchema.parse(hub).type).toBe("social-hub");
  });

  it("rejects malformed widget envelopes and mismatched props", () => {
    const invalidType = PageDocumentSchema.safeParse({
      ...DEMO_PAGE_DOCUMENT,
      widgets: [
        {
          ...DEMO_PAGE_DOCUMENT.widgets[0],
          type: "unknown-widget",
        },
      ],
    });
    expect(invalidType.success).toBe(false);

    const mismatchedProps = WidgetSchema.safeParse({
      id: "bad-1",
      type: "text-sticker",
      canvas: { x: 0, y: 0, width: 200, height: 120, zIndex: 1, rotation: 0 },
      bento: { colSpan: 2, rowSpan: 1, order: 0 },
      style: {},
      props: {
        layout: "pills",
        links: [{ id: "1", platform: "github", label: "GH", url: "https://github.com" }],
      },
    });
    expect(mismatchedProps.success).toBe(false);
  });

  it("rejects out-of-bounds geometry and non-http(s) URLs", () => {
    const invalidRotation = WidgetSchema.safeParse({
      ...DEMO_PAGE_DOCUMENT.widgets[0],
      canvas: {
        ...DEMO_PAGE_DOCUMENT.widgets[0]!.canvas,
        rotation: 245,
      },
    });
    expect(invalidRotation.success).toBe(false);

    const invalidColSpan = WidgetSchema.safeParse({
      ...DEMO_PAGE_DOCUMENT.widgets[0],
      bento: {
        ...DEMO_PAGE_DOCUMENT.widgets[0]!.bento,
        colSpan: 6,
      },
    });
    expect(invalidColSpan.success).toBe(false);

    const javascriptUrl = WidgetSchema.safeParse({
      id: "bad-url",
      type: "social-hub",
      canvas: { x: 0, y: 0, width: 260, height: 150, zIndex: 1, rotation: 0 },
      bento: { colSpan: 2, rowSpan: 1, order: 0 },
      style: {},
      props: {
        layout: "pills",
        links: [
          {
            id: "xss",
            platform: "custom",
            label: "Bad Link",
            url: "javascript:alert(1)",
          },
        ],
      },
    });
    expect(javascriptUrl.success).toBe(false);
  });
});
