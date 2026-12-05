import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/forms/inputs";
import { formatPrice } from "@/lib/catalogue";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminCourses() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, slug, status, price_minor, currency, next_review_on, subjects(name), modules(lessons(status))")
    .order("title");
  if (error) throw new Error(error.code);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Courses</h1>
        <Link href="/admin/courses/new" className="rounded-lg bg-navy px-5 py-3 font-bold text-white hover:bg-navy-700">New course</Link>
      </div>
      {(data ?? []).length === 0 && <p className="text-slate">No courses yet.</p>}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="bg-ivory text-sm text-slate">
            <tr><th className="p-3">Course</th><th className="p-3">Subject</th><th className="p-3">Price</th><th className="p-3">Lessons published</th><th className="p-3">Status</th><th className="p-3">Next review</th></tr>
          </thead>
          <tbody>
            {(data ?? []).map((c) => {
              const lessons = c.modules.flatMap((m) => m.lessons);
              const overdue = c.next_review_on !== null && c.next_review_on < today;
              return (
                <tr key={c.id} className="border-t border-line-soft">
                  <td className="p-3"><Link href={`/admin/courses/${c.id}`} className="font-semibold text-navy underline">{c.title}</Link></td>
                  <td className="p-3 text-slate">{c.subjects?.name}</td>
                  <td className="p-3">{formatPrice(c.price_minor, c.currency)}</td>
                  <td className="p-3">{lessons.filter((l) => l.status === "published").length} / {lessons.length}</td>
                  <td className="p-3"><StatusBadge status={c.status} /></td>
                  <td className={`p-3 ${overdue ? "font-semibold text-red-700" : "text-slate"}`}>{c.next_review_on ?? "—"}{overdue ? " (overdue)" : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
