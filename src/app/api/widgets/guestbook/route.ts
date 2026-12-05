import { NextRequest, NextResponse } from "next/server";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit";
import {
  extractClientIp,
  hashVisitorIp,
  stripHeaderBreaks,
  stripHtmlAndControlChars,
} from "@/lib/security";
import {
  createVisitorSubmission,
  isIpBlockedForPage,
  listApprovedGuestbookEntries,
  pageExistsForSubmissions,
} from "@/lib/submissions";
import { GuestbookSubmissionPayloadSchema } from "@/widgets/guestbook/schema";

const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_WINDOW_MAX = 8;

export async function GET(request: NextRequest) {
  const pageId = request.nextUrl.searchParams.get("pageId")?.trim() ?? "";
  if (!pageId) {
    return NextResponse.json(
      { error: "Missing pageId query parameter." },
      { status: 400 },
    );
  }

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? 24);
  const limit = Number.isFinite(rawLimit) ? rawLimit : 24;

  const entries = await listApprovedGuestbookEntries(pageId, limit);
  return NextResponse.json({ entries });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.json().catch(() => null);
  const parsed = GuestbookSubmissionPayloadSchema.safeParse(rawBody);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid guestbook submission.",
      },
      { status: 400 },
    );
  }

  const { pageId, honeypot } = parsed.data;
  const ipHash = hashVisitorIp(extractClientIp(request.headers));

  // Enforce blocked IP check at the top of the route.
  if (await isIpBlockedForPage(pageId, ipHash)) {
    return NextResponse.json(
      { error: "Unable to accept submissions from this address." },
      { status: 403 },
    );
  }

  // Silently short-circuit honeypot submissions without storing.
  if (honeypot.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      status: "PENDING",
      message: "Thanks for signing! Your note is pending owner approval.",
    });
  }

  if (!(await pageExistsForSubmissions(pageId))) {
    return NextResponse.json(
      { error: "Target page not found." },
      { status: 404 },
    );
  }

  const rateLimit = await checkAndIncrementRateLimit({
    key: `guestbook:ip:${pageId}:${ipHash}`,
    maxCount: IP_WINDOW_MAX,
    windowMs: IP_WINDOW_MS,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "Too many guestbook notes submitted. Please try again shortly.",
      },
      { status: 429 },
    );
  }

  const cleanName = stripHeaderBreaks(parsed.data.senderName) || null;
  const cleanMessage = stripHtmlAndControlChars(parsed.data.message);
  if (!cleanMessage) {
    return NextResponse.json(
      { error: "Note cannot be empty." },
      { status: 400 },
    );
  }

  const cleanMediaRec = parsed.data.mediaRec
    ? {
        mediaType: parsed.data.mediaRec.mediaType,
        title: stripHeaderBreaks(parsed.data.mediaRec.title),
        ...(parsed.data.mediaRec.creatorOrYear
          ? {
              creatorOrYear: stripHeaderBreaks(
                parsed.data.mediaRec.creatorOrYear,
              ),
            }
          : {}),
      }
    : null;

  // Always persist guestbook submissions with status: "PENDING" server-side.
  const created = await createVisitorSubmission({
    pageId,
    kind: "GUESTBOOK",
    status: "PENDING",
    senderName: cleanName,
    message: cleanMessage,
    stamp: parsed.data.stamp,
    doodleStrokes: parsed.data.doodleStrokes ?? null,
    mediaRec: cleanMediaRec,
    ipHash,
  });

  return NextResponse.json(
    {
      ok: true,
      id: created.id,
      status: "PENDING",
      message: "Thanks for signing! Your note is pending owner approval.",
    },
    { status: 201 },
  );
}
