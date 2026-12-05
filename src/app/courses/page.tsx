import type { Metadata } from "next";
import { CourseCard } from "@/components/course-card";
import { getCatalogue } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Courses",
  description: "Video courses for CA Zambia papers, organised by level and subject.",
};

export default async function CoursesPage() {
  const catalogue = await getCatalogue();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Courses</h1>
        <p className="max-w-2xl text-base text-slate">Choose your qualification, level and paper.</p>
      </div>

      {catalogue.length === 0 && (
        <p className="rounded-2xl border border-line bg-white p-6 text-slate">
          New courses are being prepared and reviewed. Please check back soon.
        </p>
      )}

      {catalogue.length > 1 && (
        <nav aria-label="Qualifications" className="flex flex-wrap gap-2">
          {catalogue.map((q) => (
            <a key={q.id} href={`#${q.slug}`} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy ring-1 ring-line hover:ring-gold">
              {q.name}
            </a>
          ))}
        </nav>
      )}

      {catalogue.map((q) => (
        <section key={q.id} id={q.slug} aria-labelledby={`q-${q.id}`} className="flex flex-col gap-8">
          <h2 id={`q-${q.id}`} className="text-2xl font-extrabold">{q.name}</h2>
          {q.exam_levels.map((level) => (
            <div key={level.id} className="flex flex-col gap-6">
              <h3 className="text-lg font-bold text-gold-dark">{level.name}</h3>
              {level.subjects.map((subject) => (
                <div key={subject.id} className="flex flex-col gap-3">
                  <h4 className="font-display text-base font-bold text-navy">
                    {subject.code ? `${subject.code} · ` : ""}{subject.name}
                  </h4>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {subject.courses.map((c) => <CourseCard key={c.id} course={c} />)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
