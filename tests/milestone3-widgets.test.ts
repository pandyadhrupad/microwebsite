import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveSpotifyMetadata } from "@/lib/spotify";
import { DEMO_PAGE_DOCUMENT } from "@/data/demo-page";
import { clearMediaMemoryCache } from "@/lib/media-cache";
import { searchAniListAnime, searchTmdbMedia } from "@/lib/media-search";
import { buildQrSvgData } from "@/lib/qr";
import { buildVisitingCardVCard, sanitizeVCardFilename } from "@/lib/vcard";
import {
  CULTURE_STATUS_LABELS,
  CultureShelfPropsSchema,
} from "@/widgets/culture-shelf/schema";
import { FlipCardPropsSchema } from "@/widgets/flip-card/schema";
import {
  PageDocumentSchema,
  WidgetSchema,
  createWidgetInstance,
  listWidgetDefinitions,
} from "@/widgets/registry";
import { buildWidgetInlineStyle } from "@/widgets/schema";
import {
  SpotifyEmbedPropsSchema,
  parseSpotifyUrl,
} from "@/widgets/spotify-embed/schema";

describe("Milestone 3: Registry & Schemas", () => {
  it("registers spotify-embed, culture-shelf, and flip-card in WIDGET_REGISTRY", () => {
    const types = listWidgetDefinitions().map((entry) => entry.type);
    expect(types).toContain("spotify-embed");
    expect(types).toContain("culture-shelf");
    expect(types).toContain("flip-card");
  });

  it("creates valid Milestone 3 widget instances using generateId()", () => {
    vi.stubGlobal("crypto", undefined);
    const spotify = createWidgetInstance("spotify-embed");
    const shelf = createWidgetInstance("culture-shelf");
    const flip = createWidgetInstance("flip-card");
    vi.unstubAllGlobals();

    expect(spotify.id.startsWith("spotify-embed-")).toBe(true);
    expect(shelf.id.startsWith("culture-shelf-")).toBe(true);
    expect(flip.id.startsWith("flip-card-")).toBe(true);

    expect(WidgetSchema.parse(spotify).type).toBe("spotify-embed");
    expect(WidgetSchema.parse(shelf).type).toBe("culture-shelf");
    expect(WidgetSchema.parse(flip).type).toBe("flip-card");
  });

  it("keeps all /demo widgets valid, non-overlapping, and within canonical canvas bounds", () => {
    const parsed = PageDocumentSchema.parse(DEMO_PAGE_DOCUMENT);
    const width = parsed.canvasConfig.width;

    for (let i = 0; i < parsed.widgets.length; i += 1) {
      const a = parsed.widgets[i]!;
      expect(a.canvas.x).toBeGreaterThanOrEqual(0);
      expect(a.canvas.y).toBeGreaterThanOrEqual(0);
      expect(a.canvas.x + a.canvas.width).toBeLessThanOrEqual(width);

      for (let j = i + 1; j < parsed.widgets.length; j += 1) {
        const b = parsed.widgets[j]!;
        const overlapsX =
          a.canvas.x < b.canvas.x + b.canvas.width &&
          a.canvas.x + a.canvas.width > b.canvas.x;
        const overlapsY =
          a.canvas.y < b.canvas.y + b.canvas.height &&
          a.canvas.y + a.canvas.height > b.canvas.y;
        expect(overlapsX && overlapsY).toBe(false);
      }
    }

    const demoShelf = parsed.widgets.find((w) => w.id === "demo-culture-shelf");
    expect(demoShelf?.type).toBe("culture-shelf");
    if (demoShelf?.type === "culture-shelf") {
      for (const item of demoShelf.props.items) {
        expect(item.posterUrl).toMatch(/^https:\/\//);
      }
    }
  });

  it("omits undefined style properties in buildWidgetInlineStyle so opaque theme surfaces are preserved", () => {
    const inline = buildWidgetInlineStyle({ borderStyle: "solid" });
    expect("backgroundColor" in inline).toBe(false);
    expect("color" in inline).toBe(false);
    expect("borderColor" in inline).toBe(false);
  });
});

describe("Milestone 3: SpotifyEmbedWidget", () => {
  beforeEach(() => {
    clearMediaMemoryCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses track, album, playlist, and intl Spotify URLs cleanly", () => {
    const track = parseSpotifyUrl(
      "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc123",
    );
    expect(track).toEqual({
      itemType: "track",
      spotifyId: "4cOdK2wGLETKBW3PvgPWqT",
      spotifyUrl: "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      embedUrl:
        "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator",
    });

    const intlAlbum = parseSpotifyUrl(
      "https://open.spotify.com/intl-ja/album/1ATL5GLyefJaxhQzSPVrLX",
    );
    expect(intlAlbum?.itemType).toBe("album");
    expect(intlAlbum?.spotifyId).toBe("1ATL5GLyefJaxhQzSPVrLX");

    expect(parseSpotifyUrl("https://evil.example/track/1234567890")).toBeNull();
    expect(parseSpotifyUrl("javascript:alert(1)")).toBeNull();
  });

  it("rejects non-Spotify URLs in SpotifyEmbedPropsSchema", () => {
    const bad = SpotifyEmbedPropsSchema.safeParse({
      spotifyUrl: "https://example.com/track/1234567890",
      embedUrl: "https://open.spotify.com/embed/track/1234567890",
      itemType: "track",
      spotifyId: "1234567890",
      title: "Invalid",
    });
    expect(bad.success).toBe(false);
  });

  it("caches Spotify oEmbed metadata and falls back gracefully when offline", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        title: "Midnight City",
        author_name: "M83",
        thumbnail_url: "https://i.scdn.co/image/ab67616d0000b273example",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await resolveSpotifyMetadata(
      "https://open.spotify.com/track/6GyFP1nfCDB8lbD2bG0Hq9",
    );
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.cached).toBe(false);
      expect(first.data.title).toBe("Midnight City");
      expect(first.data.authorName).toBe("M83");
      expect(first.data.thumbnailUrl).toBe(
        "https://i.scdn.co/image/ab67616d0000b273example",
      );
      expect(first.data.isFallback).toBe(false);
    }

    const second = await resolveSpotifyMetadata(
      "https://open.spotify.com/track/6GyFP1nfCDB8lbD2bG0Hq9",
    );
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.cached).toBe(true);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Uncached URL when network fails -> deterministic fallback
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network offline")),
    );
    const offline = await resolveSpotifyMetadata(
      "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    );
    expect(offline.ok).toBe(true);
    if (offline.ok) {
      expect(offline.data.isFallback).toBe(true);
      expect(offline.data.embedUrl).toContain(
        "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M",
      );
    }
  });
});

describe("Milestone 3: CultureShelfWidget & /api/media/search", () => {
  beforeEach(() => {
    clearMediaMemoryCache();
    delete process.env.TMDB_API_KEY;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("validates status labels and item snapshots", () => {
    expect(CULTURE_STATUS_LABELS["now-watching"]).toBe("Now Watching");
    expect(CULTURE_STATUS_LABELS.completed).toBe("Completed");
    expect(CULTURE_STATUS_LABELS["all-time-fav"]).toBe("All-Time Fav");

    const valid = CultureShelfPropsSchema.parse({
      title: "Favorites",
      layout: "grid",
      items: [
        {
          id: "m1",
          mediaType: "anime",
          title: "Frieren",
          year: 2023,
          status: "all-time-fav",
        },
      ],
    });
    expect(valid.items).toHaveLength(1);
  });

  it("returns deterministic mock results with valid posterUrl for TMDB when TMDB_API_KEY is missing", async () => {
    const movies = await searchTmdbMedia("movie", "Blade");
    expect(movies.isMock).toBe(true);
    expect(movies.provider).toBe("mock");
    const blade = movies.items.find((item) => item.title.includes("Blade Runner"));
    expect(blade).toBeDefined();
    expect(blade?.posterUrl).toMatch(/^https:\/\//);

    const tv = await searchTmdbMedia("tv", "Severance");
    expect(tv.isMock).toBe(true);
    const severance = tv.items.find((item) => item.title === "Severance");
    expect(severance).toBeDefined();
    expect(severance?.posterUrl).toMatch(/^https:\/\//);
  });

  it("queries and caches AniList GraphQL anime results and falls back when unreachable", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          Page: {
            media: [
              {
                id: 154587,
                title: {
                  english: "Frieren: Beyond Journey's End",
                  romaji: "Sousou no Frieren",
                },
                format: "TV",
                episodes: 28,
                seasonYear: 2023,
                averageScore: 91,
                coverImage: {
                  large: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/154587.jpg",
                },
              },
            ],
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const live = await searchAniListAnime("Frieren");
    expect(live.isMock).toBe(false);
    expect(live.cached).toBe(false);
    expect(live.items[0]?.title).toBe("Frieren: Beyond Journey's End");
    expect(live.items[0]?.posterUrl).toContain("https://s4.anilist.co/");

    const cached = await searchAniListAnime("Frieren");
    expect(cached.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("AniList unreachable")),
    );
    const fallback = await searchAniListAnime("Cowboy");
    expect(fallback.isMock).toBe(true);
    expect(fallback.items.some((item) => item.title === "Cowboy Bebop")).toBe(
      true,
    );
  });
});

describe("Milestone 3: FlipVisitingCardWidget, QR & vCard", () => {
  it("validates FlipCardPropsSchema including fontFamily and fontSize with safe defaults", () => {
    const parsed = FlipCardPropsSchema.parse({
      name: "Mina Park",
      role: "Product Designer",
      vibePill: "☕ Coffee & CSS",
      bio: "Building quiet tools.",
      websiteUrl: "https://example.com",
    });
    expect(parsed.defaultSide).toBe("front");
    expect(parsed.fontFamily).toBe("sans");
    expect(parsed.fontSize).toBeUndefined();
    expect(parsed.showQrCode).toBe(true);
    expect(parsed.showVcardButton).toBe(true);

    const styled = FlipCardPropsSchema.parse({
      name: "Mina Park",
      fontFamily: "hand",
      fontSize: 18,
    });
    expect(styled.fontFamily).toBe("hand");
    expect(styled.fontSize).toBe(18);
    expect(
      FlipCardPropsSchema.safeParse({ name: "Mina Park", fontSize: 40 }).success,
    ).toBe(false);
  });

  it("generates a valid SVG QR matrix via qrcode", () => {
    const qr = buildQrSvgData("https://papercard.example/demo", 2);
    expect(qr.moduleCount).toBeGreaterThanOrEqual(21);
    expect(qr.viewBoxSize).toBe(qr.moduleCount + 4);
    expect(qr.pathData.startsWith("M")).toBe(true);
    expect(qr.pathData.length).toBeGreaterThan(100);
  });

  it("builds RFC-compliant .vcf vCard strictly from public fields with zero email exposure", () => {
    const vcf = buildVisitingCardVCard({
      name: "Mina Park",
      role: "Product Designer, Studio",
      bio: "Line one\nLine two; special",
      pageUrl: "https://papercard.example/demo",
      websiteUrl: "https://minapark.example",
    });

    expect(vcf).toContain("BEGIN:VCARD\r\n");
    expect(vcf).toContain("VERSION:3.0\r\n");
    expect(vcf).toContain("FN:Mina Park\r\n");
    expect(vcf).toContain("N:Park;Mina;;;\r\n");
    expect(vcf).toContain("TITLE:Product Designer\\, Studio\r\n");
    expect(vcf).toContain("NOTE:Line one\\nLine two\\; special\r\n");
    expect(vcf).toContain("URL:https://papercard.example/demo\r\n");
    expect(vcf).toContain("URL:https://minapark.example\r\n");
    expect(vcf).toContain("END:VCARD\r\n");
    expect(vcf).not.toMatch(/EMAIL/i);

    expect(sanitizeVCardFilename("Mina Park!")).toBe("mina-park.vcf");
  });
});
