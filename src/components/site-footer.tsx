import Link from "next/link";
import { getPublishedLegalPages } from "@/lib/catalogue";
import { Logo } from "./logo";

export async function SiteFooter() {
  "use cache";
  // Legal links appear only once their pages are published in the admin portal.
  const legal = await getPublishedLegalPages();
  return (
    <footer className="mt-auto bg-navy text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-8 px-5 py-10 text-sm">
        <div className="flex max-w-xs flex-col gap-3">
          <Logo />
          <p>Exam-focused accounting education for CA Zambia students.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/courses" className="hover:text-white">Courses</Link>
          <Link href="/faq" className="hover:text-white">FAQ</Link>
          {legal.map((p) => (
            <Link key={p.slug} href={`/legal/${p.slug}`} className="hover:text-white">{p.title}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
