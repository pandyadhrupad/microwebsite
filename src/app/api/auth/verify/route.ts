import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  findOrCreateAuthUser,
  getSessionCookieOptions,
  sanitizeRedirectPath,
  verifyMagicLinkToken,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const payload = verifyMagicLinkToken(token);

  if (!payload) {
    return NextResponse.redirect(
      new URL("/login?error=invalid-or-expired-link", request.url),
    );
  }

  const user = await findOrCreateAuthUser({
    email: payload.email,
    name: payload.name,
  });
  const sessionToken = createSessionToken({ id: user.id, name: user.name });
  const destination = sanitizeRedirectPath(payload.redirect);

  const response = NextResponse.redirect(new URL(destination, request.url));
  response.cookies.set(
    SESSION_COOKIE_NAME,
    sessionToken,
    getSessionCookieOptions(),
  );
  return response;
}
