import "server-only";
import { z } from "zod";

const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(20),
  // Secret used to hash IP addresses in security logs (never store raw IPs).
  LOG_HASH_SECRET: z.string().min(32),
});

let cached: z.infer<typeof serverSchema> | undefined;

/** Server-only secrets, validated on first use so a missing key fails loudly. */
export function serverEnv() {
  cached ??= serverSchema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    LOG_HASH_SECRET: process.env.LOG_HASH_SECRET,
  });
  return cached;
}
