import type { Metadata } from "next";
import { StatusBadge } from "@/components/forms/inputs";
import { createClient } from "@/lib/supabase/server";
import { saveLevel, saveQualification, saveSubject } from "./actions";
import { NodeForm } from "./node-form";

export const metadata: Metadata = { title: "Qualifications" };

function Disclosure({ summary, children }: { summary: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="rounded-xl border border-line bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-navy">{summary}</summary>
      <div className="border-t border-line-soft p-4">{children}</div>
    </details>
  );
}

export default async function CataloguePage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("qualifications")
    .select("*, exam_levels(*, subjects(*, courses(id)))")
    .order("sort_order");
  if (error) throw new Error(error.code);
  const byOrder = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">Qualifications, levels and subjects</h1>
        <p className="text-slate">Only published items (and their published parents) appear on the public site.</p>
      </div>
      <Disclosure summary="+ Add qualification">
        <NodeForm action={saveQualification} submitLabel="Add qualification" />
      </Disclosure>
      {(data ?? []).map((q) => (
        <section key={q.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-ivory p-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold">{q.name}</h2>
            <StatusBadge status={q.status} />
          </div>
          <Disclosure summary="Edit qualification"><NodeForm action={saveQualification} values={q} submitLabel="Save" /></Disclosure>
          {[...q.exam_levels].sort(byOrder).map((l) => (
            <div key={l.id} className="ml-2 flex flex-col gap-3 border-l-2 border-gold/40 pl-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-bold">{l.name}</h3>
                <StatusBadge status={l.status} />
              </div>
              <Disclosure summary="Edit level">
                <NodeForm action={saveLevel} values={l} parent={{ name: "qualification_id", value: q.id }} submitLabel="Save" />
              </Disclosure>
              <ul className="flex flex-col gap-2">
                {[...l.subjects].sort(byOrder).map((s) => (
                  <li key={s.id}>
                    <Disclosure
                      summary={
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {s.code ? `${s.code} · ` : ""}{s.name} <StatusBadge status={s.status} />
                          <span className="font-normal text-slate">{s.courses.length} course(s)</span>
                        </span>
                      }
                    >
                      <NodeForm action={saveSubject} values={s} withCode parent={{ name: "exam_level_id", value: l.id }} submitLabel="Save" />
                    </Disclosure>
                  </li>
                ))}
              </ul>
              <Disclosure summary="+ Add subject">
                <NodeForm action={saveSubject} withCode parent={{ name: "exam_level_id", value: l.id }} submitLabel="Add subject" />
              </Disclosure>
            </div>
          ))}
          <Disclosure summary="+ Add level">
            <NodeForm action={saveLevel} parent={{ name: "qualification_id", value: q.id }} submitLabel="Add level" />
          </Disclosure>
        </section>
      ))}
    </>
  );
}
