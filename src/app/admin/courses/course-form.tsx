"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Input, Select, STATUS_OPTIONS, TextArea } from "@/components/forms/inputs";
import { saveCourse } from "./actions";

export type CourseValues = {
  id: string; subject_id: string; slug: string; title: string; summary: string; description: string;
  outcomes: string[]; price_minor: number; access_days: number | null; syllabus_version: string | null;
  technical_ref_date: string | null; last_review_on: string | null; next_review_on: string | null; status: string;
};

export function CourseForm({ values, subjects }: { values?: CourseValues; subjects: { value: string; label: string }[] }) {
  return (
    <ActionForm action={saveCourse} submitLabel={values ? "Save course" : "Create course"} className="grid gap-4 sm:grid-cols-2">
      {(s) => {
        const e = s.errors ?? {};
        return (
          <>
            {values && <input type="hidden" name="id" value={values.id} />}
            <div className="sm:col-span-2"><Input label="Title" name="title" defaultValue={values?.title} required error={e.title} /></div>
            <Select label="Subject" name="subject_id" defaultValue={values?.subject_id} options={subjects} />
            <Input label="URL slug" name="slug" defaultValue={values?.slug} required error={e.slug} hint="Appears in the address: /courses/your-slug" />
            <Input label="Price (ZMW)" name="price" inputMode="decimal" defaultValue={values ? (values.price_minor / 100).toFixed(2) : ""} required error={e.price} />
            <Input label="Access period (days)" name="access_days" inputMode="numeric" defaultValue={values?.access_days ?? ""} error={e.access_days} hint="Leave blank for no expiry (owner decision pending)." />
            <div className="sm:col-span-2"><TextArea label="Summary (max 300 characters)" name="summary" rows={2} maxLength={300} defaultValue={values?.summary} error={e.summary} /></div>
            <div className="sm:col-span-2"><TextArea label="Description" name="description" rows={6} defaultValue={values?.description} error={e.description} /></div>
            <div className="sm:col-span-2"><TextArea label="Learning outcomes (one per line)" name="outcomes" rows={4} defaultValue={values?.outcomes.join("\n")} error={e.outcomes} /></div>
            <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:col-span-2 sm:grid-cols-2">
              <legend className="px-1 text-sm font-bold text-navy">Course currency (AQM s.11.3, required to publish)</legend>
              <Input label="Syllabus version" name="syllabus_version" defaultValue={values?.syllabus_version ?? ""} error={e.syllabus_version} />
              <Input label="Technical reference date" name="technical_ref_date" type="date" defaultValue={values?.technical_ref_date ?? ""} error={e.technical_ref_date} />
              <Input label="Last academic review" name="last_review_on" type="date" defaultValue={values?.last_review_on ?? ""} error={e.last_review_on} />
              <Input label="Next scheduled review" name="next_review_on" type="date" defaultValue={values?.next_review_on ?? ""} error={e.next_review_on} />
            </fieldset>
            <Select label="Status" name="status" defaultValue={values?.status ?? "draft"} options={STATUS_OPTIONS} />
          </>
        );
      }}
    </ActionForm>
  );
}
