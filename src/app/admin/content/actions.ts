"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminAction, dbErrorMessage, intFrom, status, uuid } from "@/lib/admin/action";
import { SITE_CONTENT_TAG } from "@/lib/catalogue";
import { createClient } from "@/lib/supabase/server";

export const saveFaq = adminAction(
  z.object({
    id: uuid.optional(),
    question: z.string().trim().min(3, "Required.").max(300),
    answer: z.string().trim().min(1, "Required.").max(5000),
    position: intFrom(0, 9999).default(0),
    status,
    delete: z.literal("on").optional(),
  }),
  async ({ id, delete: del, ...v }) => {
    const supabase = await createClient();
    const { error } = del && id
      ? await supabase.from("faqs").delete().eq("id", id)
      : id ? await supabase.from("faqs").update(v).eq("id", id) : await supabase.from("faqs").insert(v);
    if (error) return { message: dbErrorMessage(error) };
    updateTag(SITE_CONTENT_TAG);
    return { ok: true, message: del ? "FAQ deleted." : "FAQ saved." };
  },
);

export const savePage = adminAction(
  z.object({
    key: z.string().trim().regex(/^legal\.[a-z0-9-]+$/, "Use legal. followed by lowercase letters and hyphens, e.g. legal.refunds"),
    title: z.string().trim().min(1, "Required.").max(160),
    body: z.string().trim().max(100000),
    status,
  }),
  async (v, viewer) => {
    const supabase = await createClient();
    const { error } = await supabase.from("site_content").upsert({ ...v, updated_by: viewer.id });
    if (error) return { message: dbErrorMessage(error) };
    updateTag(SITE_CONTENT_TAG);
    return { ok: true, message: v.status === "published" ? `Published at /legal/${v.key.slice(6)}.` : "Saved as draft." };
  },
);

export const saveAnnouncement = adminAction(
  z.object({
    id: uuid.optional(),
    course_id: z.union([uuid, z.literal("")]).transform((v) => v || null),
    title: z.string().trim().min(1, "Required.").max(160),
    body: z.string().trim().max(2000).default(""),
    status,
    delete: z.literal("on").optional(),
  }),
  async ({ id, delete: del, ...v }, viewer) => {
    const supabase = await createClient();
    const row = { ...v, published_at: v.status === "published" ? new Date().toISOString() : null };
    const { error } = del && id
      ? await supabase.from("announcements").delete().eq("id", id)
      : id
        ? await supabase.from("announcements").update(row).eq("id", id)
        : await supabase.from("announcements").insert({ ...row, created_by: viewer.id });
    if (error) return { message: dbErrorMessage(error) };
    return { ok: true, message: del ? "Announcement deleted." : "Announcement saved." };
  },
);
