import type { Metadata } from "next";
import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { PasswordForm } from "../account-forms";

export const metadata: Metadata = { title: "Choose a new password" };

async function Gate() {
  await requireViewer("/account/reset-password");
  return <PasswordForm mode="reset" />;
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-12">
      <h1 className="text-3xl font-extrabold">Choose a new password</h1>
      <div className="rounded-2xl border border-line bg-white p-6">
        <Suspense fallback={<p className="text-slate">Loading…</p>}>
          <Gate />
        </Suspense>
      </div>
    </main>
  );
}
