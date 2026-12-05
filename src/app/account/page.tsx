import type { Metadata } from "next";
import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm, ProfileForm } from "./account-forms";

export const metadata: Metadata = { title: "Account" };

async function AccountContent() {
  const viewer = await requireViewer("/account");
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, marketing_consent")
    .eq("id", viewer.id)
    .single();
  return (
    <>
      <p className="text-slate">Signed in as <strong className="text-navy">{viewer.email}</strong></p>
      <section aria-labelledby="details" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
        <h2 id="details" className="text-xl font-bold">Your details</h2>
        <ProfileForm
          fullName={profile?.full_name ?? ""}
          phone={profile?.phone ?? ""}
          marketingConsent={profile?.marketing_consent ?? false}
        />
      </section>
      <section aria-labelledby="pw" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
        <h2 id="pw" className="text-xl font-bold">Change password</h2>
        <PasswordForm mode="change" />
      </section>
    </>
  );
}

export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-10">
      <h1 className="text-3xl font-extrabold">Account</h1>
      <Suspense fallback={<p className="text-slate">Loading your account…</p>}>
        <AccountContent />
      </Suspense>
    </main>
  );
}
