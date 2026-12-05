"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "../actions";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/forms/fields";

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, {} as FormState);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.errors?.email} />
      <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
    </form>
  );
}
