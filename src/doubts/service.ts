/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StudentDoubt as Doubt } from './types';
import { INITIAL_DOUBTS } from './data';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';
import { getAllStudents } from '../students/service';

const STORAGE_KEY = 'mathteacher_doubts';

const doubtsStore = createLocalStore<Doubt>(STORAGE_KEY, INITIAL_DOUBTS);

export const subscribeToDoubtsStore = doubtsStore.subscribe;

export async function syncDoubtsWithBackend(): Promise<Doubt[]> {
  if (!hasStoredToken()) return doubtsStore.get();
  try {
    const live = await api.get<any[]>('/doubts');
    if (Array.isArray(live)) {
      const mapped: Doubt[] = live.map((d: any) => ({
        id: d.id,
        studentId: d.student_id || d.studentId,
        studentName: d.student_name || d.studentName || 'Student',
        className: d.className || 'Class 10',
        batchName: d.batchName || 'Class 10 - Algebra',
        topic: d.topic || 'Mathematics Problem',
        questionText: d.question || d.questionText,
        attachmentUrl: d.attachment_url || d.attachmentUrl || undefined,
        status: d.status || 'pending',
        createdAt: d.created_at || d.createdAt || new Date().toISOString(),
        sirReply: d.answer || d.sirReply || undefined,
      }));
      doubtsStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync doubts from backend API:', err);
  }
  return doubtsStore.get();
}

if (typeof window !== 'undefined') {
  syncDoubtsWithBackend();
}

export function getAllDoubts(): Doubt[] {
  const all = doubtsStore.get();
  const activeTeacherId = getActiveTeacherId();
  if (!activeTeacherId) return all;
  const myStudentIds = new Set(getAllStudents().map((s) => s.id));
  return all.filter((d) => myStudentIds.has(d.studentId) || isOwnedByActiveTeacher((d as any).teacherId));
}

export function getDoubtsForStudent(studentId?: string, userEmail?: string, userId?: string): Doubt[] {
  const all = getAllDoubts();
  const cleanEmail = userEmail?.toLowerCase().trim();
  return all.filter((d) => {
    if (userId && (d.studentUserId === userId || d.studentId === userId)) return true;
    if (cleanEmail && d.studentEmail && d.studentEmail.toLowerCase().trim() === cleanEmail) return true;
    if (studentId && (d.studentId === studentId || (d as any).student_id === studentId)) return true;
    return false;
  });
}

export function addDoubt(doubtData: Omit<Doubt, 'id' | 'status' | 'createdAt' | 'repliedAt' | 'sirReply'>): Doubt {
  const now = new Date();
  const newDoubt: Doubt = {
    ...doubtData,
    id: `dbt_${Date.now()}`,
    status: 'pending',
    createdAt: now.toISOString(),
  };
  doubtsStore.update(doubts => [newDoubt, ...doubts]);

  // Sync to backend API
  api.post('/doubts', {
    id: newDoubt.id,
    student_id: newDoubt.studentId,
    batch_id: (newDoubt as any).batchId || null,
    question: newDoubt.questionText,
    latex_formula: (newDoubt as any).latexFormula || '',
    topic: newDoubt.topic || 'Mathematics Problem',
  }).catch((err) => console.warn('Could not sync doubt to Express API:', err));

  return newDoubt;
}

export function answerDoubt(id: string, sirReply: string): void {
  const now = new Date();
  doubtsStore.update(doubts => doubts.map((d) => {
    if (d.id === id) {
      return {
        ...d,
        status: 'resolved',
        sirReply,
        repliedAt: now.toISOString(),
      };
    }
    return d;
  }));

  // Sync resolution to backend API
  api.put(`/doubts/${id}/resolve`, {
    answer: sirReply,
  }).catch((err) => console.warn('Could not sync doubt resolution to Express API:', err));
}

