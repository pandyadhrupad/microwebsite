import { createHmac } from "node:crypto";
import { getServerEnv } from "@/lib/env";

export function extractClientIp(headers: {
  get(name: string): string | null;
}): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded
      .split(",")
      .map((part) => part.trim())
      .find(Boolean);
    if (firstHop) {
      return firstHop;
    }
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const cfConnectingIp = headers.get("cf-connecting-ip")?.trim();
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  return "127.0.0.1";
}

/**
 * Hashes a visitor IP using a server-only salt (`IP_HASH_SALT`, falling back
 * to `IP_HASH_SECRET` or `NEXTAUTH_SECRET`). Raw IPs are never persisted.
 */
export function hashVisitorIp(ip: string): string {
  const env = getServerEnv();
  const salt = env.IP_HASH_SALT ?? env.IP_HASH_SECRET ?? env.NEXTAUTH_SECRET;
  return createHmac("sha256", salt).update(ip.trim()).digest("hex");
}

/**
 * Strips HTML tags and non-printable ASCII control characters while preserving
 * normal line breaks for safe plain-text persistence and email rendering.
 */
export function stripHtmlAndControlChars(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Removes CR/LF characters from single-line email fields to prevent header injection.
 */
export function stripHeaderBreaks(input: string): string {
  return stripHtmlAndControlChars(input).replace(/[\r\n]+/g, " ").trim();
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
