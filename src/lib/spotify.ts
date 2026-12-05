import {
  getCachedMedia,
  sanitizeSpotifyImageUrl,
  setCachedMedia,
} from "@/lib/media-cache";
import {
  parseSpotifyUrl,
  type SpotifyItemType,
} from "@/widgets/spotify-embed/schema";

const SPOTIFY_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface SpotifyOEmbedSnapshot {
  spotifyUrl: string;
  embedUrl: string;
  itemType: SpotifyItemType;
  spotifyId: string;
  title: string;
  authorName?: string;
  thumbnailUrl?: string;
  isFallback: boolean;
  resolvedAt: string;
}

function formatFallbackTitle(itemType: SpotifyItemType): string {
  const labels: Record<SpotifyItemType, string> = {
    track: "Spotify Track",
    album: "Spotify Album",
    playlist: "Spotify Playlist",
    episode: "Spotify Episode",
    show: "Spotify Podcast",
  };
  return labels[itemType];
}

export async function resolveSpotifyMetadata(
  rawUrl: string,
): Promise<
  | { ok: true; data: SpotifyOEmbedSnapshot; cached: boolean }
  | { ok: false; error: string }
> {
  const parsed = parseSpotifyUrl(rawUrl);
  if (!parsed) {
    return {
      ok: false,
      error:
        "Enter a valid open.spotify.com track, album, playlist, episode, or show URL.",
    };
  }

  const cacheKey = `${parsed.itemType}:${parsed.spotifyId}`;
  const cached = await getCachedMedia<SpotifyOEmbedSnapshot>(
    "SPOTIFY",
    cacheKey,
  );
  if (cached && !cached.stale) {
    return { ok: true, data: cached.data, cached: true };
  }

  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      parsed.spotifyUrl,
    )}`;
    const response = await fetch(oembedUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Spotify oEmbed returned ${response.status}`);
    }

    const payload = (await response.json()) as {
      title?: unknown;
      author_name?: unknown;
      thumbnail_url?: unknown;
    };

    const title =
      typeof payload.title === "string" && payload.title.trim()
        ? payload.title.trim().slice(0, 120)
        : formatFallbackTitle(parsed.itemType);

    const authorName =
      typeof payload.author_name === "string" && payload.author_name.trim()
        ? payload.author_name.trim().slice(0, 120)
        : undefined;

    const thumbnailUrl =
      typeof payload.thumbnail_url === "string"
        ? sanitizeSpotifyImageUrl(payload.thumbnail_url)
        : undefined;

    const snapshot: SpotifyOEmbedSnapshot = {
      spotifyUrl: parsed.spotifyUrl,
      embedUrl: parsed.embedUrl,
      itemType: parsed.itemType,
      spotifyId: parsed.spotifyId,
      title,
      authorName,
      thumbnailUrl,
      isFallback: false,
      resolvedAt: new Date().toISOString(),
    };

    await setCachedMedia("SPOTIFY", cacheKey, snapshot, SPOTIFY_CACHE_TTL_MS);
    return { ok: true, data: snapshot, cached: false };
  } catch {
    if (cached) {
      return { ok: true, data: cached.data, cached: true };
    }

    const fallback: SpotifyOEmbedSnapshot = {
      spotifyUrl: parsed.spotifyUrl,
      embedUrl: parsed.embedUrl,
      itemType: parsed.itemType,
      spotifyId: parsed.spotifyId,
      title: formatFallbackTitle(parsed.itemType),
      authorName: "Spotify",
      isFallback: true,
      resolvedAt: new Date().toISOString(),
    };

    return { ok: true, data: fallback, cached: false };
  }
}
