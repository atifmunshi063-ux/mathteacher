/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { StudentDoubt, DoubtStats } from './types';
import {
  getAllDoubts as getServiceDoubts,
  getDoubtsForStudent as getServiceDoubtsForStudent,
  addDoubt,
  answerDoubt,
  subscribeToDoubtsStore,
} from './service';

export const subscribeToDoubtStore = subscribeToDoubtsStore;

export function getAllDoubts(): StudentDoubt[] {
  return getServiceDoubts();
}

export function getDoubtsForStudent(studentId?: string, userEmail?: string, userId?: string): StudentDoubt[] {
  return getServiceDoubtsForStudent(studentId, userEmail, userId);
}

export function askSirDoubt(data: Omit<StudentDoubt, 'id' | 'status' | 'createdAt'>): StudentDoubt {
  return addDoubt(data);
}

export function answerStudentDoubt(doubtId: string, replyText: string): boolean {
  answerDoubt(doubtId, replyText);
  return true;
}



export function getDoubtStats(): DoubtStats {
  const doubts = getAllDoubts();
  const pending = doubts.filter((d) => d.status === 'pending').length;
  return {
    total: doubts.length,
    pending,
    resolved: doubts.length - pending,
  };
}
