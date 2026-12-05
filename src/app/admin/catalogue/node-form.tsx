"use client";

import { ActionForm } from "@/components/forms/action-form";
import { Input, Select, STATUS_OPTIONS, TextArea } from "@/components/forms/inputs";
import type { FormState } from "@/components/forms/fields";

type Values = { id?: string; slug?: string; name?: string; description?: string; sort_order?: number; status?: string; code?: string | null };

export function NodeForm({
  action,
  values = {},
  parent,
  withCode = false,
  submitLabel,
}: {
  action: (p: FormState, fd: FormData) => Promise<FormState>;
  values?: Values;
  parent?: { name: string; value: string };
  withCode?: boolean;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} resetOnSuccess={!values.id} submitLabel={submitLabel} className="grid gap-3 sm:grid-cols-2">
      {(s) => (
        <>
          {values.id && <input type="hidden" name="id" value={values.id} />}
          {parent && <input type="hidden" name={parent.name} value={parent.value} />}
          <Input label="Name" name="name" defaultValue={values.name} required error={s.errors?.name} />
          <Input label="URL slug" name="slug" defaultValue={values.slug} required error={s.errors?.slug} hint="e.g. ca-zambia" />
          {withCode && <Input label="Paper code (optional)" name="code" defaultValue={values.code ?? ""} error={s.errors?.code} />}
          <Input label="Sort order" name="sort_order" type="number" min={0} defaultValue={values.sort_order ?? 0} error={s.errors?.sort_order} />
          <Select label="Status" name="status" defaultValue={values.status ?? "draft"} options={STATUS_OPTIONS} />
          <div className="sm:col-span-2">
            <TextArea label="Description" name="description" defaultValue={values.description} rows={2} error={s.errors?.description} />
          </div>
        </>
      )}
    </ActionForm>
  );
}
