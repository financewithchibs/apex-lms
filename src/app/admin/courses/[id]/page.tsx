import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseThumb } from "@/components/course-card";
import { StatusBadge } from "@/components/forms/inputs";
import { createClient } from "@/lib/supabase/server";
import { CourseForm } from "../course-form";
import { subjectOptions } from "../subject-options";
import { AddLessonForm, ModuleForm, MoveButtons, SelarProductForm, ThumbnailForm } from "./editor-forms";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default async function CourseEditor({ params }: PageProps<"/admin/courses/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: course }, subjects] = await Promise.all([
    supabase
      .from("courses")
      .select("*, modules(*, lessons(id, title, position, status, version_label, is_preview)), selar_products(*)")
      .eq("id", id)
      .maybeSingle(),
    subjectOptions(),
  ]);
  if (!course) notFound();
  const modules = [...course.modules].sort((a, b) => a.position - b.position);
  const outcomes = Array.isArray(course.outcomes) ? course.outcomes.filter((o): o is string => typeof o === "string") : [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">{course.title}</h1>
        <StatusBadge status={course.status} />
        {course.status === "published" && (
          <Link href={`/courses/${course.slug}`} className="text-sm font-medium text-gold-dark underline">View public page</Link>
        )}
      </div>

      <Section title="Course details">
        <CourseForm values={{ ...course, outcomes }} subjects={subjects} />
      </Section>

      <Section title="Thumbnail">
        <div className="max-w-sm"><CourseThumb path={course.thumbnail_path} title={course.title} /></div>
        <ThumbnailForm courseId={course.id} />
      </Section>

      <Section title="Selar product">
        <p className="text-[15px] text-slate">
          Students are sent to this Selar checkout. Access is granted only when Selar&apos;s payment notification is verified by the
          server (Phase 4), never when a student returns from Selar.
        </p>
        <SelarProductForm courseId={course.id} product={course.selar_products[0] ?? null} coursePriceMinor={course.price_minor} />
      </Section>

      <Section title="Modules and lessons">
        <p className="text-[15px] text-slate">
          Lessons are published from their own page, and only after the Academic Director approves an AQM review for the lesson&apos;s current version.
        </p>
        {modules.length === 0 && <p className="text-slate">No modules yet.</p>}
        <ol className="flex flex-col gap-4">
          {modules.map((m, i) => (
            <li key={m.id} className="flex flex-col gap-3 rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-lg font-bold">Module {i + 1}: {m.title}</h3>
                <StatusBadge status={m.status} />
                <MoveButtons kind="module" id={m.id} label={m.title} />
              </div>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-navy">Edit module</summary>
                <div className="pt-3"><ModuleForm courseId={course.id} module={m} /></div>
              </details>
              <ol className="flex flex-col divide-y divide-line-soft rounded-lg ring-1 ring-line-soft">
                {[...m.lessons].sort((a, b) => a.position - b.position).map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                    <Link href={`/admin/lessons/${l.id}`} className="font-medium text-navy underline">{l.title}</Link>
                    <span className="flex flex-wrap items-center gap-2 text-sm text-slate">
                      {l.version_label}
                      {l.is_preview && <span className="rounded-full bg-gold-light/40 px-2 py-0.5 text-xs font-semibold text-navy">Preview</span>}
                      <StatusBadge status={l.status} />
                      <MoveButtons kind="lesson" id={l.id} label={l.title} />
                    </span>
                  </li>
                ))}
              </ol>
              <AddLessonForm moduleId={m.id} />
            </li>
          ))}
        </ol>
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Add module</summary>
          <div className="pt-3"><ModuleForm courseId={course.id} /></div>
        </details>
      </Section>
    </>
  );
}
