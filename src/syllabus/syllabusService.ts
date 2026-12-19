/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChapterItem, SyllabusFilters, SyllabusStats, CompletionStatus } from './types';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const STORAGE_KEY = 'mathteacher_syllabus_v2';

const SEED_DATA: ChapterItem[] = [];

const syllabusStore = createLocalStore<ChapterItem>(STORAGE_KEY, SEED_DATA);

export async function syncSyllabusWithBackend(): Promise<ChapterItem[]> {
  if (!hasStoredToken()) return syllabusStore.get();
  try {
    const raw = await api.get<any[]>('/syllabus');
    if (Array.isArray(raw)) {
      const mapped: ChapterItem[] = raw
        .sort((a: any, b: any) => (a.chapter_order || a.order || 0) - (b.chapter_order || b.order || 0))
        .map((c: any) => ({
          id: c.id,
          classLevel: c.classLevel || c.class_level || 'Class 10',
          name: c.name,
          order: c.chapter_order || c.order || 1,
          targetCompletionDate: c.targetCompletionDate || c.target_completion_date || undefined,
          topics: Array.isArray(c.topics)
            ? c.topics.map((t: any) => ({
                id: t.id,
                name: t.name,
                status: t.status as CompletionStatus,
                completedDate: t.completedDate || t.completed_date || undefined,
              }))
            : [],
        }));
      syllabusStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync syllabus from backend API:', err);
  }
  return syllabusStore.get();
}

if (typeof window !== 'undefined') {
  syncSyllabusWithBackend();
}

export const subscribeToSyllabus = syllabusStore.subscribe;

export function getAllChapters(): ChapterItem[] {
  return syllabusStore.get();
}

export function getFilteredChapters(filters: SyllabusFilters): ChapterItem[] {
  let chapters = getAllChapters();

  if (filters.classLevel && filters.classLevel !== 'all') {
    chapters = chapters.filter((c) => c.classLevel === filters.classLevel);
  }

  if (filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    chapters = chapters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.topics.some((t) => t.name.toLowerCase().includes(q))
    );
  }

  // To filter by status we might want to filter out topics within chapters
  // but usually we show the whole chapter if it matches or has matching topics.
  if (filters.status && filters.status !== 'all') {
    chapters = chapters.map(c => ({
      ...c,
      topics: c.topics.filter(t => t.status === filters.status)
    })).filter(c => c.topics.length > 0);
  }

  // Sort by order
  return chapters.sort((a, b) => a.order - b.order);
}

export function getSyllabusStats(classLevel: string = 'all'): SyllabusStats {
  const chapters = getAllChapters().filter(
    (c) => classLevel === 'all' || c.classLevel === classLevel
  );

  let totalTopics = 0;
  let completedTopics = 0;
  let completedChapters = 0;

  chapters.forEach((c) => {
    totalTopics += c.topics.length;
    const chapterCompletedTopics = c.topics.filter((t) => t.status === 'completed').length;
    completedTopics += chapterCompletedTopics;
    
    if (c.topics.length > 0 && chapterCompletedTopics === c.topics.length) {
      completedChapters += 1;
    }
  });

  const overallProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalChapters: chapters.length,
    completedChapters,
    totalTopics,
    completedTopics,
    overallProgress,
  };
}

export function updateTopicStatus(chapterId: string, topicId: string, newStatus: CompletionStatus): void {
  const completedDate = newStatus === 'completed' ? new Date().toISOString().split('T')[0] : undefined;
  syllabusStore.update((prev) =>
    prev.map((c) => {
      if (c.id === chapterId) {
        return {
          ...c,
          topics: c.topics.map((t) => {
            if (t.id === topicId) {
              return {
                ...t,
                status: newStatus,
                completedDate,
              };
            }
            return t;
          }),
        };
      }
      return c;
    })
  );

  // Sync to backend API
  api.put(`/syllabus/topics/${topicId}`, {
    status: newStatus,
    completedDate,
  }).catch((err) => console.warn('Could not update topic in Express API:', err));
}

export function addChapter(data: Omit<ChapterItem, 'id' | 'topics'>): ChapterItem {
  const newChapter: ChapterItem = {
    ...data,
    id: `chap_${Date.now()}`,
    topics: [],
  };
  syllabusStore.update((prev) => [...prev, newChapter]);

  // Sync to backend API
  api.post('/syllabus/chapters', {
    id: newChapter.id,
    name: newChapter.name,
    classLevel: newChapter.classLevel,
    targetCompletionDate: newChapter.targetCompletionDate || null,
    chapter_order: newChapter.order,
  }).catch((err) => console.warn('Could not save chapter to Express API:', err));

  return newChapter;
}

export function updateChapter(id: string, updates: Partial<Omit<ChapterItem, 'id' | 'topics'>>): void {
  syllabusStore.update((prev) =>
    prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
  );

  api.put(`/syllabus/chapters/${id}`, {
    name: updates.name,
    classLevel: updates.classLevel,
    targetCompletionDate: updates.targetCompletionDate || '',
    chapter_order: updates.order,
  }).catch((err) => console.warn('Could not update chapter via backend API:', err));
}

export function deleteChapter(id: string): void {
  syllabusStore.update((prev) => prev.filter((c) => c.id !== id));
  api.delete(`/syllabus/chapters/${id}`)
    .catch((err) => console.error('Failed to delete chapter via backend API:', err));
}

export function addTopic(chapterId: string, topicName: string): void {
  const newTopicId = `t_${Date.now()}`;
  syllabusStore.update((prev) =>
    prev.map((c) => {
      if (c.id === chapterId) {
        return {
          ...c,
          topics: [
            ...c.topics,
            {
              id: newTopicId,
              name: topicName.trim(),
              status: 'not-started',
            },
          ],
        };
      }
      return c;
    })
  );

  // Sync to backend API
  api.post('/syllabus/topics', {
    id: newTopicId,
    chapter_id: chapterId,
    name: topicName.trim(),
    weightage: 1,
    status: 'not-started',
  }).catch((err) => console.warn('Could not save topic to Express API:', err));
}

export function deleteTopic(chapterId: string, topicId: string): void {
  syllabusStore.update((prev) =>
    prev.map((c) => {
      if (c.id === chapterId) {
        return { ...c, topics: c.topics.filter((t) => t.id !== topicId) };
      }
      return c;
    })
  );

  api.delete(`/syllabus/topics/${topicId}`)
    .catch((err) => console.warn('Could not delete topic via backend API:', err));
}
