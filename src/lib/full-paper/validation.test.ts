import assert from "node:assert/strict";
import test from "node:test";
import { validateFullPaper } from "./validation.ts";
import type { PaperQuestion } from "../types.ts";

function makeSamplePaperQuestions(): PaperQuestion[] {
  const pairs: Array<{ pair: number; unitId: string; marks: [number, number, number] }> = [
    { pair: 1, unitId: "unit-1", marks: [6, 6, 5] },
    { pair: 2, unitId: "unit-2", marks: [6, 6, 6] },
    { pair: 3, unitId: "unit-3", marks: [6, 6, 5] },
    { pair: 4, unitId: "unit-4", marks: [6, 6, 6] },
  ];

  const questions: PaperQuestion[] = [];
  for (const { pair, unitId, marks } of pairs) {
    for (const offset of [0, 1]) {
      const qNum = pair * 2 - 1 + offset;
      (["a", "b", "c"] as const).forEach((sub, idx) => {
        questions.push({
          id: `q-${qNum}-${sub}`,
          paper_id: "paper-1",
          q_number: qNum,
          pair_group: pair,
          sub_part: sub,
          text: `Sample question ${qNum}${sub} for ${unitId}`,
          marks: marks[idx],
          unit_id: unitId,
          topic_id: null,
          co: `CO${pair}`,
          bloom_level: "Understand",
          has_diagram: false,
          model_answer: null,
        });
      });
    }
  }
  return questions;
}

test("valid 70-mark paper passes validation", () => {
  const result = validateFullPaper(makeSamplePaperQuestions());
  assert.equal(result.valid, true);
  assert.equal(result.attemptPathMarks, 70);
  assert.equal(result.errors.length, 0);
});

test("rejects paper when attempt path marks do not equal 70", () => {
  const qs = makeSamplePaperQuestions();
  qs[0].marks = 4; // Q1a 4 instead of 6
  const result = validateFullPaper(qs);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("70")));
});

test("rejects duplicate question text", () => {
  const qs = makeSamplePaperQuestions();
  qs[1].text = qs[0].text;
  const result = validateFullPaper(qs);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("Duplicate")));
});
