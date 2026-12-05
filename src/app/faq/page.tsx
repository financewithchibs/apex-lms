import type { Metadata } from "next";
import { getFaqs } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Frequently asked questions" };

export default async function FaqPage() {
  const faqs = await getFaqs();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-10">
      <h1 className="text-3xl font-extrabold">Frequently asked questions</h1>
      {faqs.length === 0 ? (
        <p className="text-slate">Answers to common questions will appear here soon.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {faqs.map((f) => (
            <details key={f.id} className="rounded-2xl border border-line bg-white">
              <summary className="cursor-pointer p-4 font-semibold text-navy">{f.question}</summary>
              <div className="whitespace-pre-line border-t border-line-soft p-4 text-[15px] leading-relaxed">{f.answer}</div>
            </details>
          ))}
        </div>
      )}
    </main>
  );
}
