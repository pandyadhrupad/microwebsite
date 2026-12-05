import { NextRequest, NextResponse } from "next/server";
import { resolveSpotifyMetadata } from "@/lib/spotify";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url") ?? "";
  const result = await resolveSpotifyMetadata(url);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    ...result.data,
    cached: result.cached,
  });
}
