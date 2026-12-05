"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Input, Select, STATUS_OPTIONS, TextArea } from "@/components/forms/inputs";
import { saveAnnouncement, saveFaq, savePage } from "./actions";

type Faq = { id: string; question: string; answer: string; position: number; status: string };

export function FaqForm({ faq }: { faq?: Faq }) {
  return (
    <ActionForm action={saveFaq} resetOnSuccess={!faq} submitLabel={faq ? "Save FAQ" : "Add FAQ"} className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem]">
      {(s) => (
        <>
          {faq && <input type="hidden" name="id" value={faq.id} />}
          <Input label="Question" name="question" defaultValue={faq?.question} required error={s.errors?.question} />
          <Input label="Order" name="position" type="number" min={0} defaultValue={faq?.position ?? 0} />
          <Select label="Status" name="status" defaultValue={faq?.status ?? "draft"} options={STATUS_OPTIONS.slice(0, 2)} />
          <div className="sm:col-span-3"><TextArea label="Answer" name="answer" rows={3} defaultValue={faq?.answer} error={s.errors?.answer} /></div>
          {faq && (
            <label className="flex items-center gap-2 text-sm text-red-800 sm:col-span-3">
              <input type="checkbox" name="delete" className="size-4 accent-red-700" /> Delete this FAQ when saving
            </label>
          )}
        </>
      )}
    </ActionForm>
  );
}

type Page = { key: string; title: string; body: string; status: string };

export function PageForm({ page, fixedKey }: { page?: Page; fixedKey?: string }) {
  const key = page?.key ?? fixedKey;
  return (
    <ActionForm action={savePage} submitLabel="Save page" className="grid gap-3 sm:grid-cols-2">
      {(s) => (
        <>
          {key ? <input type="hidden" name="key" value={key} /> : (
            <Input label="Page key" name="key" placeholder="legal.cookies" required error={s.errors?.key} />
          )}
          <Input label="Title" name="title" defaultValue={page?.title} required error={s.errors?.title} />
          <Select label="Status" name="status" defaultValue={page?.status ?? "draft"} options={STATUS_OPTIONS.slice(0, 2)} />
          <div className="sm:col-span-2">
            <TextArea label="Text" name="body" rows={12} defaultValue={page?.body} error={s.errors?.body}
              hint="Plain text. Blank lines separate paragraphs. Have legal pages reviewed by a qualified adviser before publishing." />
          </div>
        </>
      )}
    </ActionForm>
  );
}

type Announcement = { id: string; course_id: string | null; title: string; body: string; status: string };

export function AnnouncementForm({ item, courses }: { item?: Announcement; courses: { value: string; label: string }[] }) {
  return (
    <ActionForm action={saveAnnouncement} resetOnSuccess={!item} submitLabel={item ? "Save announcement" : "Add announcement"} className="grid gap-3 sm:grid-cols-2">
      {(s) => (
        <>
          {item && <input type="hidden" name="id" value={item.id} />}
          <Input label="Title" name="title" defaultValue={item?.title} required error={s.errors?.title} />
          <Select label="Audience" name="course_id" defaultValue={item?.course_id ?? ""}
            options={[{ value: "", label: "All signed-in students" }, ...courses.map((c) => ({ value: c.value, label: `Students of ${c.label}` }))]} />
          <div className="sm:col-span-2"><TextArea label="Message" name="body" rows={3} defaultValue={item?.body} /></div>
          <Select label="Status" name="status" defaultValue={item?.status ?? "draft"} options={STATUS_OPTIONS.slice(0, 2)} />
          {item && (
            <label className="flex items-center gap-2 text-sm text-red-800">
              <input type="checkbox" name="delete" className="size-4 accent-red-700" /> Delete when saving
            </label>
          )}
        </>
      )}
    </ActionForm>
  );
}
