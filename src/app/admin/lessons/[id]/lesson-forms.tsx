"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Input, TextArea } from "@/components/forms/inputs";
import { decideReview, saveLesson, setLessonStatus, startNewVersion } from "../actions";

export function LessonDetailsForm({ lesson }: {
  lesson: { id: string; title: string; description: string; syllabus_ref: string | null; duration_seconds: number | null; is_preview: boolean };
}) {
  return (
    <ActionForm action={saveLesson} submitLabel="Save lesson" className="grid gap-4 sm:grid-cols-2">
      {(s) => (
        <>
          <input type="hidden" name="id" value={lesson.id} />
          <div className="sm:col-span-2"><Input label="Title" name="title" defaultValue={lesson.title} required error={s.errors?.title} /></div>
          <Input label="Syllabus reference" name="syllabus_ref" defaultValue={lesson.syllabus_ref ?? ""} error={s.errors?.syllabus_ref} hint="e.g. B2(a)" />
          <Input label="Duration (minutes)" name="duration_minutes" inputMode="numeric" defaultValue={lesson.duration_seconds ? Math.round(lesson.duration_seconds / 60) : ""} error={s.errors?.duration_minutes} />
          <div className="sm:col-span-2"><TextArea label="Description" name="description" rows={3} defaultValue={lesson.description} /></div>
          <label className="flex items-center gap-3 text-[15px] sm:col-span-2">
            <input type="checkbox" name="is_preview" defaultChecked={lesson.is_preview} className="size-5 accent-navy" />
            Free preview (signed-in visitors can watch without buying; owner decision pending)
          </label>
        </>
      )}
    </ActionForm>
  );
}

export function StatusButtons({ id, status }: { id: string; status: string }) {
  const publishing = status !== "published";
  // One form instance, so its result message survives the status change.
  return (
    <ActionForm
      action={setLessonStatus}
      submitLabel={publishing ? "Publish lesson" : "Unpublish (back to draft)"}
      pendingLabel={publishing ? "Publishing…" : "Saving…"}
      confirm={publishing ? undefined : "Students will lose access to this lesson until it is published again. Continue?"}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={publishing ? "published" : "draft"} />
    </ActionForm>
  );
}

export function NewVersionForm({ id, current }: { id: string; current: string }) {
  return (
    <ActionForm action={startNewVersion} submitLabel="Start new version"
      confirm={`Start a new version after ${current}? The lesson returns to draft and is hidden from students until the new version is approved and published.`}
      className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-navy">
        Type of change (AQM s.11.2)
        <select name="kind" className="min-h-11 rounded-lg border border-line px-3 text-base font-normal">
          <option value="minor">Minor correction or improvement (e.g. V1.0 → V1.1)</option>
          <option value="major">Significant revision (e.g. V1.1 → V2.0)</option>
        </select>
      </label>
    </ActionForm>
  );
}

export function DecisionForm({ reviewId, eligible }: { reviewId: string; eligible: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      {eligible && (
        <ActionForm action={decideReview} submitLabel="Approve" confirm="Approve this lesson version for publication?">
          <input type="hidden" name="review_id" value={reviewId} /><input type="hidden" name="decision" value="approved" />
        </ActionForm>
      )}
      <ActionForm action={decideReview} submitLabel="Request further review">
        <input type="hidden" name="review_id" value={reviewId} /><input type="hidden" name="decision" value="further_review" />
      </ActionForm>
      <ActionForm action={decideReview} submitLabel="Reject" confirm="Reject this review? Decided reviews cannot be changed.">
        <input type="hidden" name="review_id" value={reviewId} /><input type="hidden" name="decision" value="rejected" />
      </ActionForm>
    </div>
  );
}
