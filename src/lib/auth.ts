import "server-only";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

type Role = Database["public"]["Enums"]["app_role"];

export type Viewer = {
  id: string;
  email: string;
  fullName: string;
  status: Database["public"]["Enums"]["account_status"];
  roles: Role[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
};

/**
 * Data Access Layer: the one place that reads the session. getClaims()
 * verifies the JWT; profile status and roles are read from the database on
 * every request so suspensions and role changes apply immediately.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase.from("profiles").select("full_name, status").eq("id", claims.sub).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", claims.sub),
  ]);
  if (!profile) return null;

  const roles = (roleRows ?? []).map((r) => r.role);
  const isSuperAdmin = roles.includes("super_admin");
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    fullName: profile.full_name,
    status: profile.status,
    roles,
    isAdmin: isSuperAdmin || roles.includes("admin"),
    isSuperAdmin,
  };
});

/** For student pages. Suspended accounts are sent to a notice page. */
export async function requireViewer(nextPath?: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  if (viewer.status !== "active") redirect("/account/suspended");
  return viewer;
}

/** For admin pages and actions. Non-admins get a 404 so the area is not advertised. */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer("/admin");
  if (!viewer.isAdmin) notFound();
  return viewer;
}

export async function requireSuperAdmin(): Promise<Viewer> {
  const viewer = await requireAdmin();
  if (!viewer.isSuperAdmin) notFound();
  return viewer;
}

/** Only allow same-site relative redirect targets (prevents open redirects). */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
