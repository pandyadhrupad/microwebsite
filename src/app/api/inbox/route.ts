import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { listInboxSubmissionsForOwner } from "@/lib/submissions";

const InboxQuerySchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "ALL"]).default("PENDING"),
  pageId: z.string().trim().max(64).optional(),
});

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to access the moderation inbox." },
      { status: 401 },
    );
  }

  const parsed = InboxQuerySchema.safeParse({
    status: request.nextUrl.searchParams.get("status") ?? "PENDING",
    pageId: request.nextUrl.searchParams.get("pageId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid inbox filter parameters." },
      { status: 400 },
    );
  }

  const result = await listInboxSubmissionsForOwner({
    userId: user.id,
    status: parsed.data.status,
    pageId: parsed.data.pageId,
  });

  return NextResponse.json(result);
}
