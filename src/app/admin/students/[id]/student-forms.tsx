"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Input, Select } from "@/components/forms/inputs";
import { grantAccess, revokeAccess, setStatus } from "../actions";

export function GrantForm({ userId, courses }: { userId: string; courses: { value: string; label: string }[] }) {
  return (
    <ActionForm action={grantAccess} submitLabel="Grant access" className="grid gap-3 sm:grid-cols-2">
      {(s) => (
        <>
          <input type="hidden" name="user_id" value={userId} />
          <Select label="Course" name="course_id" options={courses} />
          <Select label="Type" name="source" options={[
            { value: "complimentary", label: "Complimentary (scholarship, staff, partner)" },
            { value: "manual", label: "Manual (payment confirmed outside the system)" },
          ]} />
          <Input label="Reason (required, kept in audit log)" name="reason" required error={s.errors?.reason} />
          <Input label="Access days (blank = course default)" name="days" inputMode="numeric" error={s.errors?.days} />
        </>
      )}
    </ActionForm>
  );
}

export function RevokeForm({ enrolmentId }: { enrolmentId: string }) {
  return (
    <ActionForm action={revokeAccess} submitLabel="Revoke" confirm="Revoke this student's access to the course?" className="flex flex-wrap items-end gap-2">
      {(s) => (
        <>
          <input type="hidden" name="enrolment_id" value={enrolmentId} />
          <div className="min-w-48 flex-1"><Input label="Reason" name="reason" required error={s.errors?.reason} /></div>
        </>
      )}
    </ActionForm>
  );
}

export function StatusForm({ userId, status }: { userId: string; status: string }) {
  const next = status === "active" ? "suspended" : "active";
  return (
    <ActionForm action={setStatus} submitLabel={next === "suspended" ? "Suspend account" : "Reactivate account"}
      confirm={next === "suspended" ? "Suspend this account? All course access stops immediately." : undefined}>
      <input type="hidden" name="user_id" value={userId} />
      <input type="hidden" name="status" value={next} />
    </ActionForm>
  );
}
