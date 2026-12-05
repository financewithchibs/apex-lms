"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { adminAction, dbErrorMessage, optText, slug, status, uuid } from "@/lib/admin/action";
import { requireAdmin } from "@/lib/auth";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { isAllowedCheckoutUrl } from "@/lib/checkout";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import type { FormState } from "@/components/forms/fields";

const money = z
  .string()
  .trim()
  .regex(/^\d{1,9}(\.\d{1,2})?$/, "Enter an amount like 1200 or 1200.50.")
  .transform((v) => Math.round(Number(v) * 100));
const optDate = z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use a valid date.").transform((v) => v || null);

const courseSchema = z.object({
  id: uuid.optional(),
  subject_id: uuid,
  slug,
  title: z.string().trim().min(1, "Required.").max(160),
  summary: optText(300),
  description: optText(20000),
  outcomes: optText(5000),
  price: money,
  access_days: z.string().trim().regex(/^\d*$/, "Whole days, or leave blank for no expiry.").transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || v > 0, "Must be more than 0."),
  syllabus_version: optText(80),
  technical_ref_date: optDate,
  last_review_on: optDate,
  next_review_on: optDate,
  status,
});

export const saveCourse = adminAction(courseSchema, async ({ id, price, outcomes, syllabus_version, ...v }) => {
  if (v.status === "published") {
    const missing = [
      !syllabus_version && "syllabus version",
      !v.technical_ref_date && "technical reference date",
      !v.last_review_on && "last review date",
      !v.next_review_on && "next review date",
    ].filter(Boolean);
    if (missing.length) {
      return { message: `To publish, the Academic Quality Manual (s.11.3) requires: ${missing.join(", ")}.` };
    }
  }
  const row = {
    ...v,
    price_minor: price,
    currency: "ZMW",
    syllabus_version: syllabus_version || null,
    outcomes: outcomes.split("\n").map((o) => o.trim()).filter(Boolean),
  };
  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("courses").update(row).eq("id", id);
    if (error) return { message: dbErrorMessage(error) };
    updateTag(CATALOGUE_TAG);
    return { ok: true, message: "Course saved." };
  }
  const { data, error } = await supabase.from("courses").insert(row).select("id").single();
  if (error) return { message: dbErrorMessage(error) };
  updateTag(CATALOGUE_TAG);
  redirect(`/admin/courses/${data.id}`);
});

const productSchema = z.object({
  course_id: uuid,
  product_id: uuid.optional(),
  selar_product_code: z.string().trim().min(1, "Required.").max(120),
  checkout_url: z.string().trim().refine(isAllowedCheckoutUrl, "Must be an https:// link on selar.com or selar.co."),
  expected_amount: money,
  active: z.literal("on").optional(),
});

export const saveSelarProduct = adminAction(productSchema, async ({ course_id, product_id, expected_amount, active, ...v }) => {
  const supabase = await createClient();
  const row = { ...v, course_id, expected_amount_minor: expected_amount, currency: "ZMW", active: active === "on" };
  const { error } = product_id
    ? await supabase.from("selar_products").update(row).eq("id", product_id)
    : await supabase.from("selar_products").insert(row);
  if (error) return { message: dbErrorMessage(error) };
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: "Selar product saved. Payments are matched to this course using the product code and amount." };
});

const MAX_THUMB = 2 * 1024 * 1024;
const THUMB_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function uploadThumbnail(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = uuid.safeParse(fd.get("course_id"));
  const file = fd.get("file");
  if (!id.success || !(file instanceof File) || file.size === 0) return { message: "Choose an image to upload." };
  const ext = THUMB_TYPES[file.type];
  if (!ext) return { message: "Use a JPG, PNG or WebP image." };
  if (file.size > MAX_THUMB) return { message: "Images must be 2 MB or smaller." };
  // Check the file signature, not just the declared type.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = Array.from(bytes.slice(0, 12)).map((b) => b.toString(16).padStart(2, "0")).join("");
  const real = sig.startsWith("ffd8ff") ? "jpg" : sig.startsWith("89504e47") ? "png" : sig.startsWith("52494646") && sig.slice(16, 24) === "57454250" ? "webp" : null;
  if (real !== ext) return { message: "That file is not a valid image." };

  const path = `courses/${id.data}/${crypto.randomUUID()}.${ext}`;
  // Service role writes to Storage only after requireAdmin() above.
  const service = createServiceClient();
  const { error: upErr } = await service.storage.from("thumbnails").upload(path, bytes, { contentType: file.type, upsert: false });
  if (upErr) return { message: "Upload failed. Please try again." };
  const supabase = await createClient();
  const { data: old } = await supabase.from("courses").select("thumbnail_path").eq("id", id.data).single();
  const { error } = await supabase.from("courses").update({ thumbnail_path: path }).eq("id", id.data);
  if (error) {
    await service.storage.from("thumbnails").remove([path]);
    return { message: dbErrorMessage(error) };
  }
  if (old?.thumbnail_path) await service.storage.from("thumbnails").remove([old.thumbnail_path]);
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: "Thumbnail updated." };
}

const moduleSchema = z.object({
  course_id: uuid,
  id: uuid.optional(),
  title: z.string().trim().min(1, "Required.").max(160),
  description: optText(2000),
  status,
});

export const saveModule = adminAction(moduleSchema, async ({ id, course_id, ...v }) => {
  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("modules").update(v).eq("id", id);
    if (error) return { message: dbErrorMessage(error) };
  } else {
    const { data: last } = await supabase.from("modules").select("position").eq("course_id", course_id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("modules").insert({ ...v, course_id, position: (last?.position ?? 0) + 1 });
    if (error) return { message: dbErrorMessage(error) };
  }
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: "Module saved." };
});

export const addLesson = adminAction(
  z.object({ module_id: uuid, title: z.string().trim().min(1, "Required.").max(160) }),
  async ({ module_id, title }) => {
    const supabase = await createClient();
    const { data: last } = await supabase.from("lessons").select("position").eq("module_id", module_id).order("position", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase.from("lessons").insert({ module_id, title, position: (last?.position ?? 0) + 1 }).select("id").single();
    if (error) return { message: dbErrorMessage(error) };
    redirect(`/admin/lessons/${data.id}`);
  },
);

export const moveItem = adminAction(
  z.object({ kind: z.enum(["module", "lesson"]), id: uuid, direction: z.enum(["-1", "1"]).transform(Number) }),
  async ({ kind, id, direction }) => {
    const supabase = await createClient();
    const { error } = kind === "module"
      ? await supabase.rpc("move_module", { p_module: id, p_direction: direction })
      : await supabase.rpc("move_lesson", { p_lesson: id, p_direction: direction });
    if (error) return { message: dbErrorMessage(error) };
    updateTag(CATALOGUE_TAG);
    return { ok: true };
  },
);
