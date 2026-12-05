"use client";

import { useActionState } from "react";
import { changePassword, completePasswordReset, updateProfile } from "./actions";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/forms/fields";

export function ProfileForm({ fullName, phone, marketingConsent }: { fullName: string; phone: string; marketingConsent: boolean }) {
  const [state, action] = useActionState(updateProfile, {} as FormState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName ?? fullName} error={e.fullName} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={state.values?.phone ?? phone} error={e.phone} />
      <label className="flex items-start gap-3 text-[15px]">
        <input type="checkbox" name="marketingConsent" defaultChecked={marketingConsent} className="mt-1 size-5 accent-navy" />
        <span>Send me news about new courses and exam tips. You can change this at any time.</span>
      </label>
      <SubmitButton pendingText="Saving…">Save details</SubmitButton>
    </form>
  );
}

export function PasswordForm({ mode }: { mode: "change" | "reset" }) {
  const [state, action] = useActionState(mode === "change" ? changePassword : completePasswordReset, {} as FormState);
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" required error={e.password} hint="At least 10 characters, with upper and lowercase letters and a number." />
      <Field label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" required error={e.confirmPassword} />
      <SubmitButton pendingText="Saving…">{mode === "change" ? "Change password" : "Set new password"}</SubmitButton>
    </form>
  );
}
