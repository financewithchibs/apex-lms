"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logLoginEvent } from "@/lib/security-log";
import { newPasswordSchema, profileSchema } from "@/lib/validation/auth";
import type { FormState } from "@/components/forms/fields";

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function updateProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireViewer("/account");
  const raw = { fullName: str(fd, "fullName"), phone: str(fd, "phone"), marketingConsent: fd.get("marketingConsent") === "on" };
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values: { fullName: raw.fullName, phone: raw.phone } };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      marketing_consent: parsed.data.marketingConsent,
    })
    .eq("id", viewer.id);
  if (error) {
    console.error("profile_update_failed", error.code);
    return { message: "We could not save your details. Please try again." };
  }
  refresh();
  return { ok: true, message: "Your details have been saved." };
}

async function setPassword(fd: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: str(fd, "password"), confirmPassword: str(fd, "confirmPassword") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { errors: { password: ["Choose a password you have not used here before."] } };
    if (error.code === "weak_password") return { errors: { password: [error.message] } };
    if (error.code === "reauthentication_needed") {
      return { message: "For your security, log out and log in again, then change your password." };
    }
    console.error("password_update_failed", error.code);
    return { message: "We could not change your password. Please try again." };
  }
  return { ok: true };
}

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireViewer("/account");
  const result = await setPassword(fd);
  if (!result.ok) return result;
  await logLoginEvent("password_reset", viewer.id);
  return { ok: true, message: "Your password has been changed." };
}

export async function completePasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const viewer = await requireViewer("/account/reset-password");
  const result = await setPassword(fd);
  if (!result.ok) return result;
  await logLoginEvent("password_reset", viewer.id);
  redirect("/dashboard");
}
