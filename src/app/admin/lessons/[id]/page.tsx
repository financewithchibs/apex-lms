import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/forms/inputs";
import { getViewer } from "@/lib/auth";
import { AQM_DIMENSIONS, REJECTION_CONDITIONS, evaluate, type Scores } from "@/lib/aqm/rules";
import { createClient } from "@/lib/supabase/server";
import { DecisionForm, LessonDetailsForm, NewVersionForm, StatusButtons } from "./lesson-forms";
import { ReviewForm } from "./review-form";

const DECISION_STYLE: Record<string, string> = {
  approved: "bg-green-100 text-green-900", rejected: "bg-red-100 text-red-900",
  pending: "bg-amber-100 text-amber-900", further_review: "bg-blue-100 text-blue-900",
};

export default async function LessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: lesson }, viewer] = await Promise.all([
    supabase
      .from("lessons")
      .select("*, modules(title, courses(id, title, syllabus_version)), lesson_reviews(*)")
      .eq("id", id)
      .maybeSingle(),
    getViewer(),
  ]);
  if (!lesson) notFound();
  const reviews = [...lesson.lesson_reviews].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const approvedCurrent = reviews.some((r) => r.version_label === lesson.version_label && r.human_decision === "approved");
  const course = lesson.modules?.courses;

  return (
    <>
      <div className="flex flex-col gap-2">
        {course && <Link href={`/admin/courses/${course.id}`} className="text-sm font-medium text-gold-dark underline">← {course.title} · {lesson.modules?.title}</Link>}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold">{lesson.title}</h1>
          <StatusBadge status={lesson.status} />
          <span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-bold text-white">{lesson.version_label}</span>
        </div>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Publication</h2>
        <p className={`rounded-lg px-4 py-3 text-[15px] ${approvedCurrent ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-900"}`}>
          {approvedCurrent
            ? `${lesson.version_label} has an approved AQM review and can be published.`
            : `${lesson.version_label} has no approved AQM review yet. Publishing is blocked until the Academic Director approves a review that meets the approval rule.`}
        </p>
        <StatusButtons id={lesson.id} status={lesson.status} />
        <p className="text-sm text-slate">Video upload and the lesson player arrive in Phase 4 (Mux).</p>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Lesson details</h2>
        <LessonDetailsForm lesson={lesson} />
        <details className="rounded-lg ring-1 ring-line-soft">
          <summary className="cursor-pointer p-3 text-sm font-semibold text-navy">Start a new version</summary>
          <div className="p-3 pt-0"><NewVersionForm id={lesson.id} current={lesson.version_label} /></div>
        </details>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">AQM reviews</h2>
        {reviews.length === 0 && <p className="text-slate">No reviews recorded yet.</p>}
        <ul className="flex flex-col gap-3">
          {reviews.map((r) => {
            const scores = Object.fromEntries(AQM_DIMENSIONS.map((d) => [d.key, r[d.key]])) as Scores;
            const e = evaluate(scores, r.rejection_conditions, r.production_review_passed);
            const evidence = (r.evidence ?? {}) as Record<string, string>;
            const open = r.human_decision === "pending" || r.human_decision === "further_review";
            return (
              <li key={r.id} className="rounded-xl ring-1 ring-line">
                <details open={open && r.version_label === lesson.version_label}>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4">
                    <span className="font-bold text-navy">{r.version_label}</span>
                    <span className="font-display text-lg font-extrabold">{r.total}/100</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${DECISION_STYLE[r.human_decision]}`}>{r.human_decision.replace("_", " ")}</span>
                    <span className="text-sm text-slate">{e.eligible ? "meets approval rule" : "does not meet approval rule"} · {r.reviewed_on}</span>
                  </summary>
                  <div className="flex flex-col gap-3 border-t border-line-soft p-4 text-[15px]">
                    <table className="w-full text-left">
                      <tbody>
                        {AQM_DIMENSIONS.map((d) => (
                          <tr key={d.key} className="border-b border-line-soft align-top">
                            <td className="py-1.5 pr-3">{d.label}</td>
                            <td className={`py-1.5 pr-3 font-semibold ${r[d.key] < d.min ? "text-red-700" : ""}`}>{r[d.key]}/{d.max}</td>
                            <td className="py-1.5 text-slate">{evidence[d.key] ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {r.rejection_conditions.length > 0 && (
                      <p className="text-red-800"><strong>Rejection conditions:</strong> {r.rejection_conditions.map((c) => REJECTION_CONDITIONS.find((x) => x.code === c)?.label ?? c).join("; ")}</p>
                    )}
                    {r.critical_defects && <p><strong>Critical defects:</strong> {r.critical_defects}</p>}
                    {r.corrective_actions && <p><strong>Corrective actions:</strong> {r.corrective_actions}</p>}
                    {r.unverified_matters && <p><strong>Not yet verified:</strong> {r.unverified_matters}</p>}
                    <p className="text-sm text-slate">
                      Production review {r.production_review_passed ? "completed" : "not completed"}
                      {r.ai_recommendation ? ` · AI recommendation: ${r.ai_recommendation}` : ""}
                      {r.decided_at ? ` · decided ${new Date(r.decided_at).toLocaleString("en-GB")}` : ""}
                    </p>
                    {open && (viewer?.isSuperAdmin ? (
                      <DecisionForm reviewId={r.id} eligible={e.eligible} />
                    ) : (
                      <p className="text-sm text-slate">Awaiting the Academic Director&apos;s decision.</p>
                    ))}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Record a new review for {lesson.version_label}</summary>
          <div className="pt-4">
            <ReviewForm lessonId={lesson.id} versionLabel={lesson.version_label} syllabusVersion={course?.syllabus_version ?? ""} />
          </div>
        </details>
      </section>
    </>
  );
}
