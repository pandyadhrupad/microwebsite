import { z } from "zod";
import {
  SafeHttpUrlSchema,
  createWidgetEnvelopeSchema,
  requiredTextSchema,
} from "@/widgets/schema";

export const CultureMediaTypeSchema = z.enum(["movie", "tv", "anime"]);
export type CultureMediaType = z.infer<typeof CultureMediaTypeSchema>;

export const CultureStatusSchema = z.enum([
  "now-watching",
  "completed",
  "all-time-fav",
]);
export type CultureStatus = z.infer<typeof CultureStatusSchema>;

export const CULTURE_STATUS_LABELS: Record<CultureStatus, string> = {
  "now-watching": "Now Watching",
  completed: "Completed",
  "all-time-fav": "All-Time Fav",
};

export const CULTURE_MEDIA_LABELS: Record<CultureMediaType, string> = {
  movie: "Movie",
  tv: "TV",
  anime: "Anime",
};

export const CultureShelfItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  mediaType: CultureMediaTypeSchema,
  externalId: z.string().trim().max(64).optional(),
  title: requiredTextSchema(140, "Title is required"),
  year: z.number().int().min(1900).max(2100).optional(),
  posterUrl: SafeHttpUrlSchema.optional(),
  status: CultureStatusSchema.default("completed"),
  rating: z.number().finite().min(0).max(10).optional(),
  episodes: z.number().int().min(1).max(5000).optional(),
  note: z.string().max(140).optional(),
});

export type CultureShelfItem = z.infer<typeof CultureShelfItemSchema>;

export const CultureShelfPropsSchema = z.object({
  title: z.string().max(80).default("Culture Shelf"),
  layout: z.enum(["grid", "list"]).default("grid"),
  items: z.array(CultureShelfItemSchema).max(24),
});

export type CultureShelfProps = z.infer<typeof CultureShelfPropsSchema>;

export const CultureShelfEnvelopeSchema = createWidgetEnvelopeSchema(
  "culture-shelf",
  CultureShelfPropsSchema,
);

export const DEFAULT_CULTURE_SHELF_PROPS: CultureShelfProps = {
  title: "Culture Shelf",
  layout: "grid",
  items: [
    {
      id: "shelf-frieren",
      mediaType: "anime",
      externalId: "154587",
      title: "Frieren: Beyond Journey's End",
      year: 2023,
      posterUrl:
        "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx189513-1R9Sryve0K53.png",
      status: "all-time-fav",
      episodes: 28,
      note: "Quiet fantasy & unforgettable OST",
    },
    {
      id: "shelf-severance",
      mediaType: "tv",
      externalId: "95396",
      title: "Severance",
      year: 2022,
      posterUrl:
        "https://static.tvmaze.com/uploads/images/medium_portrait/548/1371406.jpg",
      status: "now-watching",
      note: "Season 2 weekly watch",
    },
    {
      id: "shelf-past-lives",
      mediaType: "movie",
      externalId: "666277",
      title: "Past Lives",
      year: 2023,
      posterUrl:
        "https://m.media-amazon.com/images/M/MV5BYjQyMTNhNjUtN2VmYy00NWRhLTkwOTctMGVmNTBmNDIxYjZhXkEyXkFqcGc@._V1_.jpg",
      status: "completed",
      rating: 8.5,
    },
  ],
};
