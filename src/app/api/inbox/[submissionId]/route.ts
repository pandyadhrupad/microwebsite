import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { moderateSubmissionForOwner } from "@/lib/submissions";

const ModerationPatchSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "PIN", "UNPIN", "BLOCK_IP"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ submissionId: string }> },
) {
  const user = await getAuthenticatedUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const { submissionId } = await context.params;
  if (!submissionId?.trim()) {
    return NextResponse.json(
      { error: "Missing submissionId." },
      { status: 400 },
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = ModerationPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid moderation action." },
      { status: 400 },
    );
  }

  const result = await moderateSubmissionForOwner({
    submissionId,
    userId: user.id,
    action: parsed.data.action,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error:
          result.code === "FORBIDDEN"
            ? "You do not have permission to moderate this submission."
            : "Submission not found.",
      },
      { status: result.code === "FORBIDDEN" ? 403 : 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    submission: result.submission,
  });
}
