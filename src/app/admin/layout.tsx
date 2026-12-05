import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Apex" }, robots: { index: false } };

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/catalogue", label: "Qualifications" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/reviews", label: "Quality reviews" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/content", label: "Site content" },
];

/** Renders admin pages only after the server confirms the admin role. */
async function AdminGate({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin();
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-5 py-8 lg:flex-row">
      <nav aria-label="Admin" className="flex shrink-0 gap-1 overflow-x-auto lg:w-52 lg:flex-col">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-2.5 text-[15px] font-medium text-navy hover:bg-white">
            {n.label}
          </Link>
        ))}
      </nav>
      <main className="flex min-w-0 flex-1 flex-col gap-6">
        <p className="text-sm text-slate">
          Signed in as {viewer.fullName || viewer.email} · {viewer.isSuperAdmin ? "Academic Director (super admin)" : "Administrator"}
        </p>
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="mx-auto w-full max-w-7xl px-5 py-8 text-slate">Loading…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
