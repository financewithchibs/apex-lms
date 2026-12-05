"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import { FormMessage, type FormState } from "./fields";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

/**
 * Generic form bound to a server action returning FormState.
 * Submits manually so React does not clear the fields: after a validation
 * error the admin keeps what they typed. Forms that add new records can opt
 * in to clearing after success with resetOnSuccess.
 */
export function ActionForm({
  action,
  submitLabel,
  pendingLabel = "Saving…",
  children,
  className = "flex flex-col gap-4",
  confirm,
  resetOnSuccess = false,
}: {
  action: Action;
  submitLabel: string;
  pendingLabel?: string;
  children?: ReactNode | ((state: FormState) => ReactNode);
  className?: string;
  confirm?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {} as FormState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
        const fd = new FormData(e.currentTarget, submitter);
        startTransition(() => formAction(fd));
      }}
    >
      <FormMessage state={state} />
      {typeof children === "function" ? children(state) : children}
      <div>
        <button
          type="submit"
          disabled={pending}
          aria-disabled={pending}
          className="min-h-11 rounded-lg bg-navy px-5 font-bold text-white hover:bg-navy-700 disabled:opacity-60"
        >
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
