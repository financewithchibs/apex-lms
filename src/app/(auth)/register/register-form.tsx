"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register } from "../actions";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/forms/fields";

export function RegisterForm() {
  const [state, action] = useActionState(register, {} as FormState);
  if (state.ok) return <FormMessage state={state} />;
  const e = state.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} error={e.fullName} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={e.email} />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" defaultValue={state.values?.phone} error={e.phone} hint="Used only to help you with your account or payments." />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required error={e.password} hint="At least 10 characters, with upper and lowercase letters and a number." />
      <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required error={e.confirmPassword} />
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-[15px] text-ink">
          <input type="checkbox" name="terms" className="mt-1 size-5 accent-navy" aria-describedby={e.terms ? "terms-err" : undefined} />
          <span>
            I agree to the <Link href="/legal/terms" className="underline">Terms</Link> and{" "}
            <Link href="/legal/privacy" className="underline">Privacy Policy</Link>.
          </span>
        </label>
        {e.terms && <p id="terms-err" className="text-sm font-medium text-red-700">{e.terms[0]}</p>}
      </div>
      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-[15px]">
        Already registered? <Link href="/login" className="font-medium underline">Log in</Link>
      </p>
    </form>
  );
}
