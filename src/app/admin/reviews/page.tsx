import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quality reviews" };

export default async function ReviewsPage() {
  const supabase = await createClient();
  const [{ data: pending }, { data: drafts }] = await Promise.all([
    supabase
      .from("lesson_reviews")
      .select("id, version_label, total, human_decision, reviewed_on, lessons(id, title, version_label, modules(courses(title)))")
      .in("human_decision", ["pending", "further_review"])
      .order("created_at"),
    supabase
      .from("lessons")
      .select("id, title, version_label, lesson_reviews(version_label), modules(courses(title))")
      .eq("status", "draft")
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);
  const unreviewed = (drafts ?? []).filter((l) => !l.lesson_reviews.some((r) => r.version_label === l.version_label));
  return (
    <>
      <h1 className="text-3xl font-extrabold">Quality reviews</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Awaiting the Academic Director ({pending?.length ?? 0})</h2>
        {(pending ?? []).length === 0 && <p className="text-slate">Nothing waiting.</p>}
        <ul className="flex flex-col gap-2">
          {(pending ?? []).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white p-3">
              <Link href={`/admin/lessons/${r.lessons?.id}`} className="font-semibold text-navy underline">
                {r.lessons?.modules?.courses?.title} · {r.lessons?.title}
              </Link>
              <span className="text-sm text-slate">
                {r.version_label}{r.version_label !== r.lessons?.version_label ? " (superseded)" : ""} · {r.total}/100 · {r.human_decision.replace("_", " ")} · {r.reviewed_on}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Draft lessons with no review for their current version ({unreviewed.length})</h2>
        <ul className="flex flex-col gap-2">
          {unreviewed.map((l) => (
            <li key={l.id} className="rounded-xl border border-line bg-white p-3">
              <Link href={`/admin/lessons/${l.id}`} className="font-semibold text-navy underline">{l.modules?.courses?.title} · {l.title}</Link>
              <span className="ml-2 text-sm text-slate">{l.version_label}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
