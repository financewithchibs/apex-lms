"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "../actions";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/forms/fields";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action] = useActionState(login, {} as FormState);
  const linkError = params.get("error") === "link";
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {linkError && !state.message && (
        <FormMessage state={{ message: "That link is invalid or has expired. Request a new one below or log in." }} />
      )}
      <FormMessage state={state} />
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.errors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required error={state.errors?.password} />
      <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      <div className="flex flex-wrap justify-between gap-2 text-[15px]">
        <Link href="/forgot-password" className="font-medium text-gold-dark underline">Forgot password?</Link>
        <Link href="/register" className="font-medium text-navy underline">Create an account</Link>
      </div>
    </form>
  );
}
