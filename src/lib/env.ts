import { z } from "zod";

const ServerEnvSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  IP_HASH_SECRET: z.string().min(1).default("dev-ip-hash-secret"),
  IP_HASH_SALT: z.string().min(1).optional(),
  NEXTAUTH_SECRET: z.string().min(1).default("dev-papercard-session-secret"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z
    .string()
    .min(1)
    .default("PaperCard <onboarding@resend.dev>"),
  TMDB_API_KEY: z.string().min(1).optional(),
});

export function getServerEnv() {
  return ServerEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    IP_HASH_SECRET: process.env.IP_HASH_SECRET || undefined,
    IP_HASH_SALT: process.env.IP_HASH_SALT || undefined,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL || undefined,
    TMDB_API_KEY: process.env.TMDB_API_KEY || undefined,
  });
}
