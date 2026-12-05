"use server";

import { z } from "zod";
import { adminAction, dbErrorMessage, uuid } from "@/lib/admin/action";
import { createClient } from "@/lib/supabase/server";

export const grantAccess = adminAction(
  z.object({
    user_id: uuid,
    course_id: uuid,
    source: z.enum(["complimentary", "manual"]),
    reason: z.string().trim().min(3, "Give a reason (it is kept in the audit log).").max(500),
    days: z.string().trim().regex(/^\d*$/, "Whole days.").transform((v) => (v ? Number(v) : undefined)),
  }),
  async ({ user_id, course_id, source, reason, days }) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("grant_course_access", {
      p_user: user_id, p_course: course_id, p_source: source, p_reason: reason, ...(days ? { p_days: days } : {}),
    });
    if (error) {
      if (error.code === "23505") return { message: "This student already has active access to that course." };
      return { message: dbErrorMessage(error) };
    }
    return { ok: true, message: "Access granted." };
  },
);

export const revokeAccess = adminAction(
  z.object({ enrolment_id: uuid, reason: z.string().trim().min(3, "Give a reason.").max(500) }),
  async ({ enrolment_id, reason }) => {
    const supabase = await createClient();
    const { error } = await supabase.rpc("revoke_enrolment", { p_enrolment: enrolment_id, p_reason: reason });
    if (error) return { message: dbErrorMessage(error) };
    return { ok: true, message: "Access revoked." };
  },
);

export const setStatus = adminAction(
  z.object({ user_id: uuid, status: z.enum(["active", "suspended"]) }),
  async ({ user_id, status }, viewer) => {
    if (user_id === viewer.id) return { message: "You cannot change your own account status." };
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_account_status", { p_user: user_id, p_status: status });
    if (error) return { message: dbErrorMessage(error) };
    return { ok: true, message: status === "suspended" ? "Account suspended. Course access is blocked immediately." : "Account reactivated." };
  },
);
