import { z } from "zod";

const ServerEnvSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  IP_HASH_SECRET: z.string().min(1).default("dev-ip-hash-secret"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export function getServerEnv() {
  return ServerEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    IP_HASH_SECRET: process.env.IP_HASH_SECRET || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  });
}
