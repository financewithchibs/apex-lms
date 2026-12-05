"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/forms/action-form";
import { Input, Select, STATUS_OPTIONS, TextArea } from "@/components/forms/inputs";
import type { FormState } from "@/components/forms/fields";
import { addLesson, moveItem, saveModule, saveSelarProduct, uploadThumbnail } from "../actions";

export function ThumbnailForm({ courseId }: { courseId: string }) {
  return (
    <ActionForm action={uploadThumbnail} submitLabel="Upload thumbnail" pendingLabel="Uploading…">
      <input type="hidden" name="course_id" value={courseId} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold text-navy">
        Image (JPG, PNG or WebP, max 2 MB, 16:9 recommended)
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" className="text-base font-normal" />
      </label>
    </ActionForm>
  );
}

type Product = { id: string; selar_product_code: string; checkout_url: string; expected_amount_minor: number; active: boolean } | null;

export function SelarProductForm({ courseId, product, coursePriceMinor }: { courseId: string; product: Product; coursePriceMinor: number }) {
  return (
    <ActionForm action={saveSelarProduct} submitLabel="Save Selar product" className="grid gap-4 sm:grid-cols-2">
      {(s) => (
        <>
          <input type="hidden" name="course_id" value={courseId} />
          {product && <input type="hidden" name="product_id" value={product.id} />}
          <Input label="Selar product code" name="selar_product_code" defaultValue={product?.selar_product_code} required error={s.errors?.selar_product_code} hint="As shown in your Selar dashboard." />
          <Input label="Expected amount (ZMW)" name="expected_amount" inputMode="decimal" defaultValue={((product?.expected_amount_minor ?? coursePriceMinor) / 100).toFixed(2)} required error={s.errors?.expected_amount} hint="Payments for a different amount go to manual review." />
          <div className="sm:col-span-2">
            <Input label="Selar checkout link" name="checkout_url" type="url" defaultValue={product?.checkout_url} required error={s.errors?.checkout_url} placeholder="https://selar.com/…" />
          </div>
          <label className="flex items-center gap-3 text-[15px]">
            <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="size-5 accent-navy" />
            Accept purchases for this course
          </label>
        </>
      )}
    </ActionForm>
  );
}

export function ModuleForm({ courseId, module }: { courseId: string; module?: { id: string; title: string; description: string; status: string } }) {
  return (
    <ActionForm action={saveModule} resetOnSuccess={!module} submitLabel={module ? "Save module" : "Add module"} className="grid gap-3 sm:grid-cols-2">
      {(s) => (
        <>
          <input type="hidden" name="course_id" value={courseId} />
          {module && <input type="hidden" name="id" value={module.id} />}
          <Input label="Module title" name="title" defaultValue={module?.title} required error={s.errors?.title} />
          <Select label="Status" name="status" defaultValue={module?.status ?? "draft"} options={STATUS_OPTIONS} />
          <div className="sm:col-span-2"><TextArea label="Description" name="description" rows={2} defaultValue={module?.description} /></div>
        </>
      )}
    </ActionForm>
  );
}

export function AddLessonForm({ moduleId }: { moduleId: string }) {
  return (
    <ActionForm action={addLesson} resetOnSuccess submitLabel="Add lesson" className="flex flex-wrap items-end gap-3">
      {(s) => (
        <>
          <input type="hidden" name="module_id" value={moduleId} />
          <div className="min-w-60 flex-1"><Input label="New lesson title" name="title" required error={s.errors?.title} /></div>
        </>
      )}
    </ActionForm>
  );
}

export function MoveButtons({ kind, id, label }: { kind: "module" | "lesson"; id: string; label: string }) {
  const [state, action, pending] = useActionState(moveItem, {} as FormState);
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button name="direction" value="-1" disabled={pending} aria-label={`Move ${label} up`} className="rounded px-2 py-1 text-navy ring-1 ring-line hover:bg-ivory disabled:opacity-50">↑</button>
      <button name="direction" value="1" disabled={pending} aria-label={`Move ${label} down`} className="rounded px-2 py-1 text-navy ring-1 ring-line hover:bg-ivory disabled:opacity-50">↓</button>
      {state.message && !state.ok && <span role="alert" className="text-xs text-red-700">{state.message}</span>}
    </form>
  );
}
