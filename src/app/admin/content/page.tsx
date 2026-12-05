import type { Metadata } from "next";
import { StatusBadge } from "@/components/forms/inputs";
import { createClient } from "@/lib/supabase/server";
import { AnnouncementForm, FaqForm, PageForm } from "./content-forms";

export const metadata: Metadata = { title: "Site content" };

const REQUIRED_PAGES = [
  { key: "legal.terms", label: "Terms of use" },
  { key: "legal.privacy", label: "Privacy policy" },
  { key: "legal.refunds", label: "Refund policy" },
];

export default async function ContentPage() {
  const supabase = await createClient();
  const [{ data: faqs }, { data: pages }, { data: announcements }, { data: courses }] = await Promise.all([
    supabase.from("faqs").select("*").order("position"),
    supabase.from("site_content").select("*").like("key", "legal.%").order("key"),
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("courses").select("id, title").order("title"),
  ]);
  const courseOptions = (courses ?? []).map((c) => ({ value: c.id, label: c.title }));
  const byKey = new Map((pages ?? []).map((p) => [p.key, p]));
  const extra = (pages ?? []).filter((p) => !REQUIRED_PAGES.some((r) => r.key === p.key));

  return (
    <>
      <h1 className="text-3xl font-extrabold">Site content</h1>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Legal pages</h2>
        <p className="text-[15px] text-slate">
          The sign-up form links to the Terms and Privacy pages, so publish both before launch. Published pages appear in the site footer.
        </p>
        {[...REQUIRED_PAGES.map((r) => ({ key: r.key, label: r.label, page: byKey.get(r.key) })),
          ...extra.map((p) => ({ key: p.key, label: p.title, page: p }))].map(({ key, label, page }) => (
          <details key={key} className="rounded-xl ring-1 ring-line">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4 font-semibold text-navy">
              {label} <span className="text-sm font-normal text-slate">/legal/{key.slice(6)}</span>
              {page ? <StatusBadge status={page.status} /> : <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-900">missing</span>}
            </summary>
            <div className="border-t border-line-soft p-4"><PageForm page={page} fixedKey={key} /></div>
          </details>
        ))}
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Add another legal page</summary>
          <div className="pt-3"><PageForm /></div>
        </details>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Announcements (student dashboard)</h2>
        {(announcements ?? []).map((a) => (
          <details key={a.id} className="rounded-xl ring-1 ring-line">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4 font-semibold text-navy">{a.title} <StatusBadge status={a.status} /></summary>
            <div className="border-t border-line-soft p-4"><AnnouncementForm item={a} courses={courseOptions} /></div>
          </details>
        ))}
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Add announcement</summary>
          <div className="pt-3"><AnnouncementForm courses={courseOptions} /></div>
        </details>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Frequently asked questions</h2>
        {(faqs ?? []).map((f) => (
          <details key={f.id} className="rounded-xl ring-1 ring-line">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4 font-semibold text-navy">{f.question} <StatusBadge status={f.status} /></summary>
            <div className="border-t border-line-soft p-4"><FaqForm faq={f} /></div>
          </details>
        ))}
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Add FAQ</summary>
          <div className="pt-3"><FaqForm /></div>
        </details>
      </section>
    </>
  );
}
