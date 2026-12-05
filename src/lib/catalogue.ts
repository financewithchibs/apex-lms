import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Public catalogue reads. Cached and tagged so admin edits can expire them
 * immediately (updateTag("catalogue")). Uses the anonymous client, so RLS
 * returns published content only.
 */
export const CATALOGUE_TAG = "catalogue";
export const SITE_CONTENT_TAG = "site-content";

export async function getCatalogue() {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("qualifications")
    .select(
      `id, slug, name, description, sort_order,
       exam_levels ( id, slug, name, sort_order,
         subjects ( id, slug, code, name, sort_order,
           courses ( id, slug, title, summary, price_minor, currency, access_days, thumbnail_path, duration_minutes ) ) )`,
    )
    .order("sort_order");
  if (error) throw new Error(`catalogue_query_failed: ${error.code}`);
  const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;
  return (data ?? []).map((q) => ({
    ...q,
    exam_levels: [...q.exam_levels].sort(bySort).map((l) => ({
      ...l,
      subjects: [...l.subjects].sort(bySort).filter((s) => s.courses.length > 0),
    })).filter((l) => l.subjects.length > 0),
  })).filter((q) => q.exam_levels.length > 0);
}

export async function getCourseBySlug(slug: string) {
  "use cache";
  cacheTag(CATALOGUE_TAG);
  cacheLife("hours");
  const supabase = createPublicClient();
  const { data: course, error } = await supabase
    .from("courses")
    .select(
      `id, slug, title, summary, description, outcomes, price_minor, currency, access_days, duration_minutes,
       syllabus_version, thumbnail_path,
       subjects ( name, code, exam_levels ( name, qualifications ( name ) ) ),
       modules ( id, title, description, position, lessons ( id, title, position, is_preview, duration_seconds ) ),
       selar_products ( id, active )`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`course_query_failed: ${error.code}`);
  if (!course) return null;
  const modules = [...course.modules]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ ...m, lessons: [...m.lessons].sort((a, b) => a.position - b.position) }));
  const outcomes = Array.isArray(course.outcomes) ? course.outcomes.filter((o): o is string => typeof o === "string") : [];
  const product = course.selar_products.find((p) => p.active) ?? null;
  return { ...course, modules, outcomes, productId: product?.id ?? null };
}

export async function getFaqs() {
  "use cache";
  cacheTag(SITE_CONTENT_TAG);
  cacheLife("hours");
  const { data, error } = await createPublicClient().from("faqs").select("id, question, answer").order("position");
  if (error) throw new Error(`faq_query_failed: ${error.code}`);
  return data ?? [];
}

export async function getSiteContent(key: string) {
  "use cache";
  cacheTag(SITE_CONTENT_TAG);
  cacheLife("hours");
  const { data, error } = await createPublicClient()
    .from("site_content")
    .select("key, title, body, updated_at")
    .eq("key", key)
    .maybeSingle();
  if (error) throw new Error(`site_content_query_failed: ${error.code}`);
  return data;
}

export async function getPublishedLegalPages() {
  "use cache";
  cacheTag(SITE_CONTENT_TAG);
  cacheLife("hours");
  const { data, error } = await createPublicClient().from("site_content").select("key, title").like("key", "legal.%");
  if (error) throw new Error(`site_content_query_failed: ${error.code}`);
  return (data ?? []).map((d) => ({ slug: d.key.slice("legal.".length), title: d.title }));
}

export function formatPrice(minor: number, currency: string) {
  if (minor === 0) return "Free";
  return new Intl.NumberFormat("en-ZM", { style: "currency", currency, minimumFractionDigits: 2 }).format(minor / 100);
}

export function formatAccess(days: number | null) {
  if (days === null) return "Lifetime access";
  if (days % 365 === 0) return `${days / 365} year${days === 365 ? "" : "s"} of access`;
  if (days % 30 === 0) return `${days / 30} months of access`;
  return `${days} days of access`;
}
