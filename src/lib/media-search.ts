import { getServerEnv } from "@/lib/env";
import {
  getCachedMedia,
  sanitizeAniListImageUrl,
  sanitizeTmdbImageUrl,
  setCachedMedia,
} from "@/lib/media-cache";
import type { CultureMediaType } from "@/widgets/culture-shelf/schema";

const MEDIA_SEARCH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface NormalizedMediaSearchItem {
  mediaType: CultureMediaType;
  externalId: string;
  title: string;
  year?: number;
  posterUrl?: string;
  rating?: number;
  episodes?: number;
  format?: string;
  isMock: boolean;
}

export interface MediaSearchResponse {
  items: NormalizedMediaSearchItem[];
  provider: "anilist" | "tmdb" | "mock";
  isMock: boolean;
  cached: boolean;
}

const MOCK_MEDIA_CATALOG: Record<CultureMediaType, NormalizedMediaSearchItem[]> = {
  anime: [
    {
      mediaType: "anime",
      externalId: "mock-anime-154587",
      title: "Frieren: Beyond Journey's End",
      year: 2023,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx189513-1R9Sryve0K53.png",
      rating: 9.1,
      episodes: 28,
      format: "TV",
      isMock: true,
    },
    {
      mediaType: "anime",
      externalId: "mock-anime-20",
      title: "Cowboy Bebop",
      year: 1998,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1-GCsPm7waJ4kS.png",
      rating: 8.9,
      episodes: 26,
      format: "TV",
      isMock: true,
    },
    {
      mediaType: "anime",
      externalId: "mock-anime-199",
      title: "Spirited Away",
      year: 2001,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx199-sWefXJvXkDOb.jpg",
      rating: 8.7,
      episodes: 1,
      format: "MOVIE",
      isMock: true,
    },
    {
      mediaType: "anime",
      externalId: "mock-anime-140960",
      title: "SPY x FAMILY",
      year: 2022,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx140960-Kb6R5nYQfjmP.jpg",
      rating: 8.5,
      episodes: 25,
      format: "TV",
      isMock: true,
    },
    {
      mediaType: "anime",
      externalId: "mock-anime-21519",
      title: "Your Name.",
      year: 2016,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/97962-3rBcawJt63sG.jpg",
      rating: 8.6,
      episodes: 1,
      format: "MOVIE",
      isMock: true,
    },
    {
      mediaType: "anime",
      externalId: "mock-anime-1535",
      title: "Death Note",
      year: 2006,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx1535-kUgkcrfOrkUM.jpg",
      rating: 8.5,
      episodes: 37,
      format: "TV",
      isMock: true,
    },
  ],
  movie: [
    {
      mediaType: "movie",
      externalId: "mock-movie-666277",
      title: "Past Lives",
      year: 2023,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BYjQyMTNhNjUtN2VmYy00NWRhLTkwOTctMGVmNTBmNDIxYjZhXkEyXkFqcGc@._V1_.jpg",
      rating: 7.9,
      isMock: true,
    },
    {
      mediaType: "movie",
      externalId: "mock-movie-545611",
      title: "Everything Everywhere All at Once",
      year: 2022,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BOWNmMzAzZmQtNDQ1NC00Nzk5LTkyMmUtNGI2N2NkOWM4MzEyXkEyXkFqcGc@._V1_.jpg",
      rating: 7.8,
      isMock: true,
    },
    {
      mediaType: "movie",
      externalId: "mock-movie-78",
      title: "Blade Runner",
      year: 1982,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BOWQ4YTBmNTQtMDYxMC00NGFjLTkwOGQtNzdhNmY1Nzc1MzUxXkEyXkFqcGc@._V1_.jpg",
      rating: 7.9,
      isMock: true,
    },
    {
      mediaType: "movie",
      externalId: "mock-movie-120467",
      title: "The Grand Budapest Hotel",
      year: 2014,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BMzM5NjUxOTEyMl5BMl5BanBnXkFtZTgwNjEyMDM0MDE@._V1_.jpg",
      rating: 8.1,
      isMock: true,
    },
    {
      mediaType: "movie",
      externalId: "mock-movie-496243",
      title: "Parasite",
      year: 2019,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BYjk1Y2U4MjQtY2ZiNS00OWQyLWI3MmYtZWUwNmRjYWRiNWNhXkEyXkFqcGc@._V1_.jpg",
      rating: 8.5,
      isMock: true,
    },
    {
      mediaType: "movie",
      externalId: "mock-movie-152601",
      title: "Her",
      year: 2013,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BMjA1Nzk0OTM2OF5BMl5BanBnXkFtZTgwNjU2NjEwMDE@._V1_.jpg",
      rating: 7.9,
      isMock: true,
    },
  ],
  tv: [
    {
      mediaType: "tv",
      externalId: "mock-tv-95396",
      title: "Severance",
      year: 2022,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/548/1371406.jpg",
      rating: 8.4,
      isMock: true,
    },
    {
      mediaType: "tv",
      externalId: "mock-tv-136315",
      title: "The Bear",
      year: 2022,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/629/1574642.jpg",
      rating: 8.3,
      isMock: true,
    },
    {
      mediaType: "tv",
      externalId: "mock-tv-83867",
      title: "Andor",
      year: 2022,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/564/1411766.jpg",
      rating: 8.3,
      isMock: true,
    },
    {
      mediaType: "tv",
      externalId: "mock-tv-97080",
      title: "Devs",
      year: 2020,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/244/611263.jpg",
      rating: 7.6,
      isMock: true,
    },
    {
      mediaType: "tv",
      externalId: "mock-tv-106379",
      title: "Fallout",
      year: 2024,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/599/1499142.jpg",
      rating: 8.2,
      isMock: true,
    },
    {
      mediaType: "tv",
      externalId: "mock-tv-66732",
      title: "Stranger Things",
      year: 2016,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/595/1489169.jpg",
      rating: 8.6,
      isMock: true,
    },
  ],
};

export function getMockMediaSearch(
  mediaType: CultureMediaType,
  query: string,
): MediaSearchResponse {
  const normalized = query.trim().toLowerCase();
  const catalog = MOCK_MEDIA_CATALOG[mediaType];
  const matches = normalized
    ? catalog.filter((item) => item.title.toLowerCase().includes(normalized))
    : catalog;

  return {
    items: matches.length > 0 ? matches : catalog.slice(0, 4),
    provider: "mock",
    isMock: true,
    cached: false,
  };
}

const ANILIST_SEARCH_QUERY = `
query ($search: String) {
  Page(page: 1, perPage: 8) {
    media(search: $search, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
      id
      title {
        english
        romaji
        native
      }
      format
      episodes
      seasonYear
      averageScore
      coverImage {
        large
        medium
      }
    }
  }
}
`;

export async function searchAniListAnime(
  rawQuery: string,
): Promise<MediaSearchResponse> {
  const query = rawQuery.trim();
  if (!query) {
    return getMockMediaSearch("anime", "");
  }

  const cacheKey = `search:anime:${query.toLowerCase()}`;
  const cached = await getCachedMedia<NormalizedMediaSearchItem[]>(
    "ANILIST",
    cacheKey,
  );
  if (cached && !cached.stale) {
    return {
      items: cached.data,
      provider: "anilist",
      isMock: false,
      cached: true,
    };
  }

  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: ANILIST_SEARCH_QUERY,
        variables: { search: query },
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`AniList returned ${response.status}`);
    }

    const json = (await response.json()) as {
      data?: {
        Page?: {
          media?: Array<{
            id?: number;
            title?: {
              english?: string | null;
              romaji?: string | null;
              native?: string | null;
            };
            format?: string | null;
            episodes?: number | null;
            seasonYear?: number | null;
            averageScore?: number | null;
            coverImage?: {
              large?: string | null;
              medium?: string | null;
            };
          }>;
        };
      };
    };

    const rawMedia = json.data?.Page?.media ?? [];
    const normalized: NormalizedMediaSearchItem[] = rawMedia
      .map((entry): NormalizedMediaSearchItem | null => {
        const title =
          entry.title?.english?.trim() ||
          entry.title?.romaji?.trim() ||
          entry.title?.native?.trim();
        if (!title || typeof entry.id !== "number") {
          return null;
        }
        const posterUrl = sanitizeAniListImageUrl(
          entry.coverImage?.large ?? entry.coverImage?.medium,
        );
        const year =
          typeof entry.seasonYear === "number" &&
          entry.seasonYear >= 1900 &&
          entry.seasonYear <= 2100
            ? entry.seasonYear
            : undefined;
        const rating =
          typeof entry.averageScore === "number"
            ? Math.round((entry.averageScore / 10) * 10) / 10
            : undefined;
        const episodes =
          typeof entry.episodes === "number" && entry.episodes >= 1
            ? entry.episodes
            : undefined;

        return {
          mediaType: "anime",
          externalId: String(entry.id),
          title: title.slice(0, 140),
          year,
          posterUrl,
          rating,
          episodes,
          format: entry.format ?? undefined,
          isMock: false,
        };
      })
      .filter((item): item is NormalizedMediaSearchItem => item !== null);

    await setCachedMedia(
      "ANILIST",
      cacheKey,
      normalized,
      MEDIA_SEARCH_CACHE_TTL_MS,
    );

    return {
      items: normalized,
      provider: "anilist",
      isMock: false,
      cached: false,
    };
  } catch {
    if (cached) {
      return {
        items: cached.data,
        provider: "anilist",
        isMock: false,
        cached: true,
      };
    }
    return getMockMediaSearch("anime", query);
  }
}

export async function searchTmdbMedia(
  mediaType: "movie" | "tv",
  rawQuery: string,
): Promise<MediaSearchResponse> {
  const query = rawQuery.trim();
  const { TMDB_API_KEY } = getServerEnv();

  if (!TMDB_API_KEY) {
    return getMockMediaSearch(mediaType, query);
  }

  if (!query) {
    return getMockMediaSearch(mediaType, "");
  }

  const cacheKey = `search:${mediaType}:${query.toLowerCase()}`;
  const cached = await getCachedMedia<NormalizedMediaSearchItem[]>(
    "TMDB",
    cacheKey,
  );
  if (cached && !cached.stale) {
    return {
      items: cached.data,
      provider: "tmdb",
      isMock: false,
      cached: true,
    };
  }

  try {
    const isBearerToken =
      TMDB_API_KEY.length > 48 || TMDB_API_KEY.includes(".");
    const endpoint = new URL(
      `https://api.themoviedb.org/3/search/${mediaType}`,
    );
    endpoint.searchParams.set("query", query);
    endpoint.searchParams.set("include_adult", "false");
    endpoint.searchParams.set("language", "en-US");
    endpoint.searchParams.set("page", "1");

    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (isBearerToken) {
      headers.Authorization = `Bearer ${TMDB_API_KEY}`;
    } else {
      endpoint.searchParams.set("api_key", TMDB_API_KEY);
    }

    const response = await fetch(endpoint.toString(), {
      headers,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`TMDB returned ${response.status}`);
    }

    const json = (await response.json()) as {
      results?: Array<{
        id?: number;
        title?: string;
        name?: string;
        release_date?: string;
        first_air_date?: string;
        poster_path?: string | null;
        vote_average?: number;
      }>;
    };

    const normalized: NormalizedMediaSearchItem[] = (json.results ?? [])
      .slice(0, 8)
      .map((entry): NormalizedMediaSearchItem | null => {
        const title = (
          mediaType === "movie" ? entry.title : entry.name
        )?.trim();
        if (!title || typeof entry.id !== "number") {
          return null;
        }
        const dateStr =
          mediaType === "movie" ? entry.release_date : entry.first_air_date;
        const parsedYear = dateStr ? Number(dateStr.slice(0, 4)) : NaN;
        const year =
          Number.isInteger(parsedYear) &&
          parsedYear >= 1900 &&
          parsedYear <= 2100
            ? parsedYear
            : undefined;
        const posterUrl = entry.poster_path
          ? sanitizeTmdbImageUrl(
              `https://image.tmdb.org/t/p/w342${entry.poster_path}`,
            )
          : undefined;
        const rating =
          typeof entry.vote_average === "number" && entry.vote_average > 0
            ? Math.round(entry.vote_average * 10) / 10
            : undefined;

        return {
          mediaType,
          externalId: String(entry.id),
          title: title.slice(0, 140),
          year,
          posterUrl,
          rating,
          isMock: false,
        };
      })
      .filter((item): item is NormalizedMediaSearchItem => item !== null);

    await setCachedMedia(
      "TMDB",
      cacheKey,
      normalized,
      MEDIA_SEARCH_CACHE_TTL_MS,
    );

    return {
      items: normalized,
      provider: "tmdb",
      isMock: false,
      cached: false,
    };
  } catch {
    if (cached) {
      return {
        items: cached.data,
        provider: "tmdb",
        isMock: false,
        cached: true,
      };
    }
    return getMockMediaSearch(mediaType, query);
  }
}

export async function searchMediaCatalog(
  mediaType: CultureMediaType,
  query: string,
): Promise<MediaSearchResponse> {
  if (mediaType === "anime") {
    return searchAniListAnime(query);
  }
  return searchTmdbMedia(mediaType, query);
}
