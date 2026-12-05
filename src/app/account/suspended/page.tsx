import type { Metadata } from "next";
import { signOut } from "@/app/auth-actions";

export const metadata: Metadata = { title: "Account suspended" };

export default function SuspendedPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-14">
      <h1 className="text-3xl font-extrabold">Your account is suspended</h1>
      <p className="text-base leading-relaxed text-slate">
        Access to your courses has been paused. If you think this is a mistake, please contact Apex Accounting Academy
        support from the email address on your account.
      </p>
      <form action={signOut}>
        <button type="submit" className="min-h-12 rounded-lg bg-navy px-6 font-bold text-white">Sign out</button>
      </form>
    </main>
  );
}
