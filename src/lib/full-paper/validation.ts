import type { PaperQuestion } from "@/lib/types";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  attemptPathMarks: number;
}

const EXPECTED_PAIR_MARKS: Record<number, number> = {
  1: 17,
  2: 18,
  3: 17,
  4: 18,
};

export function validateFullPaper(questions: PaperQuestion[]): ValidationResult {
  const errors: string[] = [];

  if (questions.length === 0) {
    return { valid: false, errors: ["Paper must contain questions."], attemptPathMarks: 0 };
  }

  // 1. Positive integer marks & duplicate question text check
  const seenTexts = new Set<string>();
  for (const q of questions) {
    if (!Number.isInteger(q.marks) || q.marks <= 0) {
      errors.push(`Q${q.q_number}${q.sub_part}) marks must be a positive integer.`);
    }
    const normalized = q.text.trim().toLowerCase();
    if (!normalized) {
      errors.push(`Q${q.q_number}${q.sub_part}) question text cannot be empty.`);
    } else if (seenTexts.has(normalized)) {
      errors.push(`Duplicate question detected: "${q.text.slice(0, 50)}…"`);
    } else {
      seenTexts.add(normalized);
    }
  }

  // 2. Check all 4 OR pairs (pair_group 1..4)
  let attemptPathMarks = 0;
  const unitToPairs = new Map<string, Set<number>>();

  for (let pair = 1; pair <= 4; pair++) {
    const qA = pair * 2 - 1;
    const qB = pair * 2;
    const groupA = questions.filter((q) => q.pair_group === pair && q.q_number === qA);
    const groupB = questions.filter((q) => q.pair_group === pair && q.q_number === qB);

    if (groupA.length === 0 || groupB.length === 0) {
      errors.push(`OR pair ${pair} must include both Q${qA} and Q${qB}.`);
      continue;
    }

    const sumA = groupA.reduce((acc, q) => acc + q.marks, 0);
    const sumB = groupB.reduce((acc, q) => acc + q.marks, 0);
    const expected = EXPECTED_PAIR_MARKS[pair];

    if (sumA !== expected) {
      errors.push(`Q${qA} total marks must equal ${expected} (got ${sumA}).`);
    }
    if (sumB !== expected) {
      errors.push(`Q${qB} total marks must equal ${expected} (got ${sumB}).`);
    }

    attemptPathMarks += sumA;

    // 3. Each unit covered by exactly one OR pair
    const pairUnits = new Set([...groupA, ...groupB].map((q) => q.unit_id));
    if (pairUnits.size !== 1) {
      errors.push(`OR pair ${pair} (Q${qA}/Q${qB}) must cover exactly one syllabus unit.`);
    } else {
      const [unitId] = Array.from(pairUnits);
      const existing = unitToPairs.get(unitId) ?? new Set<number>();
      existing.add(pair);
      unitToPairs.set(unitId, existing);
    }
  }

  for (const [unitId, pairs] of unitToPairs.entries()) {
    if (pairs.size > 1) {
      errors.push(`Unit ${unitId} is covered by multiple OR pairs (${Array.from(pairs).join(", ")}).`);
    }
  }

  if (attemptPathMarks !== 70) {
    errors.push(`Attempt path total marks must equal 70 (got ${attemptPathMarks}).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    attemptPathMarks,
  };
}
