import Link from "next/link";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { signOut } from "@/app/auth-actions";
import { Logo } from "./logo";

const linkCls = "rounded-lg px-3.5 py-2.5 text-slate-300 hover:bg-navy-700 hover:text-white";

async function AccountLinks() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <>
        <Link href="/login" className={linkCls}>Log in</Link>
        <Link href="/register" className="rounded-lg bg-gold px-4 py-2.5 font-semibold text-navy hover:bg-gold-light">
          Create account
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/dashboard" className={linkCls}>My dashboard</Link>
      {viewer.isAdmin && <Link href="/admin" className={linkCls}>Admin</Link>}
      <Link href="/account" className={linkCls}>Account</Link>
      <form action={signOut}>
        <button type="submit" className={`${linkCls} w-full text-left`}>Sign out</button>
      </form>
    </>
  );
}

function Nav() {
  return (
    <>
      <Link href="/courses" className={linkCls}>Courses</Link>
      <Link href="/faq" className={linkCls}>FAQ</Link>
      <Suspense fallback={<span className="px-3.5 py-2.5 text-slate-400">…</span>}>
        <AccountLinks />
      </Suspense>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 text-[15px] font-medium md:flex">
          <Nav />
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-lg px-3 py-2 text-[15px] font-semibold ring-1 ring-white/30">
            Menu
          </summary>
          <nav aria-label="Main" className="absolute right-0 z-20 mt-2 flex w-56 flex-col gap-1 rounded-xl bg-navy p-2 text-[15px] shadow-xl ring-1 ring-white/15">
            <Nav />
          </nav>
        </details>
      </div>
    </header>
  );
}
