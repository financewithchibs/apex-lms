// Academic Quality Manual v1.0 (December 2026): Appendix A, Appendix B and s.4.3.
// Mirrors public.aqm_review_passes() in the database, which is the binding check.

export const AQM_DIMENSIONS = [
  { key: "score_syllabus", label: "Syllabus alignment and coverage", max: 20, min: 14 },
  { key: "score_accuracy", label: "Technical accuracy and authority", max: 20, min: 16 },
  { key: "score_depth", label: "Depth and completeness", max: 15, min: 10 },
  { key: "score_instruction", label: "Instructional effectiveness", max: 15, min: 10 },
  { key: "score_application", label: "Practical application and examples", max: 10, min: 5 },
  { key: "score_exam", label: "Examination relevance", max: 10, min: 5 },
  { key: "score_visual", label: "Visual and presentation quality", max: 5, min: 0 },
  { key: "score_audio", label: "Narration and audio quality", max: 5, min: 0 },
] as const;

export type DimensionKey = (typeof AQM_DIMENSIONS)[number]["key"];
export type Scores = Record<DimensionKey, number>;

export const PASS_TOTAL = 80;

export const REJECTION_CONDITIONS = [
  { code: "technical_inaccuracy", label: "Material technical inaccuracies that could mislead students" },
  { code: "incorrect_treatment", label: "Incorrect accounting treatments or material calculation errors" },
  { code: "standards_misinterpretation", label: "Incorrect interpretation of applicable professional standards" },
  { code: "syllabus_omission", label: "Significant omissions of required syllabus outcomes" },
  { code: "fabricated_reference", label: "Fabricated references, sources or examination requirements" },
  { code: "outdated_requirement", label: "Outdated requirements presented as current" },
  { code: "narration_slide_contradiction", label: "Material contradictions between narration and slides" },
  { code: "copyright", label: "Copyright infringement or unauthorised reproduction of protected material" },
  { code: "fake_past_question", label: "Invented questions misrepresented as official past examination questions" },
] as const;

export type RejectionCode = (typeof REJECTION_CONDITIONS)[number]["code"];

export function totalScore(s: Scores) {
  return AQM_DIMENSIONS.reduce((sum, d) => sum + s[d.key], 0);
}

export type Evaluation = {
  total: number;
  failedMinimums: { label: string; score: number; min: number }[];
  belowTotal: boolean;
  hasRejection: boolean;
  productionPassed: boolean;
  eligible: boolean;
};

/** Appendix B: eligible for human approval only if every condition holds. */
export function evaluate(s: Scores, rejection: readonly string[], productionPassed: boolean): Evaluation {
  const total = totalScore(s);
  const failedMinimums = AQM_DIMENSIONS.filter((d) => s[d.key] < d.min).map((d) => ({ label: d.label, score: s[d.key], min: d.min }));
  const belowTotal = total < PASS_TOTAL;
  const hasRejection = rejection.length > 0;
  return {
    total,
    failedMinimums,
    belowTotal,
    hasRejection,
    productionPassed,
    eligible: !belowTotal && failedMinimums.length === 0 && !hasRejection && productionPassed,
  };
}

/** AQM s.11.2: V1.0 initial; V1.1, V1.2 minor; V2.0 significant. */
export function nextVersion(current: string, kind: "minor" | "major") {
  const m = /^V(\d+)\.(\d+)$/.exec(current);
  if (!m) throw new Error(`Invalid version label: ${current}`);
  const [maj, min] = [Number(m[1]), Number(m[2])];
  return kind === "major" ? `V${maj + 1}.0` : `V${maj}.${min + 1}`;
}
