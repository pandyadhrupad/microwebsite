import { NextRequest, NextResponse } from "next/server";
import { buildContactRelayContent, sendResendEmail } from "@/lib/email-relay";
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
  recordEmailRelayLog,
  resolvePageOwnerContact,
} from "@/lib/submissions";
import { ContactSubmissionPayloadSchema } from "@/widgets/direct-email/schema";

const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_WINDOW_MAX = 5;
const PAGE_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const PAGE_DAILY_MAX = 100;

export async function POST(request: NextRequest) {
  const rawBody = await request.json().catch(() => null);
  const parsed = ContactSubmissionPayloadSchema.safeParse(rawBody);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid contact form submission.",
      },
      { status: 400 },
    );
  }

  const { pageId, honeypot } = parsed.data;
  const ipHash = hashVisitorIp(extractClientIp(request.headers));

  // Enforce blocked IP check before processing or relaying.
  if (await isIpBlockedForPage(pageId, ipHash)) {
    await recordEmailRelayLog({ pageId, ipHash, status: "BLOCKED" });
    return NextResponse.json(
      { error: "Unable to accept submissions from this address." },
      { status: 403 },
    );
  }

  // Silently short-circuit honeypot bot submissions without revealing detection.
  if (honeypot.trim().length > 0) {
    await recordEmailRelayLog({ pageId, ipHash, status: "HONEYPOT" });
    return NextResponse.json({
      ok: true,
      message: "Your message has been sent.",
    });
  }

  // Resolve owner email strictly server-side; never accept or return owner email.
  const owner = await resolvePageOwnerContact(pageId);
  if (!owner) {
    return NextResponse.json(
      { error: "Target page not found." },
      { status: 404 },
    );
  }

  const [ipLimit, pageDailyLimit] = await Promise.all([
    checkAndIncrementRateLimit({
      key: `contact:ip:${pageId}:${ipHash}`,
      maxCount: IP_WINDOW_MAX,
      windowMs: IP_WINDOW_MS,
    }),
    checkAndIncrementRateLimit({
      key: `contact:page:${pageId}`,
      maxCount: PAGE_DAILY_MAX,
      windowMs: PAGE_DAILY_WINDOW_MS,
    }),
  ]);

  if (!ipLimit.allowed || !pageDailyLimit.allowed) {
    await recordEmailRelayLog({ pageId, ipHash, status: "BLOCKED" });
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait a bit before sending another note.",
      },
      { status: 429 },
    );
  }

  const cleanSenderName =
    stripHeaderBreaks(parsed.data.senderName) || "Anonymous visitor";
  const cleanReplyTo = parsed.data.replyToEmail?.trim() || null;
  const cleanSubject = parsed.data.subject
    ? stripHeaderBreaks(parsed.data.subject)
    : `Note from ${cleanSenderName}`;
  const cleanMessage = stripHtmlAndControlChars(parsed.data.message);

  if (!cleanMessage) {
    return NextResponse.json(
      { error: "Message cannot be empty after formatting cleanup." },
      { status: 400 },
    );
  }

  const emailContent = buildContactRelayContent({
    handle: owner.handle,
    pageTitle: owner.title,
    senderName: cleanSenderName,
    replyToEmail: cleanReplyTo,
    subject: cleanSubject,
    message: cleanMessage,
  });

  let deliveredVia: "resend" | "dev-console" = "dev-console";
  try {
    const relayResult = await sendResendEmail({
      to: owner.ownerEmail,
      subject: emailContent.subject,
      text: emailContent.text,
      html: emailContent.html,
      replyTo: cleanReplyTo,
    });
    deliveredVia = relayResult.deliveredVia;
    await recordEmailRelayLog({ pageId, ipHash, status: "SENT" });
  } catch (error) {
    await recordEmailRelayLog({ pageId, ipHash, status: "FAILED" });
    console.error("Failed to relay direct email:", error);
    return NextResponse.json(
      { error: "Email delivery service is temporarily unavailable." },
      { status: 502 },
    );
  }

  const savedCopy = await createVisitorSubmission({
    pageId,
    kind: "DIRECT_EMAIL",
    status: "PENDING",
    senderName: cleanSenderName,
    replyToEmail: cleanReplyTo,
    subject: cleanSubject,
    message: cleanMessage,
    ipHash,
  });

  return NextResponse.json({
    ok: true,
    id: savedCopy.id,
    deliveredVia,
    message: "Your note was delivered!",
  });
}
