"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminAction, dbErrorMessage, intFrom, optText, slug, status, uuid } from "@/lib/admin/action";
import { CATALOGUE_TAG } from "@/lib/catalogue";
import { createClient } from "@/lib/supabase/server";

const node = z.object({
  id: uuid.optional(),
  slug,
  name: z.string().trim().min(1, "Required.").max(160),
  description: optText(2000),
  sort_order: intFrom(0, 9999).default(0),
  status,
});

async function done(error: { code?: string; message: string } | null) {
  if (error) return { message: dbErrorMessage(error) };
  updateTag(CATALOGUE_TAG);
  return { ok: true, message: "Saved." };
}

export const saveQualification = adminAction(node, async ({ id, ...v }) => {
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("qualifications").update(v).eq("id", id)
    : await supabase.from("qualifications").insert(v);
  return done(error);
});

export const saveLevel = adminAction(node.extend({ qualification_id: uuid }), async ({ id, ...v }) => {
  const supabase = await createClient();
  const { error } = id ? await supabase.from("exam_levels").update(v).eq("id", id) : await supabase.from("exam_levels").insert(v);
  return done(error);
});

export const saveSubject = adminAction(
  node.extend({ exam_level_id: uuid, code: z.string().trim().max(20).optional().default("") }),
  async ({ id, code, ...v }) => {
    const supabase = await createClient();
    const row = { ...v, code: code || null };
    const { error } = id ? await supabase.from("subjects").update(row).eq("id", id) : await supabase.from("subjects").insert(row);
    return done(error);
  },
);
