import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My dashboard" };

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const SOURCE_LABEL: Record<string, string> = { paid: "Paid", complimentary: "Complimentary access", manual: "Access granted by Apex", bundle: "Bundle" };

async function Dashboard() {
  const viewer = await requireViewer("/dashboard");
  const supabase = await createClient();
  const now = new Date();
  const [{ data: enrolments }, { data: progress }, { data: attempts }, { data: announcements }] = await Promise.all([
    supabase
      .from("enrolments")
      .select("id, source, status, ends_at, starts_at, courses(id, slug, title)")
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: false }),
    supabase.from("my_course_progress").select("*"),
    supabase
      .from("assessment_attempts")
      .select("id, score_marks, max_marks, passed, submitted_at, assessments(title)")
      .eq("user_id", viewer.id)
      .neq("status", "in_progress")
      .order("submitted_at", { ascending: false })
      .limit(5),
    supabase.from("announcements").select("id, title, body, published_at, courses(title)").eq("status", "published")
      .order("published_at", { ascending: false }).limit(3),
  ]);

  const progressBy = new Map((progress ?? []).map((p) => [p.course_id, p]));
  const isActive = (e: { status: string; ends_at: string | null }) => e.status === "active" && (!e.ends_at || new Date(e.ends_at) > now);
  const active = (enrolments ?? []).filter(isActive);
  const past = (enrolments ?? []).filter((e) => !isActive(e));
  const expiringSoon = active.filter((e) => e.ends_at && new Date(e.ends_at).getTime() - now.getTime() < 30 * 864e5);
  const firstName = viewer.fullName.split(" ")[0] || "there";

  return (
    <>
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Welcome back, {firstName}</h1>
        <p className="mt-1 text-base text-slate">
          {active.length === 0 ? "You are not enrolled in a course yet." : `You have access to ${active.length} course${active.length === 1 ? "" : "s"}.`}
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-8">
        <section aria-labelledby="mycourses" className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <h2 id="mycourses" className="text-2xl font-bold">My courses</h2>
          {active.length === 0 && (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-5">
              <p className="text-[15px] text-slate">
                Paid on Selar already? Your course appears here as soon as Selar confirms the payment to us. If you paid with a
                different email address from <strong className="text-navy">{viewer.email}</strong>, contact Apex support with your Selar receipt.
              </p>
              <Link href="/courses" className="rounded-lg bg-navy px-5 py-3 font-bold text-white hover:bg-navy-700">Browse courses</Link>
            </div>
          )}
          {active.map((e) => {
            const p = e.courses ? progressBy.get(e.courses.id) : undefined;
            const total = p?.total_lessons ?? 0;
            const done = p?.completed_lessons ?? 0;
            const pct = total ? Math.round((100 * done) / total) : 0;
            return (
              <div key={e.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link href={`/courses/${e.courses?.slug}`} className="font-display text-lg font-bold text-navy underline">{e.courses?.title}</Link>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pct === 100 ? "bg-green-100 text-green-900" : "bg-indigo-50 text-indigo-900"}`}>
                    {pct === 100 ? "Completed" : done > 0 ? "In progress" : "Not started"}
                  </span>
                </div>
                <p className="text-sm text-slate">
                  {SOURCE_LABEL[e.source]} · {done} of {total} lessons complete · {e.ends_at ? `access until ${fmtDate(e.ends_at)}` : "no expiry"}
                </p>
                <div className="flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded bg-line-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${e.courses?.title} progress`}>
                    <div className={`h-full ${pct === 100 ? "bg-green-700" : "bg-gold"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-10 text-right text-sm font-semibold text-navy">{pct}%</span>
                </div>
              </div>
            );
          })}
          {past.length > 0 && (
            <details className="rounded-2xl border border-line bg-white p-4">
              <summary className="cursor-pointer font-semibold text-navy">Past courses ({past.length})</summary>
              <ul className="mt-3 flex flex-col gap-2 text-[15px]">
                {past.map((e) => (
                  <li key={e.id}>
                    {e.courses?.title} · {e.status === "active" ? "expired" : e.status}
                    {e.ends_at ? ` · ended ${fmtDate(e.ends_at)}` : ""} ·{" "}
                    <Link href={`/courses/${e.courses?.slug}`} className="underline">Renew</Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <aside className="flex flex-[1_1_300px] flex-col gap-6">
          {expiringSoon.length > 0 && (
            <section aria-labelledby="exp" className="flex flex-col gap-2 rounded-2xl border border-gold-light bg-[#FBF5E6] p-5 text-[#5B4512]">
              <h2 id="exp" className="text-base font-bold" style={{ color: "#5B4512" }}>Access ending soon</h2>
              {expiringSoon.map((e) => <p key={e.id} className="text-sm">{e.courses?.title}: until {fmtDate(e.ends_at!)}</p>)}
            </section>
          )}
          <section aria-labelledby="res" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-5">
            <h2 id="res" className="text-lg font-bold">Recent results</h2>
            {(attempts ?? []).length === 0 ? <p className="text-sm text-slate">Your quiz and test results will appear here.</p> : (
              (attempts ?? []).map((a) => (
                <div key={a.id} className="flex justify-between gap-3 border-b border-line-soft py-2 text-[15px] last:border-0">
                  <span>{a.assessments?.title}</span>
                  <span className={`font-bold ${a.passed ? "text-green-800" : "text-amber-700"}`}>{a.score_marks} / {a.max_marks}{a.passed ? "" : " · retake"}</span>
                </div>
              ))
            )}
          </section>
          <section aria-labelledby="ann" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
            <h2 id="ann" className="text-lg font-bold">Announcements</h2>
            {(announcements ?? []).length === 0 ? <p className="text-sm text-slate">No announcements right now.</p> : (
              (announcements ?? []).map((a) => (
                <div key={a.id} className="flex flex-col gap-1">
                  <p className="text-[15px]"><strong className="text-navy">{a.title}</strong>{a.body ? ` ${a.body}` : ""}</p>
                  <p className="text-xs text-slate">{a.published_at ? fmtDate(a.published_at) : ""}{a.courses?.title ? ` · ${a.courses.title}` : ""}</p>
                </div>
              ))
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 py-10">
      <Suspense fallback={<p className="text-slate">Loading your dashboard…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
