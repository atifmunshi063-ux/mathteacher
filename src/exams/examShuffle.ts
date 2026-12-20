/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamQuestionItem, ExamQuestionOption } from './types';

export interface ShuffledExamOption extends ExamQuestionOption {
  originalOptionId: string;
  displayLabel: string; // A, B, C, D...
}

export interface ShuffledExamQuestion extends Omit<ExamQuestionItem, 'options'> {
  originalQuestionId: string;
  displayNumber: number; // 1, 2, 3...
  options: ShuffledExamOption[];
}

/**
 * FNV-1a 32-bit hash for stable cross-refresh seeding.
 */
function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministic PRNG (Mulberry32).
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rand: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deterministically shuffles both question order and option order for a given student & exam.
 * Consistent across page refreshes for the same student, while different across students.
 * Canonical question/option IDs are preserved for accurate grading.
 */
export function getShuffledQuestionsForStudent(
  questions: ExamQuestionItem[],
  examId: string,
  studentSeedKey: string
): ShuffledExamQuestion[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  const baseSeed = hashString(`${examId}::${studentSeedKey}`);
  const questionRand = mulberry32(baseSeed);
  const shuffledQs = seededShuffle(questions, questionRand);

  return shuffledQs.map((q, qIdx) => {
    const optionRand = mulberry32(hashString(`${examId}::${studentSeedKey}::${q.id}`));
    const shuffledOpts = seededShuffle(q.options || [], optionRand).map((opt, oIdx) => ({
      ...opt,
      originalOptionId: opt.id,
      displayLabel: String.fromCharCode(65 + oIdx), // A, B, C, D...
    }));

    return {
      ...q,
      originalQuestionId: q.id,
      displayNumber: qIdx + 1,
      options: shuffledOpts,
    };
  });
}

/**
 * Maps a student's selected shuffled option back to canonical question/option IDs for grading.
 */
export function mapShuffledAnswerToCanonical(
  question: ShuffledExamQuestion,
  selectedOptionId: string
): { canonicalQuestionId: string; canonicalOptionId: string } {
  const found = question.options.find(
    (opt) => opt.id === selectedOptionId || opt.originalOptionId === selectedOptionId
  );
  return {
    canonicalQuestionId: question.originalQuestionId,
    canonicalOptionId: found ? found.originalOptionId : selectedOptionId,
  };
}
