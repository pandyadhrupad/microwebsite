import { z } from "zod";
import {
  SafeHttpUrlSchema,
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const SpotifyItemTypeSchema = z.enum([
  "track",
  "album",
  "playlist",
  "episode",
  "show",
]);

export type SpotifyItemType = z.infer<typeof SpotifyItemTypeSchema>;

export interface ParsedSpotifyUrl {
  itemType: SpotifyItemType;
  spotifyId: string;
  spotifyUrl: string;
  embedUrl: string;
}

const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{10,40}$/;

export function parseSpotifyUrl(rawUrl: string): ParsedSpotifyUrl | null {
  if (!rawUrl || typeof rawUrl !== "string") {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  if (parsed.hostname.toLowerCase() !== "open.spotify.com") {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  const normalizedSegments =
    segments[0] && /^intl-[a-z0-9-]+$/i.test(segments[0])
      ? segments.slice(1)
      : segments;

  if (normalizedSegments.length < 2) {
    return null;
  }

  const [rawType, rawId] = normalizedSegments;
  const typeParsed = SpotifyItemTypeSchema.safeParse(rawType?.toLowerCase());
  if (!typeParsed.success || !rawId || !SPOTIFY_ID_REGEX.test(rawId)) {
    return null;
  }

  const itemType = typeParsed.data;
  const spotifyId = rawId;
  const spotifyUrl = `https://open.spotify.com/${itemType}/${spotifyId}`;
  const embedUrl = `https://open.spotify.com/embed/${itemType}/${spotifyId}?utm_source=generator`;

  return {
    itemType,
    spotifyId,
    spotifyUrl,
    embedUrl,
  };
}

export const SpotifyEmbedPropsSchema = z.object({
  spotifyUrl: SafeHttpUrlSchema.refine(
    (value) => parseSpotifyUrl(value) !== null,
    "Must be an open.spotify.com track, album, playlist, episode, or show URL",
  ),
  embedUrl: SafeHttpUrlSchema.refine((value) => {
    try {
      const parsed = new URL(value);
      return (
        parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === "open.spotify.com" &&
        parsed.pathname.startsWith("/embed/")
      );
    } catch {
      return false;
    }
  }, "Must be a valid Spotify embed URL"),
  itemType: SpotifyItemTypeSchema,
  spotifyId: z.string().trim().regex(SPOTIFY_ID_REGEX),
  title: requiredTextSchema(120, "Title is required"),
  authorName: z.string().max(120).optional(),
  thumbnailUrl: SafeHttpUrlSchema.optional(),
  compact: z.boolean().default(false),
  showHeader: z.boolean().default(true),
  isFallback: z.boolean().optional(),
  resolvedAt: z.string().trim().max(64).optional(),
});

export type SpotifyEmbedProps = z.infer<typeof SpotifyEmbedPropsSchema>;

export const SpotifyEmbedEnvelopeSchema = createWidgetEnvelopeSchema(
  "spotify-embed",
  SpotifyEmbedPropsSchema,
);

export const DEFAULT_SPOTIFY_EMBED_PROPS: SpotifyEmbedProps = {
  spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6",
  embedUrl:
    "https://open.spotify.com/embed/playlist/37i9dQZF1DX4WYpdgoIcn6?utm_source=generator",
  itemType: "playlist",
  spotifyId: "37i9dQZF1DX4WYpdgoIcn6",
  title: "Chill Hits",
  authorName: "Spotify",
  compact: false,
  showHeader: true,
  isFallback: false,
};
