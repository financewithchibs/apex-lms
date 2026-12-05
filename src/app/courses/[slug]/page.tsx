import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CourseThumb } from "@/components/course-card";
import { formatAccess, formatPrice, getCourseBySlug } from "@/lib/catalogue";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { startCheckout } from "@/app/checkout/actions";

type Course = NonNullable<Awaited<ReturnType<typeof getCourseBySlug>>>;

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  return course ? { title: course.title, description: course.summary || undefined } : { title: "Course not found" };
}

function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

async function PurchasePanel({ course, notice }: { course: Course; notice: Promise<string | undefined> }) {
  const [viewer, checkoutNotice] = await Promise.all([getViewer(), notice]);
  const nextPath = `/courses/${course.slug}`;
  let action: React.ReactNode;

  if (!viewer) {
    action = course.productId ? (
      <div className="flex flex-col gap-2">
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="min-h-12 rounded-lg bg-navy px-6 py-3.5 text-center font-bold text-white hover:bg-navy-700">
          Log in to buy
        </Link>
        <Link href="/register" className="text-center text-[15px] font-medium text-navy underline">New here? Create an account</Link>
      </div>
    ) : null;
  } else {
    const supabase = await createClient();
    const { data: hasAccess } = await supabase.rpc("can_access_course", { p_course: course.id });
    if (hasAccess) {
      action = (
        <Link href="/dashboard" className="min-h-12 rounded-lg bg-navy px-6 py-3.5 text-center font-bold text-white hover:bg-navy-700">
          You have access · Go to my dashboard
        </Link>
      );
    } else if (course.productId) {
      action = (
        <form action={startCheckout} className="flex flex-col gap-3">
          <input type="hidden" name="productId" value={course.productId} />
          <input type="hidden" name="courseSlug" value={course.slug} />
          <button type="submit" className="min-h-12 rounded-lg bg-gold px-6 font-bold text-navy hover:bg-gold-light">
            Buy on Selar
          </button>
          <p className="text-sm leading-relaxed text-slate">
            Pay on Selar using <strong className="text-navy">{viewer.email}</strong>. Your course appears on your dashboard once
            Selar confirms the payment to us. This is usually within minutes; returning from Selar does not by itself unlock the course.
          </p>
        </form>
      );
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {checkoutNotice === "unavailable" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">This course is not available for purchase right now.</p>
      )}
      {checkoutNotice === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">We could not start checkout. Please try again.</p>
      )}
      {action ?? <p className="text-[15px] text-slate">Enrolment for this course is not open yet.</p>}
    </div>
  );
}

async function CourseView({ params, searchParams }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  const notice = searchParams.then((sp) => (typeof sp.checkout === "string" ? sp.checkout : undefined));
  const level = course.subjects?.exam_levels;
  const crumbs = [level?.qualifications?.name, level?.name, course.subjects?.name].filter(Boolean).join(" · ");
  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 py-10">
      <div className="flex flex-wrap gap-10">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
          <Link href="/courses" className="text-sm font-medium text-gold-dark underline">← All courses</Link>
          {crumbs && <p className="text-sm font-semibold tracking-wide text-slate">{crumbs}</p>}
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{course.title}</h1>
          {course.summary && <p className="text-lg leading-relaxed text-slate">{course.summary}</p>}
          <p className="text-[15px] text-slate">
            {course.modules.length} modules · {lessonCount} lessons
            {course.syllabus_version ? ` · Syllabus ${course.syllabus_version}` : ""}
          </p>
        </div>
        <aside className="flex flex-[1_1_320px] flex-col gap-4 self-start rounded-2xl border border-line bg-white p-5">
          <CourseThumb path={course.thumbnail_path} title={course.title} />
          <p className="font-display text-2xl font-extrabold text-navy">{formatPrice(course.price_minor, course.currency)}</p>
          <p className="text-[15px] text-slate">{formatAccess(course.access_days)}</p>
          <Suspense fallback={<p className="text-slate">Checking your access…</p>}>
            <PurchasePanel course={course} notice={notice} />
          </Suspense>
        </aside>
      </div>

      {course.outcomes.length > 0 && (
        <section aria-labelledby="outcomes" className="flex flex-col gap-3">
          <h2 id="outcomes" className="text-2xl font-bold">What you will be able to do</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {course.outcomes.map((o, i) => (
              <li key={i} className="flex gap-3 rounded-lg bg-white p-3 text-[15px] ring-1 ring-line">
                <span aria-hidden="true" className="font-bold text-gold-dark">✓</span>{o}
              </li>
            ))}
          </ul>
        </section>
      )}

      {course.description && (
        <section aria-labelledby="about" className="flex flex-col gap-3">
          <h2 id="about" className="text-2xl font-bold">About this course</h2>
          <div className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-ink">{course.description}</div>
        </section>
      )}

      <section aria-labelledby="curriculum" className="flex flex-col gap-3">
        <h2 id="curriculum" className="text-2xl font-bold">Curriculum</h2>
        {course.modules.length === 0 && <p className="text-slate">The curriculum is being finalised.</p>}
        <ol className="flex flex-col gap-3">
          {course.modules.map((m, i) => (
            <li key={m.id} className="rounded-2xl border border-line bg-white">
              <details open={i === 0}>
                <summary className="flex cursor-pointer flex-wrap justify-between gap-2 p-4 font-semibold text-navy">
                  <span>Module {i + 1}: {m.title}</span>
                  <span className="text-sm font-normal text-slate">{m.lessons.length} lesson{m.lessons.length === 1 ? "" : "s"}</span>
                </summary>
                <ol className="flex flex-col border-t border-line-soft">
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3 text-[15px] last:border-0">
                      <span>{l.title}</span>
                      <span className="flex items-center gap-3 text-sm text-slate">
                        {l.is_preview && <span className="rounded-full bg-gold-light/40 px-2.5 py-0.5 font-semibold text-navy">Free preview</span>}
                        {formatDuration(l.duration_seconds)}
                      </span>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

export default function CoursePage(props: PageProps<"/courses/[slug]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 text-slate">Loading course…</main>}>
      <CourseView {...props} />
    </Suspense>
  );
}
