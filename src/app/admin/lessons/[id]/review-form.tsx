"use client";

import { useState } from "react";
import { ActionForm } from "@/components/forms/action-form";
import { Input, Select, TextArea } from "@/components/forms/inputs";
import { AQM_DIMENSIONS, PASS_TOTAL, REJECTION_CONDITIONS, evaluate, type Scores } from "@/lib/aqm/rules";
import { createReview } from "../actions";

const empty = Object.fromEntries(AQM_DIMENSIONS.map((d) => [d.key, 0])) as Scores;

export function ReviewForm({ lessonId, versionLabel, syllabusVersion }: { lessonId: string; versionLabel: string; syllabusVersion: string }) {
  const [scores, setScores] = useState<Scores>(empty);
  const [rejections, setRejections] = useState<string[]>([]);
  const [production, setProduction] = useState(false);
  const e = evaluate(scores, rejections, production);

  return (
    <ActionForm action={createReview} resetOnSuccess submitLabel={`Record review for ${versionLabel}`} className="flex flex-col gap-5">
      {(s) => (
        <>
          <input type="hidden" name="lesson_id" value={lessonId} />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 font-bold text-navy">Scores (Appendix A)</legend>
            {AQM_DIMENSIONS.map((d) => {
              const below = scores[d.key] < d.min;
              return (
                <div key={d.key} className="grid gap-2 rounded-lg p-3 ring-1 ring-line-soft sm:grid-cols-[1fr_8rem]">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-navy">
                      {d.label} <span className="font-normal text-slate">(max {d.max}{d.min ? `, minimum ${d.min}` : ""})</span>
                    </span>
                    <textarea name={`evidence_${d.key}`} rows={1} placeholder="Evidence / comments" aria-label={`Evidence for ${d.label}`}
                      className="rounded-lg border border-line px-3 py-2 text-[15px]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <input type="number" name={d.key} min={0} max={d.max} step={1} required aria-label={`${d.label} score`}
                      value={scores[d.key]}
                      onChange={(ev) => setScores({ ...scores, [d.key]: Math.max(0, Math.min(d.max, Number(ev.target.value) || 0)) })}
                      className={`min-h-11 rounded-lg border px-3 text-lg font-bold ${below && d.min ? "border-red-600 text-red-700" : "border-line text-navy"}`} />
                    {s.errors?.[d.key] && <span className="text-xs text-red-700">{s.errors[d.key]![0]}</span>}
                  </div>
                </div>
              );
            })}
          </fieldset>

          <fieldset className="flex flex-col gap-2 rounded-lg p-3 ring-1 ring-line-soft">
            <legend className="px-1 font-bold text-navy">Non-negotiable rejection conditions found (s.4.3)</legend>
            {REJECTION_CONDITIONS.map((r) => (
              <label key={r.code} className="flex items-start gap-3 text-[15px]">
                <input type="checkbox" name="rejection_conditions" value={r.code} className="mt-1 size-5 accent-red-700"
                  checked={rejections.includes(r.code)}
                  onChange={(ev) => setRejections(ev.target.checked ? [...rejections, r.code] : rejections.filter((c) => c !== r.code))} />
                {r.label}
              </label>
            ))}
          </fieldset>

          <label className="flex items-center gap-3 font-semibold text-navy">
            <input type="checkbox" name="production_review_passed" checked={production} onChange={(ev) => setProduction(ev.target.checked)} className="size-5 accent-navy" />
            Academic and production reviews completed
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Syllabus version reviewed against" name="syllabus_version" defaultValue={syllabusVersion} />
            <Select label="AI recommendation (preliminary)" name="ai_recommendation" defaultValue=""
              options={[{ value: "", label: "None" }, { value: "approve", label: "Approve" }, { value: "revise", label: "Revise" }, { value: "reject", label: "Reject" }]} />
          </div>
          <TextArea label="Critical defects" name="critical_defects" rows={3} />
          <TextArea label="Corrective actions" name="corrective_actions" rows={3} />
          <TextArea label="Matters not yet verified" name="unverified_matters" rows={3}
            hint="AQM s.10: keep unverified matters separate from verified evidence." />

          <div role="status" aria-live="polite"
            className={`rounded-xl p-4 ${e.eligible ? "bg-green-50 text-green-900 ring-1 ring-green-200" : "bg-amber-50 text-amber-900 ring-1 ring-amber-200"}`}>
            <p className="font-display text-2xl font-extrabold">{e.total} / 100</p>
            {e.eligible ? (
              <p>Meets the approval rule. The Academic Director can approve it.</p>
            ) : (
              <ul className="list-disc pl-5 text-[15px]">
                {e.belowTotal && <li>Total is below {PASS_TOTAL}.</li>}
                {e.failedMinimums.map((f) => <li key={f.label}>{f.label}: {f.score} is below the minimum of {f.min}.</li>)}
                {e.hasRejection && <li>A non-negotiable rejection condition is recorded.</li>}
                {!e.productionPassed && <li>Academic and production reviews are not marked complete.</li>}
              </ul>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}
