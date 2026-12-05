"use client";

import { useFormStatus } from "react-dom";
import { useId, type InputHTMLAttributes } from "react";

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

export function Field({
  label,
  name,
  error,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string[]; hint?: string }) {
  const id = useId();
  const describedBy = [error?.length ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-semibold text-navy">{label}</label>
      <input
        id={id}
        name={name}
        aria-invalid={error?.length ? true : undefined}
        aria-describedby={describedBy}
        className="min-h-12 rounded-lg border border-line bg-white px-3.5 text-base text-ink outline-none focus:border-gold aria-invalid:border-red-700"
        {...props}
      />
      {hint && <p id={`${id}-hint`} className="text-sm text-slate">{hint}</p>}
      {error?.length ? <p id={`${id}-err`} className="text-sm font-medium text-red-700">{error[0]}</p> : null}
    </div>
  );
}

export function SubmitButton({ children, pendingText }: { children: React.ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 rounded-lg bg-navy px-6 font-bold text-white hover:bg-navy-700 disabled:opacity-60"
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-lg px-4 py-3 text-[15px] ${state.ok ? "bg-green-50 text-green-900 ring-1 ring-green-200" : "bg-red-50 text-red-800 ring-1 ring-red-200"}`}
    >
      {state.message}
    </p>
  );
}
