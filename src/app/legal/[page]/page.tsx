import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSiteContent } from "@/lib/catalogue";

const valid = (p: string) => /^[a-z0-9-]+$/.test(p);

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  const { page } = await params;
  const content = valid(page) ? await getSiteContent(`legal.${page}`) : null;
  return { title: content?.title || "Not found" };
}

async function LegalContent({ params }: PageProps<"/legal/[page]">) {
  const { page } = await params;
  if (!valid(page)) notFound();
  const content = await getSiteContent(`legal.${page}`);
  if (!content) notFound();
  return (
    <>
      <h1 className="text-3xl font-extrabold">{content.title}</h1>
      <p className="text-sm text-slate">
        Last updated {new Date(content.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <div className="whitespace-pre-line text-base leading-relaxed">{content.body}</div>
    </>
  );
}

export default function LegalPage(props: PageProps<"/legal/[page]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-5 py-10">
      <Suspense fallback={<p className="text-slate">Loading…</p>}>
        <LegalContent {...props} />
      </Suspense>
    </main>
  );
}
