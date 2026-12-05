import { Prisma, type MediaProvider } from "@prisma/client";
import { db } from "@/lib/db";

const SPOTIFY_IMAGE_HOSTS = new Set([
  "i.scdn.co",
  "mosaic.scdn.co",
  "image-cdn-ak.spotifycdn.com",
  "image-cdn-fa.spotifycdn.com",
  "wrapped-images.spotifycdn.com",
  "seeded-session-images.scdn.co",
  "t.scdn.co",
]);

const TMDB_IMAGE_HOSTS = new Set(["image.tmdb.org"]);

const ANILIST_IMAGE_HOSTS = new Set([
  "s4.anilist.co",
  "s3.anilist.co",
  "s2.anilist.co",
  "s1.anilist.co",
  "img.anilist.co",
]);

const MAX_MEMORY_CACHE_ENTRIES = 250;

interface MemoryCacheEntry {
  payload: unknown;
  expiresAt: number;
}

const globalForMediaCache = globalThis as unknown as {
  mediaMemoryCache?: Map<string, MemoryCacheEntry>;
};

function getMemoryCache(): Map<string, MemoryCacheEntry> {
  if (!globalForMediaCache.mediaMemoryCache) {
    globalForMediaCache.mediaMemoryCache = new Map();
  }
  return globalForMediaCache.mediaMemoryCache;
}

function makeCacheKey(provider: MediaProvider, externalKey: string): string {
  return `${provider}:${externalKey}`;
}

export function validateAllowlistedHttpsUrl(
  rawUrl: string | null | undefined,
  allowedHosts: Set<string>,
  options?: { allowHostSuffixes?: string[] },
): string | undefined {
  if (!rawUrl || typeof rawUrl !== "string") {
    return undefined;
  }

  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") {
      return undefined;
    }

    const host = parsed.hostname.toLowerCase();
    if (allowedHosts.has(host)) {
      return parsed.toString();
    }

    if (
      options?.allowHostSuffixes?.some(
        (suffix) => host === suffix || host.endsWith(`.${suffix}`),
      )
    ) {
      return parsed.toString();
    }

    return undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeSpotifyImageUrl(rawUrl: string | null | undefined): string | undefined {
  return validateAllowlistedHttpsUrl(rawUrl, SPOTIFY_IMAGE_HOSTS, {
    allowHostSuffixes: ["scdn.co", "spotifycdn.com"],
  });
}

export function sanitizeTmdbImageUrl(rawUrl: string | null | undefined): string | undefined {
  return validateAllowlistedHttpsUrl(rawUrl, TMDB_IMAGE_HOSTS);
}

export function sanitizeAniListImageUrl(rawUrl: string | null | undefined): string | undefined {
  return validateAllowlistedHttpsUrl(rawUrl, ANILIST_IMAGE_HOSTS, {
    allowHostSuffixes: ["anilist.co"],
  });
}

export async function getCachedMedia<T>(
  provider: MediaProvider,
  externalKey: string,
): Promise<{ data: T; stale: boolean } | null> {
  const now = Date.now();
  const memoryKey = makeCacheKey(provider, externalKey);

  if (process.env.DATABASE_URL) {
    try {
      const record = await db.mediaCache.findUnique({
        where: {
          provider_externalKey: {
            provider,
            externalKey,
          },
        },
        select: {
          payload: true,
          expiresAt: true,
        },
      });

      if (record) {
        const stale = record.expiresAt.getTime() <= now;
        if (!stale) {
          return { data: record.payload as T, stale: false };
        }
        return { data: record.payload as T, stale: true };
      }
    } catch {
      // Fall back to in-memory cache when DB is unavailable.
    }
  }

  const memory = getMemoryCache();
  const entry = memory.get(memoryKey);
  if (!entry) {
    return null;
  }

  return {
    data: entry.payload as T,
    stale: entry.expiresAt <= now,
  };
}

export async function setCachedMedia<T>(
  provider: MediaProvider,
  externalKey: string,
  payload: T,
  ttlMs: number,
): Promise<void> {
  const now = Date.now();
  const expiresAt = new Date(now + ttlMs);
  const memory = getMemoryCache();
  const memoryKey = makeCacheKey(provider, externalKey);

  if (memory.size >= MAX_MEMORY_CACHE_ENTRIES) {
    const oldestKey = memory.keys().next().value;
    if (oldestKey) {
      memory.delete(oldestKey);
    }
  }
  memory.set(memoryKey, {
    payload,
    expiresAt: expiresAt.getTime(),
  });

  if (process.env.DATABASE_URL) {
    try {
      const jsonPayload = payload as Prisma.InputJsonValue;
      await db.mediaCache.upsert({
        where: {
          provider_externalKey: {
            provider,
            externalKey,
          },
        },
        update: {
          payload: jsonPayload,
          fetchedAt: new Date(now),
          expiresAt,
        },
        create: {
          provider,
          externalKey,
          payload: jsonPayload,
          fetchedAt: new Date(now),
          expiresAt,
        },
      });
    } catch {
      // In-memory cache already updated for local/dev fallback.
    }
  }
}

export function clearMediaMemoryCache(): void {
  getMemoryCache().clear();
}
