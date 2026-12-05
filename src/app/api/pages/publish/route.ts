import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { publishPageForUser } from "@/lib/pages";
import { PageDocumentSchema } from "@/widgets/registry";

const PublishPayloadSchema = z.object({
  handle: z.string().trim().min(1, "Handle is required").max(40),
  title: z.string().trim().max(120).optional(),
  document: PageDocumentSchema,
});

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in before publishing your page." },
      { status: 401 },
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = PublishPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid publish payload.",
      },
      { status: 400 },
    );
  }

  const result = await publishPageForUser({
    userId: user.id,
    handle: parsed.data.handle,
    title: parsed.data.title,
    document: parsed.data.document,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    page: result.page,
    publicPath: `/${result.page.handle}`,
  });
}
