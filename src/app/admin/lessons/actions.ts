"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminAction, dbErrorMessage, optText, status, uuid } from "@/lib/admin/action";
import { AQM_DIMENSIONS, REJECTION_CONDITIONS, evaluate, nextVersion } from "@/lib/aqm/rules";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { createClient } from "@/lib/supabase/server";

export const saveLesson = adminAction(
  z.object({
    id: uuid,
    title: z.string().trim().min(1, "Required.").max(160),
    description: optText(5000),
    syllabus_ref: optText(200),
    duration_minutes: z.string().trim().regex(/^\d*$/, "Whole minutes.").transform((v) => (v ? Number(v) * 60 : null)),
    is_preview: z.literal("on").optional(),
  }),
  async ({ id, duration_minutes, is_preview, syllabus_ref, ...v }) => {
    const supabase = await createClient();
    const { error } = await supabase
      .from("lessons")
      .update({ ...v, syllabus_ref: syllabus_ref || null, duration_seconds: duration_minutes, is_preview: is_preview === "on" })
      .eq("id", id);
    if (error) return { message: dbErrorMessage(error) };
    updateTag(CATALOGUE_TAG);
    return { ok: true, message: "Lesson saved." };
  },
);

export const setLessonStatus = adminAction(z.object({ id: uuid, status }), async ({ id, status }) => {
  const supabase = await createClient();
  const { error } = await supabase.from("lessons").update({ status }).eq("id", id);
  if (error) return { message: dbErrorMessage(error) };
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: status === "published" ? "Lesson published." : `Lesson set to ${status}.` };
});

export const startNewVersion = adminAction(z.object({ id: uuid, kind: z.enum(["minor", "major"]) }), async ({ id, kind }) => {
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("version_label").eq("id", id).single();
  if (!lesson) return { message: "Lesson not found." };
  const { error } = await supabase
    .from("lessons")
    .update({ version_label: nextVersion(lesson.version_label, kind), status: "draft", published_at: null })
    .eq("id", id);
  if (error) return { message: dbErrorMessage(error) };
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: "New version started. It needs its own approved review before it can be published (AQM s.9.3)." };
});

const score = (max: number) => z.coerce.number({ error: "Enter a score." }).int("Whole marks only.").min(0).max(max, `Maximum is ${max}.`);
const codes = REJECTION_CONDITIONS.map((r) => r.code) as [string, ...string[]];

const reviewSchema = z.object({
  lesson_id: uuid,
  ...Object.fromEntries(AQM_DIMENSIONS.map((d) => [d.key, score(d.max)])) as Record<(typeof AQM_DIMENSIONS)[number]["key"], ReturnType<typeof score>>,
  ...Object.fromEntries(AQM_DIMENSIONS.map((d) => [`evidence_${d.key}`, optText(4000)])),
  rejection_conditions: z.union([z.enum(codes), z.array(z.enum(codes))]).optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v])),
  production_review_passed: z.literal("on").optional(),
  critical_defects: optText(8000),
  corrective_actions: optText(8000),
  unverified_matters: optText(8000),
  syllabus_version: optText(80),
  ai_recommendation: z.enum(["", "approve", "revise", "reject"]).transform((v) => v || null),
});

export const createReview = adminAction(reviewSchema, async (d, viewer) => {
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("version_label").eq("id", d.lesson_id).single();
  if (!lesson) return { message: "Lesson not found." };
  const scores = Object.fromEntries(AQM_DIMENSIONS.map((dim) => [dim.key, d[dim.key]])) as Record<(typeof AQM_DIMENSIONS)[number]["key"], number>;
  const evidence = Object.fromEntries(
    AQM_DIMENSIONS.map((dim) => [dim.key, (d as Record<string, unknown>)[`evidence_${dim.key}`] as string]).filter(([, v]) => v),
  );
  const { error } = await supabase.from("lesson_reviews").insert({
    lesson_id: d.lesson_id,
    version_label: lesson.version_label,
    ...scores,
    evidence,
    rejection_conditions: d.rejection_conditions,
    production_review_passed: d.production_review_passed === "on",
    critical_defects: d.critical_defects,
    corrective_actions: d.corrective_actions,
    unverified_matters: d.unverified_matters,
    syllabus_version: d.syllabus_version || null,
    ai_recommendation: d.ai_recommendation,
    reviewer_id: viewer.id,
  });
  if (error) return { message: dbErrorMessage(error) };
  const e = evaluate(scores, d.rejection_conditions, d.production_review_passed === "on");
  return {
    ok: true,
    message: `Review recorded for ${lesson.version_label}: ${e.total}/100 — ${e.eligible ? "eligible for the Academic Director's approval" : "not eligible for approval"}.`,
  };
});

export const decideReview = adminAction(
  z.object({ review_id: uuid, decision: z.enum(["approved", "rejected", "further_review"]) }),
  async ({ review_id, decision }) => {
    const supabase = await createClient();
    const { error } = await supabase.from("lesson_reviews").update({ human_decision: decision }).eq("id", review_id);
    if (error) return { message: dbErrorMessage(error) };
    return { ok: true, message: decision === "approved" ? "Approved. The lesson can now be published." : "Decision recorded." };
  },
  { superAdmin: true },
);
