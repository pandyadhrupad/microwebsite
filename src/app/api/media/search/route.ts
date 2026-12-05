import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { searchMediaCatalog } from "@/lib/media-search";
import { CultureMediaTypeSchema } from "@/widgets/culture-shelf/schema";

const SearchQuerySchema = z.object({
  type: CultureMediaTypeSchema.default("anime"),
  q: z.string().trim().max(100).default(""),
});

export async function GET(request: NextRequest) {
  const parsed = SearchQuerySchema.safeParse({
    type: request.nextUrl.searchParams.get("type") ?? "anime",
    q: request.nextUrl.searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid media search parameters. Use type=anime|movie|tv." },
      { status: 400 },
    );
  }

  const result = await searchMediaCatalog(parsed.data.type, parsed.data.q);
  return NextResponse.json(result);
}
