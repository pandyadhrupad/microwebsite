import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_PAGE_DOCUMENT } from "@/data/demo-page";
import { resetDevStoreForTests } from "@/lib/dev-store";
import { getPublicPageByHandle, publishPageForUser } from "@/lib/pages";
import { DirectEmailPropsSchema } from "@/widgets/direct-email/schema";
import { FlipVisitingCardInspector } from "@/widgets/flip-card/FlipVisitingCardInspector";
import {
  DEFAULT_FLIP_CARD_PROPS,
  FlipCardPropsSchema,
} from "@/widgets/flip-card/schema";
import { GuestbookPropsSchema } from "@/widgets/guestbook/schema";
import {
  PageDocumentSchema,
  createWidgetInstance,
  trimPageDocumentTextFields,
} from "@/widgets/registry";
import { PublicProfileSchema } from "@/widgets/schema";
import {
  DEFAULT_SPOTIFY_EMBED_PROPS,
  SpotifyEmbedPropsSchema,
} from "@/widgets/spotify-embed/schema";

describe("Editor bugfixes: Spaces in text fields & vibePill panel placement", () => {
  beforeEach(() => {
    resetDevStoreForTests();
    delete process.env.DATABASE_URL;
  });

  it("preserves trailing and internal spaces while typing in all affected editor fields", () => {
    const profile = PublicProfileSchema.parse({
      displayName: "Mina ",
      tagline: "Slow web ",
      bio: "Front bio ",
      badgeText: "Open now ",
    });
    expect(profile.displayName).toBe("Mina ");
    expect(profile.tagline).toBe("Slow web ");
    expect(profile.bio).toBe("Front bio ");
    expect(profile.badgeText).toBe("Open now ");

    const flip = FlipCardPropsSchema.parse({
      ...DEFAULT_FLIP_CARD_PROPS,
      name: "Mina ",
      role: "Product Designer ",
      vibePill: "☕ Coffee ",
      bio: "Back bio ",
    });
    expect(flip.name).toBe("Mina ");
    expect(flip.role).toBe("Product Designer ");
    expect(flip.vibePill).toBe("☕ Coffee ");
    expect(flip.bio).toBe("Back bio ");

    const spotify = SpotifyEmbedPropsSchema.parse({
      ...DEFAULT_SPOTIFY_EMBED_PROPS,
      title: "Midnight City ",
      authorName: "M83 ",
    });
    expect(spotify.title).toBe("Midnight City ");
    expect(spotify.authorName).toBe("M83 ");

    const directEmail = DirectEmailPropsSchema.parse({
      buttonLabel: "Send note ",
      modalTitle: "Project inquiry ",
      description: "Tell me more ",
      placeholder: "Write here ",
      submitLabel: "Send it ",
    });
    expect(directEmail.buttonLabel).toBe("Send note ");
    expect(directEmail.modalTitle).toBe("Project inquiry ");
    expect(directEmail.description).toBe("Tell me more ");
    expect(directEmail.placeholder).toBe("Write here ");
    expect(directEmail.submitLabel).toBe("Send it ");

    const guestbook = GuestbookPropsSchema.parse({
      title: "Guestbook Box ",
      subtitle: "Leave a note ",
    });
    expect(guestbook.title).toBe("Guestbook Box ");
    expect(guestbook.subtitle).toBe("Leave a note ");

    // Whitespace-only required fields remain invalid
    expect(
      PublicProfileSchema.safeParse({ displayName: "   " }).success,
    ).toBe(false);
    expect(
      FlipCardPropsSchema.safeParse({ ...DEFAULT_FLIP_CARD_PROPS, name: "   " })
        .success,
    ).toBe(false);
    expect(
      GuestbookPropsSchema.safeParse({ title: "   " }).success,
    ).toBe(false);
  });

  it("preserves spaces inside PageDocumentSchema during live editing and trims on publish", async () => {
    const doc = structuredClone(DEMO_PAGE_DOCUMENT);
    doc.profile.tagline = "Hello world ";
    doc.profile.bio = "Front bio text ";

    const spotifyWidget = createWidgetInstance("spotify-embed", {
      props: { title: "Late Night Vibes " },
    });
    const flipWidget = createWidgetInstance("flip-card", {
      props: {
        role: "Design Engineer ",
        vibePill: "🎧 Lo-fi ",
        bio: "Back card bio ",
      },
    });
    const emailWidget = createWidgetInstance("direct-email", {
      props: {
        modalTitle: "Say hello ",
        description: "Drop a line ",
      },
    });
    const guestbookWidget = createWidgetInstance("guestbook", {
      props: {
        title: "Studio Guestbook ",
      },
    });

    doc.widgets = [spotifyWidget, flipWidget, emailWidget, guestbookWidget];

    const liveParsed = PageDocumentSchema.parse(doc);
    expect(liveParsed.profile.tagline).toBe("Hello world ");
    expect(liveParsed.profile.bio).toBe("Front bio text ");

    const trimmed = trimPageDocumentTextFields(liveParsed);
    expect(trimmed.profile.tagline).toBe("Hello world");
    expect(trimmed.profile.bio).toBe("Front bio text");

    const pub = await publishPageForUser({
      userId: "user-space-test",
      handle: "space-test-card",
      document: liveParsed,
    });
    expect(pub.ok).toBe(true);

    const resolved = await getPublicPageByHandle("space-test-card");
    expect(resolved).not.toBeNull();
    expect(resolved?.document.profile.tagline).toBe("Hello world");
    expect(resolved?.document.profile.bio).toBe("Front bio text");
    const publishedFlip = resolved?.document.widgets.find(
      (w) => w.type === "flip-card",
    );
    expect(publishedFlip?.type).toBe("flip-card");
    if (publishedFlip?.type === "flip-card") {
      expect(publishedFlip.props.role).toBe("Design Engineer");
      expect(publishedFlip.props.vibePill).toBe("🎧 Lo-fi");
      expect(publishedFlip.props.bio).toBe("Back card bio");
    }
  });

  it("renders vibePill only in the Front Bio settings panel and not in the Back Bio settings panel", () => {
    const html = renderToStaticMarkup(
      createElement(FlipVisitingCardInspector, {
        id: "flip-1",
        props: DEFAULT_FLIP_CARD_PROPS,
        onChangeProps: () => {},
      }),
    );

    const frontStart = html.indexOf('data-panel="front-bio"');
    const backStart = html.indexOf('data-panel="back-bio"');
    expect(frontStart).toBeGreaterThan(-1);
    expect(backStart).toBeGreaterThan(frontStart);

    const frontSection = html.slice(frontStart, backStart);
    const backSection = html.slice(backStart);

    expect(frontSection).toContain("Vibe Pill");
    expect(frontSection).toContain("☕ Slow web &amp; shaders");
    expect(backSection).not.toContain("Vibe Pill");
    expect(backSection).not.toContain("☕ Slow web &amp; shaders");
    expect(backSection).toContain("Back Bio");
  });
});
