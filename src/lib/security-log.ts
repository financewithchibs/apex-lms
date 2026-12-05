import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env.server";

type LoginEvent = "login" | "logout" | "failed_login" | "password_reset";

export async function requestFingerprint() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  const ipHash = ip ? createHmac("sha256", serverEnv().LOG_HASH_SECRET).update(ip).digest("hex") : null;
  const userAgent = (h.get("user-agent") ?? "").slice(0, 300) || null;
  return { ipHash, userAgent };
}

/** Best-effort security log; never blocks or fails the user's request. */
export async function logLoginEvent(event: LoginEvent, userId: string | null) {
  try {
    const { ipHash, userAgent } = await requestFingerprint();
    await createServiceClient()
      .from("login_events")
      .insert({ event, user_id: userId, ip_hash: ipHash, user_agent: userAgent });
  } catch (err) {
    console.error("login_event_log_failed", err instanceof Error ? err.message : err);
  }
}
