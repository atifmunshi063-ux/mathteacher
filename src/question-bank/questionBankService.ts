import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QuestionBankItem, QuestionBankFilters, QuestionBankStats } from './types';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const STORAGE_KEY = 'mathteacher_question_bank_v2';

const SEED_QUESTIONS: QuestionBankItem[] = [];

const qbStore = createLocalStore<QuestionBankItem>(STORAGE_KEY, SEED_QUESTIONS);

export async function syncQuestionBankWithBackend(): Promise<QuestionBankItem[]> {
  if (!hasStoredToken()) return qbStore.get();
  try {
    const live = await api.get<any[]>('/question-bank');
    if (Array.isArray(live)) {
      const mapped: QuestionBankItem[] = live.map((b: any) => {
        let tags: string[] = [];
        if (Array.isArray(b.tags)) tags = b.tags;
        else if (typeof b.tags === 'string') {
          try { tags = JSON.parse(b.tags); } catch { tags = []; }
        }

        let hints: string[] = [];
        if (Array.isArray(b.hints)) hints = b.hints;
        else if (typeof b.hints === 'string') {
          try { hints = JSON.parse(b.hints); } catch { hints = b.hint ? [b.hint] : []; }
        } else if (b.hint) {
          hints = [b.hint];
        }

        return {
          id: b.id,
          title: b.title || b.topic || 'Question',
          questionText: b.questionText || b.text || b.question_text || '',
          type: b.type || b.q_type || 'Short',
          difficulty: b.difficulty || 'Medium',
          marks: Number(b.marks) || 5,
          classLevel: b.classLevel || b.class_level || 'Class 10',
          chapterName: b.chapterName || b.chapter || b.chapter_name || '',
          topicName: b.topicName || b.topic || b.topic_name || '',
          tags,
          solution: b.solution || '',
          formula: b.formula || '',
          hints,
          usageCount: Number(b.usageCount) || 0,
        };
      });
      qbStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync question bank from backend API:', err);
  }
  return qbStore.get();
}

if (typeof window !== 'undefined') {
  syncQuestionBankWithBackend();
}

export const subscribeToQuestionBank = qbStore.subscribe;

export function getAllQuestions(): QuestionBankItem[] {
  return qbStore.get();
}

export function getQuestionById(id: string): QuestionBankItem | undefined {
  return getAllQuestions().find((q) => q.id === id);
}

export function getFilteredQuestions(filters: QuestionBankFilters): QuestionBankItem[] {
  let qb = getAllQuestions();

  if (filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    qb = qb.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.questionText.toLowerCase().includes(q) ||
        item.chapterName.toLowerCase().includes(q) ||
        item.topicName.toLowerCase().includes(q) ||
        item.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }

  if (filters.classLevel && filters.classLevel !== 'all') {
    qb = qb.filter((item) => item.classLevel === filters.classLevel);
  }

  if (filters.type && filters.type !== 'all') {
    qb = qb.filter((item) => item.type === filters.type);
  }

  if (filters.difficulty && filters.difficulty !== 'all') {
    qb = qb.filter((item) => item.difficulty === filters.difficulty);
  }

  if (filters.chapter && filters.chapter !== 'all') {
    qb = qb.filter((item) => item.chapterName === filters.chapter);
  }

  return qb;
}

export function getQuestionBankStats(): QuestionBankStats {
  const all = getAllQuestions();
  return {
    total: all.length,
    mcq: all.filter((q) => q.type === 'MCQ').length,
    short: all.filter((q) => q.type === 'Short').length,
    long: all.filter((q) => q.type === 'Long').length,
    numerical: all.filter((q) => q.type === 'Numerical').length,
    proof: all.filter((q) => q.type === 'Proof').length,
    easy: all.filter((q) => q.difficulty === 'Easy').length,
    medium: all.filter((q) => q.difficulty === 'Medium').length,
    hard: all.filter((q) => q.difficulty === 'Hard').length,
  };
}

export function addQuestion(data: Omit<QuestionBankItem, 'id' | 'usageCount'>): QuestionBankItem {
  const q: QuestionBankItem = {
    ...data,
    id: generateSafeId("qb"),
    usageCount: 0,
  };
  qbStore.update((prev) => [q, ...prev]);

  api.post('/question-bank', {
    id: q.id,
    text: q.questionText,
    type: q.type,
    difficulty: q.difficulty,
    marks: q.marks,
    classLevel: q.classLevel,
    chapter: q.chapterName,
    topic: q.topicName,
    solution: q.solution || '',
    hint: (q.hints || []).join('; '),
    formula: q.formula || '',
    tags: q.tags || [],
  }).catch((err) => console.warn('Could not sync question to Express API:', err));

  return q;
}

export function updateQuestion(id: string, updates: Partial<Omit<QuestionBankItem, 'id'>>): QuestionBankItem | null {
  const current = getQuestionById(id);
  if (!current) return null;

  const updated: QuestionBankItem = { ...current, ...updates };
  qbStore.update((prev) =>
    prev.map((q) => (q.id === id ? updated : q))
  );

  api.put(`/question-bank/${id}`, {
    text: updated.questionText,
    type: updated.type,
    difficulty: updated.difficulty,
    marks: updated.marks,
    classLevel: updated.classLevel,
    chapter: updated.chapterName,
    topic: updated.topicName,
    solution: updated.solution,
    formula: updated.formula,
    tags: updated.tags,
  }).catch((err) => console.warn('Could not update question in Express API:', err));

  return updated;
}

export function deleteQuestion(id: string): boolean {
  const before = getAllQuestions().length;
  qbStore.update((prev) => prev.filter((q) => q.id !== id));
  api.delete(`/question-bank/${id}`).catch((err) => console.warn('Could not delete question from Express API:', err));
  return getAllQuestions().length < before;
}

export function incrementQuestionUsage(id: string): void {
  qbStore.update((prev) =>
    prev.map((q) => (q.id === id ? { ...q, usageCount: q.usageCount + 1 } : q))
  );

  const current = getAllQuestions().find((q) => q.id === id);
  if (current) {
    api.put(`/question-bank/${id}`, {
      usageCount: current.usageCount,
    }).catch((err) => console.warn('Could not update usage count in Express API:', err));
  }
}
