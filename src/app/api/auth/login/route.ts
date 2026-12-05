import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  createMagicLinkToken,
  createSessionToken,
  findOrCreateAuthUser,
  getSessionCookieOptions,
  sanitizeRedirectPath,
} from "@/lib/auth";
import { sendResendEmail } from "@/lib/email-relay";
import { getServerEnv } from "@/lib/env";
import { listPagesForUser } from "@/lib/pages";
import { escapeHtml, stripHeaderBreaks } from "@/lib/security";

const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(180),
  name: z.string().trim().max(80).optional(),
  mode: z.enum(["dev", "magic-link"]).optional(),
  redirect: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Please provide a valid email.",
      },
      { status: 400 },
    );
  }

  const env = getServerEnv();
  const canUseInstantDevAuth =
    process.env.NODE_ENV !== "production" ||
    !env.DATABASE_URL ||
    !env.RESEND_API_KEY;

  const requestedMode =
    parsed.data.mode ?? (canUseInstantDevAuth ? "dev" : "magic-link");

  if (requestedMode === "dev") {
    if (!canUseInstantDevAuth) {
      return NextResponse.json(
        { error: "Instant dev sign-in is disabled in production." },
        { status: 403 },
      );
    }

    const user = await findOrCreateAuthUser({
      email: parsed.data.email,
      name: parsed.data.name,
    });
    const pages = await listPagesForUser(user.id);
    const token = createSessionToken({ id: user.id, name: user.name });

    const response = NextResponse.json({
      ok: true,
      method: "dev",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      pages,
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  }

  const redirectPath = sanitizeRedirectPath(parsed.data.redirect);
  const magicToken = createMagicLinkToken({
    email: parsed.data.email,
    name: parsed.data.name,
    redirect: redirectPath,
  });

  const origin =
    request.nextUrl.origin && request.nextUrl.origin !== "null"
      ? request.nextUrl.origin
      : env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const magicUrl = `${origin}/api/auth/verify?token=${encodeURIComponent(magicToken)}`;

  await sendResendEmail({
    to: parsed.data.email,
    subject: "Sign in to PaperCard",
    text: `Click to sign in to PaperCard: ${magicUrl}\n\nThis link expires in 15 minutes.`,
    html: `<p>Click to sign in to PaperCard:</p><p><a href="${escapeHtml(magicUrl)}">Sign in to PaperCard</a></p><p>This link expires in 15 minutes.</p>`,
  });

  const cleanEmail = stripHeaderBreaks(parsed.data.email);
  return NextResponse.json({
    ok: true,
    method: "magic-link",
    message: env.RESEND_API_KEY
      ? `Magic sign-in link sent to ${cleanEmail}.`
      : "Dev magic link generated (RESEND_API_KEY unset).",
    ...(canUseInstantDevAuth ? { devMagicLink: magicUrl } : {}),
  });
}
