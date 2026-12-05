import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  findDevUserById,
  upsertDevUser,
} from "@/lib/dev-store";
import { getServerEnv } from "@/lib/env";

export const SESSION_COOKIE_NAME = "papercard_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;
const MAGIC_LINK_TTL_SECONDS = 60 * 15;

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
}

interface SessionPayload {
  userId: string;
  name: string | null;
  exp: number;
}

interface MagicLinkPayload {
  email: string;
  name: string | null;
  redirect: string;
  exp: number;
}

function getAuthSecret(): string {
  return getServerEnv().NEXTAUTH_SECRET;
}

function signPayload(data: unknown): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const signature = createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function verifySignedPayload<T>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, signature] = parts;
  if (!encoded || !signature) {
    return null;
  }

  const expected = createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as T & { exp?: number };
    if (
      typeof parsed.exp !== "number" ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionToken(user: {
  id: string;
  name: string | null;
}): string {
  const payload: SessionPayload = {
    userId: user.id,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  return signPayload(payload);
}

export function verifySessionToken(token: string): SessionPayload | null {
  const payload = verifySignedPayload<SessionPayload>(token);
  if (!payload || typeof payload.userId !== "string" || !payload.userId) {
    return null;
  }
  return payload;
}

export function sanitizeRedirectPath(rawPath?: string | null): string {
  if (!rawPath || typeof rawPath !== "string") {
    return "/editor";
  }
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/editor";
  }
  return trimmed;
}

export function createMagicLinkToken(input: {
  email: string;
  name?: string | null;
  redirect?: string | null;
}): string {
  const payload: MagicLinkPayload = {
    email: input.email.trim().toLowerCase(),
    name: input.name?.trim() || null,
    redirect: sanitizeRedirectPath(input.redirect),
    exp: Math.floor(Date.now() / 1000) + MAGIC_LINK_TTL_SECONDS,
  };
  return signPayload(payload);
}

export function verifyMagicLinkToken(token: string): MagicLinkPayload | null {
  const payload = verifySignedPayload<MagicLinkPayload>(token);
  if (!payload || typeof payload.email !== "string" || !payload.email.includes("@")) {
    return null;
  }
  return payload;
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function findOrCreateAuthUser(input: {
  email: string;
  name?: string | null;
}): Promise<AuthenticatedUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const cleanName = input.name?.trim() || null;

  if (process.env.DATABASE_URL) {
    try {
      const user = await db.user.upsert({
        where: { email: normalizedEmail },
        update: cleanName ? { name: cleanName } : {},
        create: {
          email: normalizedEmail,
          name: cleanName,
        },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });
      return user;
    } catch {
      // Fall through to dev store when DB is unavailable.
    }
  }

  const devUser = upsertDevUser({ email: normalizedEmail, name: cleanName });
  return {
    id: devUser.id,
    email: devUser.email,
    name: devUser.name,
  };
}

export async function resolveUserById(
  userId: string,
): Promise<AuthenticatedUser | null> {
  if (!userId.trim()) {
    return null;
  }

  if (process.env.DATABASE_URL) {
    try {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });
      if (user) {
        return user;
      }
    } catch {
      // Fall through to dev store.
    }
  }

  const devUser = findDevUserById(userId);
  if (!devUser) {
    return null;
  }
  return {
    id: devUser.id,
    email: devUser.email,
    name: devUser.name,
  };
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }
  const session = verifySessionToken(rawToken);
  if (!session) {
    return null;
  }
  return resolveUserById(session.userId);
}

export async function getAuthenticatedUserFromRequest(
  request: NextRequest,
): Promise<AuthenticatedUser | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }
  const session = verifySessionToken(rawToken);
  if (!session) {
    return null;
  }
  return resolveUserById(session.userId);
}
