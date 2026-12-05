import { getServerEnv } from "@/lib/env";
import { escapeHtml, stripHeaderBreaks, stripHtmlAndControlChars } from "@/lib/security";

export interface RelayEmailResult {
  deliveredVia: "resend" | "dev-console";
  providerMessageId?: string;
}

export async function sendResendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string | null;
}): Promise<RelayEmailResult> {
  const env = getServerEnv();
  const safeSubject = stripHeaderBreaks(input.subject);

  if (!env.RESEND_API_KEY) {
    console.info("[PaperCard Dev Email Relay]", {
      from: env.RESEND_FROM_EMAIL,
      to: "[owner-email-redacted]",
      replyTo: input.replyTo ?? null,
      subject: safeSubject,
      text: input.text,
    });
    return { deliveredVia: "dev-console" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [input.to],
      subject: safeSubject,
      text: input.text,
      html: input.html,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Resend API failed (${response.status}): ${errorText.slice(0, 200)}`,
    );
  }

  const data = (await response.json().catch(() => ({}))) as { id?: string };
  return {
    deliveredVia: "resend",
    providerMessageId: data.id,
  };
}

export function buildContactRelayContent(input: {
  handle: string;
  pageTitle: string;
  senderName: string;
  replyToEmail?: string | null;
  subject?: string | null;
  message: string;
}): {
  subject: string;
  text: string;
  html: string;
} {
  const cleanName = stripHeaderBreaks(input.senderName) || "Anonymous visitor";
  const cleanSubject = input.subject
    ? stripHeaderBreaks(input.subject)
    : `New message on @${input.handle}`;
  const cleanMessage = stripHtmlAndControlChars(input.message);
  const cleanReply = input.replyToEmail?.trim() || null;

  const text = [
    `You received a message on your PaperCard page @${input.handle} (${input.pageTitle}).`,
    "",
    `From: ${cleanName}`,
    ...(cleanReply ? [`Reply-To: ${cleanReply}`] : []),
    "",
    cleanMessage,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #1F1B18; max-width: 560px;">
      <p style="font-size: 13px; color: #6B6157; margin: 0 0 12px;">
        New note via <strong>@${escapeHtml(input.handle)}</strong> (${escapeHtml(input.pageTitle)})
      </p>
      <div style="border: 1px solid #E4DAC7; border-radius: 12px; padding: 16px; background: #FFFDF8;">
        <p style="margin: 0 0 8px; font-size: 14px;">
          <strong>From:</strong> ${escapeHtml(cleanName)}
          ${cleanReply ? `<br/><strong>Reply-To:</strong> ${escapeHtml(cleanReply)}` : ""}
        </p>
        <p style="margin: 12px 0 0; white-space: pre-wrap; font-size: 15px;">${escapeHtml(cleanMessage)}</p>
      </div>
    </div>
  `.trim();

  return {
    subject: `[PaperCard @${input.handle}] ${cleanSubject}`,
    text,
    html,
  };
}
