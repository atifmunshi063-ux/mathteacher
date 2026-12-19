import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  QuestionPaperItem,
  ExamType,
  ExamStatus,
  ExamFilters,
  ExamStats,
  ExamSection,
  SyllabusCoverage,
  StudentExamSession,
} from './types';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';

const STORAGE_KEY = 'mathteacher_exams_v3';

const SEED_EXAMS: QuestionPaperItem[] = [];

const examsStore = createLocalStore<QuestionPaperItem>(STORAGE_KEY, SEED_EXAMS);

// ─── Backend Sync ────────────────────────────────────────────
export async function syncExamsWithBackend(): Promise<QuestionPaperItem[]> {
  if (!hasStoredToken()) return examsStore.get();
  try {
    const backendExams = await api.get<any[]>('/exams');
    if (Array.isArray(backendExams)) {
      const liveExams: QuestionPaperItem[] = backendExams.map((b: any) => {
        return {
          id: b.id,
          teacherId: b.teacherId || b.teacher_id || undefined,
          title: b.title || '',
          paperCode: b.paperCode || b.paper_code || `EXAM-${String(b.id).slice(-4).toUpperCase()}`,
          academicClass: b.academicClass || b.academic_class || 'Class 10',
          maximumMarks: Number(b.maximumMarks || b.total_marks) || 100,
          passingMarks: Number(b.passingMarks || b.passing_marks) || 40,
          examType: b.examType || b.exam_type || 'Custom',
          status: b.status || 'draft',
          description: b.description || '',
          instructions: b.instructions || '',
          duration: Number(b.duration) || 120,
          sections: b.sections || [],
          syllabusCoverage: b.syllabusCoverage || [],
          targetBatchId: b.targetBatchId || b.batch_id || undefined,
          targetBatchName: b.targetBatchName || b.batch_name || 'General Batch',
          scheduledDate: b.scheduledDate || b.date || new Date().toISOString().split('T')[0],
          scheduledTime: b.scheduledTime || '10:00',
          questionFileType: b.questionFileType || undefined,
          questionFileUrl: b.questionFileUrl || undefined,
          isQuestionPublished: b.isQuestionPublished !== undefined ? b.isQuestionPublished : true,
          publishedAt: b.publishedAt || undefined,
          whitelistedStudentIds: b.whitelistedStudentIds || [],
          liveSessions: b.liveSessions || {},
          createdAt: b.createdAt || b.created_at || new Date().toISOString(),
          updatedAt: b.updatedAt || new Date().toISOString(),
        } as QuestionPaperItem;
      });
      examsStore.set(liveExams);
      return liveExams;
    }
  } catch (err) {
    console.warn('Could not sync exams with backend:', err);
  }
  return examsStore.get();
}

// ─── Subscribe ───────────────────────────────────────────────
export const subscribeToExams = examsStore.subscribe;

// ─── Read ────────────────────────────────────────────────────
export function getAllQuestionPapers(): QuestionPaperItem[] {
  const activeTeacherId = getActiveTeacherId();
  const all = examsStore.get();
  if (!activeTeacherId) return all;
  return all.filter((e) => isOwnedByActiveTeacher(e.teacherId));
}

export function getExamById(id: string): QuestionPaperItem | undefined {
  return getAllQuestionPapers().find((e) => e.id === id);
}

export function getFilteredExams(filters: ExamFilters): QuestionPaperItem[] {
  let exams = getAllQuestionPapers();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    exams = exams.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.paperCode.toLowerCase().includes(q) ||
        e.description?.toLowerCase().includes(q) ||
        e.syllabusCoverage.some(
          (sc) =>
            sc.chapterName.toLowerCase().includes(q) ||
            sc.topicNames.some((t) => t.toLowerCase().includes(q))
        )
    );
  }

  if (filters.academicClass && filters.academicClass !== 'all') {
    exams = exams.filter((e) => e.academicClass === filters.academicClass);
  }

  if (filters.examType && filters.examType !== 'all') {
    exams = exams.filter((e) => e.examType === filters.examType);
  }

  if (filters.status && filters.status !== 'all') {
    exams = exams.filter((e) => e.status === filters.status);
  }

  if (filters.dateRange && filters.dateRange !== 'all') {
    exams = exams.filter((e) => {
      if (!e.scheduledDate) return false;
      const examDate = new Date(e.scheduledDate);
      examDate.setHours(0, 0, 0, 0);
      switch (filters.dateRange) {
        case 'today':
          return examDate.getTime() === today.getTime();
        case 'this_week': {
          const weekEnd = new Date(today);
          weekEnd.setDate(weekEnd.getDate() + 7);
          return examDate >= today && examDate <= weekEnd;
        }
        case 'this_month': {
          return (
            examDate.getMonth() === today.getMonth() &&
            examDate.getFullYear() === today.getFullYear()
          );
        }
        case 'upcoming':
          return examDate >= today;
        case 'past':
          return examDate < today;
        default:
          return true;
      }
    });
  }

  return exams;
}

export function getExamStats(): ExamStats {
  const all = getAllQuestionPapers();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return {
    total: all.length,
    drafts: all.filter((e) => e.status === 'draft').length,
    published: all.filter((e) => e.status === 'published').length,
    completed: all.filter((e) => e.status === 'completed').length,
    cancelled: all.filter((e) => e.status === 'cancelled').length,
    upcoming: all.filter((e) => {
      if (!e.scheduledDate) return false;
      const d = new Date(e.scheduledDate);
      d.setHours(0, 0, 0, 0);
      return d >= today && (e.status === 'published' || e.status === 'draft');
    }).length,
  };
}

// ─── Create ──────────────────────────────────────────────────
export function createExamPaper(
  data: Omit<QuestionPaperItem, 'id' | 'createdAt' | 'updatedAt'>
): QuestionPaperItem {
  const ts = new Date().toISOString();
  const paper: QuestionPaperItem = {
    ...data,
    id: generateSafeId("exam"),
    createdAt: ts,
    updatedAt: ts,
  };
  examsStore.update((prev) => [paper, ...prev]);

  api.post('/exams', {
    ...paper,
    batch_id: paper.targetBatchId || 'general',
    date: paper.scheduledDate,
    total_marks: paper.maximumMarks,
    passing_marks: paper.passingMarks,
  }).catch((err) => console.warn('Could not save exam paper to Express API:', err));

  return paper;
}

// ─── Update ──────────────────────────────────────────────────
export function updateExamPaper(
  id: string,
  updates: Partial<Omit<QuestionPaperItem, 'id' | 'createdAt'>>
): QuestionPaperItem | null {
  let updated: QuestionPaperItem | null = null;
  examsStore.update((prev) =>
    prev.map((e) => {
      if (e.id === id) {
        updated = { ...e, ...updates, updatedAt: new Date().toISOString() };
        return updated;
      }
      return e;
    })
  );

  if (updated) {
    api.put(`/exams/${id}`, { ...updates, updatedAt: new Date().toISOString() })
      .catch((err) => console.warn('Could not update exam paper in Express API:', err));
  }

  return updated;
}

// ─── Delete ──────────────────────────────────────────────────
export function deleteExamPaper(id: string): boolean {
  const before = getAllQuestionPapers().length;
  examsStore.update((prev) => prev.filter((e) => e.id !== id));
  api.delete(`/exams/${id}`).catch((err) => console.warn('Failed to delete exam from Express API:', err));
  return getAllQuestionPapers().length < before;
}

// ─── Status Transitions ─────────────────────────────────────
export function publishExam(id: string): QuestionPaperItem | null {
  return updateExamPaper(id, { status: 'published' });
}

export function completeExam(id: string): QuestionPaperItem | null {
  return updateExamPaper(id, { status: 'completed' });
}

export function cancelExam(id: string): QuestionPaperItem | null {
  return updateExamPaper(id, { status: 'cancelled' });
}

export function updateStudentExamSession(
  examId: string,
  studentId: string,
  sessionData: Partial<StudentExamSession>
): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const prevSession = currentSessions[studentId] || {
        studentId,
        studentName: sessionData.studentName || 'Student',
        rollNumber: sessionData.rollNumber || '',
        status: 'not_started' as const,
        remainingSeconds: (exam.duration || 60) * 60,
        violationCount: 0,
        lastActiveAt: new Date().toISOString(),
      };

      const updatedSession: StudentExamSession = {
        ...prevSession,
        ...sessionData,
        lastActiveAt: new Date().toISOString(),
      };

      updatedSessionsMap = {
        ...currentSessions,
        [studentId]: updatedSession,
      };

      return {
        ...exam,
        liveSessions: updatedSessionsMap,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not sync exam live session to Express API:', err));
  }
}

export function unlockStudentExam(examId: string, studentId: string): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;

      const unlSession: StudentExamSession = {
        ...s,
        status: 'in_exam',
        lockReason: undefined,
        lastActiveAt: new Date().toISOString(),
      };

      updatedSessionsMap = {
        ...currentSessions,
        [studentId]: unlSession,
      };

      return {
        ...exam,
        liveSessions: updatedSessionsMap,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not unlock exam in Express API:', err));
  }
}

export function toggleStudentWhitelist(
  examId: string,
  studentId: string,
  allow: boolean
): void {
  let updatedWhitelist: string[] = [];

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const list = new Set(exam.whitelistedStudentIds || []);
      if (allow) {
        list.add(studentId);
      } else {
        list.delete(studentId);
      }
      updatedWhitelist = Array.from(list);
      return {
        ...exam,
        whitelistedStudentIds: updatedWhitelist,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  api.put(`/exams/${examId}`, {
    whitelistedStudentIds: updatedWhitelist,
    updatedAt: new Date().toISOString(),
  }).catch((err) => console.warn('Could not update exam whitelist in Express API:', err));
}

export function publishExamQuestionPaper(
  examId: string,
  isPublished: boolean
): QuestionPaperItem | null {
  return updateExamPaper(examId, {
    isQuestionPublished: isPublished,
    publishedAt: isPublished ? new Date().toISOString() : undefined,
  });
}

// ─── Direct Realtime Subscription for Exam Monitor ────────────
export function subscribeToLiveExam(
  examId: string,
  callback: (exam: QuestionPaperItem) => void
): () => void {
  const current = getExamById(examId);
  if (current) {
    callback(current);
  }

  const unsubStore = subscribeToExams(() => {
    const live = getExamById(examId);
    if (live) callback(live);
  });

  return unsubStore;
}

// ─── Batch Unlock & Remote Action Engines ──────────────────────
export function unlockAllStudents(examId: string): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const newMap: Record<string, StudentExamSession> = { ...currentSessions };
      const now = new Date().toISOString();

      Object.keys(newMap).forEach((stdId) => {
        if (newMap[stdId].status === 'locked') {
          newMap[stdId] = {
            ...newMap[stdId],
            status: 'in_exam',
            lockReason: undefined,
            lastActiveAt: now,
          };
        }
      });

      updatedSessionsMap = newMap;
      return {
        ...exam,
        liveSessions: newMap,
        updatedAt: now,
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not unlock all students in Express API:', err));
  }
}

export function addStudentExtraTime(
  examId: string,
  studentId: string,
  extraMinutes: number
): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;
  const extraSeconds = extraMinutes * 60;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;

      const newRemaining = Math.max(0, s.remainingSeconds + extraSeconds);
      const updatedSession: StudentExamSession = {
        ...s,
        remainingSeconds: newRemaining,
        status: s.status === 'completed' && newRemaining > 0 ? 'in_exam' : s.status,
        lastActiveAt: new Date().toISOString(),
      };

      updatedSessionsMap = {
        ...currentSessions,
        [studentId]: updatedSession,
      };

      return {
        ...exam,
        liveSessions: updatedSessionsMap,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not add extra time in Express API:', err));
  }
}

export function addBatchExtraTime(examId: string, extraMinutes: number): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;
  const extraSeconds = extraMinutes * 60;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const newMap: Record<string, StudentExamSession> = { ...currentSessions };
      const now = new Date().toISOString();

      Object.keys(newMap).forEach((stdId) => {
        const s = newMap[stdId];
        if (s.status === 'in_exam' || s.status === 'locked') {
          newMap[stdId] = {
            ...s,
            remainingSeconds: s.remainingSeconds + extraSeconds,
            lastActiveAt: now,
          };
        }
      });

      updatedSessionsMap = newMap;
      return {
        ...exam,
        liveSessions: newMap,
        updatedAt: now,
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not add batch extra time in Express API:', err));
  }
}

export function forceCompleteStudentExam(examId: string, studentId: string): void {
  let updatedSessionsMap: Record<string, StudentExamSession> | null = null;

  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;

      const compSession: StudentExamSession = {
        ...s,
        status: 'completed',
        remainingSeconds: 0,
        lastActiveAt: new Date().toISOString(),
      };

      updatedSessionsMap = {
        ...currentSessions,
        [studentId]: compSession,
      };

      return {
        ...exam,
        liveSessions: updatedSessionsMap,
        updatedAt: new Date().toISOString(),
      };
    })
  );

  if (updatedSessionsMap) {
    api.put(`/exams/${examId}`, {
      liveSessions: updatedSessionsMap,
      updatedAt: new Date().toISOString(),
    }).catch((err) => console.warn('Could not force complete student exam in Express API:', err));
  }
}
