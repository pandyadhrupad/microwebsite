import { describe, expect, it } from "vitest";
import { DEMO_PAGE_DOCUMENT } from "@/data/demo-page";
import { getPublicPageByHandle, isValidHandleFormat } from "@/lib/pages";
import { PageDocumentSchema } from "@/widgets/registry";

describe("Public page resolution & owner email privacy", () => {
  it("strips any unexpected email field from PageDocument profile", () => {
    const parsed = PageDocumentSchema.parse({
      ...DEMO_PAGE_DOCUMENT,
      profile: {
        ...DEMO_PAGE_DOCUMENT.profile,
        email: "secret-owner@example.com",
      },
    });

    expect("email" in parsed.profile).toBe(false);
    expect(JSON.stringify(parsed)).not.toContain("secret-owner@example.com");
  });

  it("resolves /demo cleanly without exposing any owner email or userId", async () => {
    const page = await getPublicPageByHandle("demo");
    expect(page).not.toBeNull();
    expect(page?.handle).toBe("demo");

    const serialized = JSON.stringify(page);
    expect(serialized).not.toContain("demo-owner@example.invalid");
    expect(serialized).not.toContain('"email"');
    expect(serialized).not.toContain('"userId"');
  });

  it("rejects malformed or unknown handles safely", async () => {
    expect(isValidHandleFormat("demo")).toBe(true);
    expect(isValidHandleFormat("../secret")).toBe(false);
    expect(await getPublicPageByHandle("../secret")).toBeNull();
    expect(await getPublicPageByHandle("non-existent-handle-999")).toBeNull();
  });
});
