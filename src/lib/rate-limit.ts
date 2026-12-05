import { db } from "@/lib/db";
import { updateDevStore } from "@/lib/dev-store";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export async function checkAndIncrementRateLimit(options: {
  key: string;
  maxCount: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const nowMs = Date.now();
  const { key, maxCount, windowMs } = options;

  if (process.env.DATABASE_URL) {
    try {
      const existing = await db.rateLimitBucket.findUnique({
        where: { key },
      });

      if (!existing || existing.expiresAt.getTime() <= nowMs) {
        const expiresAt = new Date(nowMs + windowMs);
        await db.rateLimitBucket.upsert({
          where: { key },
          update: {
            count: 1,
            windowStart: new Date(nowMs),
            expiresAt,
          },
          create: {
            key,
            count: 1,
            windowStart: new Date(nowMs),
            expiresAt,
          },
        });
        return {
          allowed: true,
          remaining: Math.max(0, maxCount - 1),
          resetAt: expiresAt,
        };
      }

      if (existing.count >= maxCount) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: existing.expiresAt,
        };
      }

      const updated = await db.rateLimitBucket.update({
        where: { key },
        data: {
          count: { increment: 1 },
        },
      });

      return {
        allowed: updated.count <= maxCount,
        remaining: Math.max(0, maxCount - updated.count),
        resetAt: updated.expiresAt,
      };
    } catch {
      // Fall through to dev-store rate limiter if DB is unavailable.
    }
  }

  return updateDevStore((store) => {
    const existing = store.rateLimits[key];
    if (!existing || existing.expiresAt <= nowMs) {
      const expiresAt = nowMs + windowMs;
      store.rateLimits[key] = {
        key,
        count: 1,
        windowStart: nowMs,
        expiresAt,
      };
      return {
        allowed: true,
        remaining: Math.max(0, maxCount - 1),
        resetAt: new Date(expiresAt),
      };
    }

    if (existing.count >= maxCount) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(existing.expiresAt),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxCount - existing.count),
      resetAt: new Date(existing.expiresAt),
    };
  });
}
