import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminOverview() {
  const supabase = await createClient();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [courses, published, students, activeEnrol, pendingReviews, openCases, draftLessons] = await Promise.all([
    count(supabase.from("courses").select("id", { count: "exact", head: true })),
    count(supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "published")),
    count(supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "student")),
    count(supabase.from("enrolments").select("id", { count: "exact", head: true }).eq("status", "active")),
    count(supabase.from("lesson_reviews").select("id", { count: "exact", head: true }).in("human_decision", ["pending", "further_review"])),
    count(supabase.from("reconciliation_cases").select("id", { count: "exact", head: true }).eq("status", "open")),
    count(supabase.from("lessons").select("id", { count: "exact", head: true }).eq("status", "draft")),
  ]);
  const tiles = [
    { label: "Courses (published)", value: `${courses} (${published})`, href: "/admin/courses" },
    { label: "Students", value: students, href: "/admin/students" },
    { label: "Active enrolments", value: activeEnrol, href: "/admin/students" },
    { label: "Reviews awaiting decision", value: pendingReviews, href: "/admin/reviews" },
    { label: "Draft lessons", value: draftLessons, href: "/admin/courses" },
    { label: "Payments needing review", value: openCases, href: null },
  ];
  return (
    <>
      <h1 className="text-3xl font-extrabold">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => {
          const body = (
            <>
              <span className="text-sm text-slate">{t.label}</span>
              <span className="font-display text-3xl font-extrabold text-navy">{t.value}</span>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-5 hover:border-gold">{body}</Link>
          ) : (
            <div key={t.label} className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-5">
              {body}
              <span className="text-xs text-slate">Payment reconciliation screens arrive with the Selar integration (Phase 4).</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
