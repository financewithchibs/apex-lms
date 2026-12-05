import Link from "next/link";
import { CourseForm } from "../course-form";
import { subjectOptions } from "../subject-options";

export default async function NewCoursePage() {
  const subjects = await subjectOptions();
  return (
    <>
      <h1 className="text-3xl font-extrabold">New course</h1>
      {subjects.length === 0 ? (
        <p className="text-slate">Add a qualification, level and subject first on the <Link href="/admin/catalogue" className="underline">Qualifications</Link> page.</p>
      ) : (
        <div className="rounded-2xl border border-line bg-white p-5"><CourseForm subjects={subjects} /></div>
      )}
    </>
  );
}
