"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/auth";
import { logLoginEvent } from "@/lib/security-log";
import { emailOnlySchema, loginSchema, registerSchema } from "@/lib/validation/auth";
import type { FormState } from "@/components/forms/fields";

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function register(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = {
    fullName: str(fd, "fullName"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    password: str(fd, "password"),
    confirmPassword: str(fd, "confirmPassword"),
    terms: fd.get("terms") ?? undefined,
  };
  const parsed = registerSchema.safeParse(raw);
  const values = { fullName: raw.fullName, email: raw.email, phone: raw.phone };
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, phone: parsed.data.phone },
      emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/dashboard`,
    },
  });
  if (error) {
    // Password-policy errors are safe to show; anything else stays generic.
    if (error.code === "weak_password") {
      return { errors: { password: [error.message] }, values };
    }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { message: "Too many attempts. Please wait a few minutes and try again.", values };
    }
    console.error("signup_failed", error.code);
    return { message: "We could not create your account. Please try again.", values };
  }
  // Same response whether or not the email was already registered (no account enumeration).
  return {
    ok: true,
    message: "Check your email. We have sent a link to confirm your address. The link expires in 1 hour.",
  };
}

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: str(fd, "email"), password: str(fd, "password") });
  const values = { email: str(fd, "email") };
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    await logLoginEvent("failed_login", null);
    if (error?.code === "email_not_confirmed") {
      return { message: "Please confirm your email address first. Check your inbox for the link we sent.", values };
    }
    if (error?.status === 429) {
      return { message: "Too many attempts. Please wait a few minutes and try again.", values };
    }
    return { message: "Email or password is incorrect.", values };
  }
  await logLoginEvent("login", data.user.id);
  redirect(safeNextPath(str(fd, "next")));
}

export async function requestPasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = emailOnlySchema.safeParse({ email: str(fd, "email") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values: { email: str(fd, "email") } };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/account/reset-password`,
  });
  if (error && error.status === 429) {
    return { message: "Too many requests. Please wait a few minutes and try again." };
  }
  return {
    ok: true,
    message: "If an account exists for that email, we have sent a link to reset your password.",
  };
}
