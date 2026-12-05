import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { checkHandleAvailability } from "@/lib/pages";

export async function GET(request: NextRequest) {
  const rawHandle = request.nextUrl.searchParams.get("handle") ?? "";
  const user = await getAuthenticatedUserFromRequest(request);
  const result = await checkHandleAvailability(rawHandle, user?.id ?? null);
  return NextResponse.json(result);
}
