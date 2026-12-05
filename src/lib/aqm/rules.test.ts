import { describe, expect, it } from "vitest";
import { evaluate, nextVersion, type Scores } from "./rules";

const strong: Scores = {
  score_syllabus: 18, score_accuracy: 18, score_depth: 13, score_instruction: 13,
  score_application: 8, score_exam: 8, score_visual: 4, score_audio: 4,
};

describe("AQM evaluation (Appendix B)", () => {
  it("approves a strong review", () => {
    const e = evaluate(strong, [], true);
    expect(e.total).toBe(86);
    expect(e.eligible).toBe(true);
  });
  it("rejects 95/100 when technical accuracy is below its minimum of 16", () => {
    const e = evaluate({ ...strong, score_syllabus: 20, score_accuracy: 15, score_depth: 15, score_instruction: 15,
      score_application: 10, score_exam: 10, score_visual: 5, score_audio: 5 }, [], true);
    expect(e.total).toBe(95);
    expect(e.eligible).toBe(false);
    expect(e.failedMinimums.map((f) => f.label)).toEqual(["Technical accuracy and authority"]);
  });
  it("rejects a review below 80 even when every minimum is met", () => {
    const e = evaluate({ score_syllabus: 14, score_accuracy: 16, score_depth: 10, score_instruction: 10,
      score_application: 5, score_exam: 5, score_visual: 5, score_audio: 5 }, [], true);
    expect(e.total).toBe(70);
    expect(e.belowTotal).toBe(true);
    expect(e.eligible).toBe(false);
  });
  it("rejects any non-negotiable condition regardless of score", () => {
    expect(evaluate(strong, ["copyright"], true).eligible).toBe(false);
  });
  it("requires the production review", () => {
    expect(evaluate(strong, [], false).eligible).toBe(false);
  });
  it("accepts exactly 80 with minimums met", () => {
    const e = evaluate({ score_syllabus: 16, score_accuracy: 16, score_depth: 12, score_instruction: 12,
      score_application: 8, score_exam: 8, score_visual: 4, score_audio: 4 }, [], true);
    expect(e.total).toBe(80);
    expect(e.eligible).toBe(true);
  });
});

describe("version labels (s.11.2)", () => {
  it("increments minor and major versions", () => {
    expect(nextVersion("V1.0", "minor")).toBe("V1.1");
    expect(nextVersion("V1.2", "major")).toBe("V2.0");
    expect(() => nextVersion("1.0", "minor")).toThrow();
  });
});
