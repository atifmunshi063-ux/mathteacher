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
  OfflineDisconnectRecord,
  ExamActivityEvent,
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
          questions: Array.isArray(b.questions) ? b.questions : undefined,
          isSafeExamEnabled: b.isSafeExamEnabled !== undefined ? Boolean(b.isSafeExamEnabled) : undefined,
          maxGraceStrikes: b.maxGraceStrikes !== undefined ? Number(b.maxGraceStrikes) : undefined,
          entryPin: b.entryPin || undefined,
          requiresEntryPin: Boolean(b.requiresEntryPin ?? b.entryPin),
          isQuestionPublished: Boolean(b.isQuestionPublished),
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

// ─── Device ID & Session Token (Single-Device Lock) ───────────
const DEVICE_ID_STORAGE_KEY = 'mec_exam_device_id';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const generated = `dev_${generateSafeId('id')}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev_${generateSafeId('mem')}`;
  }
}

export function createExamSessionToken(deviceId: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${deviceId}_${rand}`;
}

// ─── Server-side Tamper-Proof Session Start / Sync ─────────────
export interface ServerSessionResponse {
  session: StudentExamSession | null;
  serverNowMs: number;
  conflict?: boolean;
  error?: string;
}

export interface SessionSyncPayload {
  status?: StudentExamSession['status'];
  lockReason?: string;
  violationCount?: number;
  tabSwitchCount?: number;
  fullscreenExits?: number;
  currentQuestion?: number;
  answers?: Record<string, string>;
  activityEvents?: ExamActivityEvent[];
  sessionToken?: string;
  isOffline?: boolean;
  offlineDisconnect?: OfflineDisconnectRecord;
  multiMonitorDetected?: boolean;
}

export async function startOrResumeStudentExamSession(
  examId: string,
  student: { id: string; name: string; rollNumber: string },
  defaultDurationSeconds: number,
  options?: {
    sessionToken?: string;
    deviceId?: string;
    multiMonitorDetected?: boolean;
    entryPin?: string;
  }
): Promise<ServerSessionResponse> {
  if (hasStoredToken()) {
    try {
      const res = await api.post<any>(`/exams/${examId}/session/start`, {
        studentId: student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        sessionToken: options?.sessionToken,
        deviceId: options?.deviceId,
        multiMonitorDetected: Boolean(options?.multiMonitorDetected),
        entryPin: options?.entryPin,
      });
      if (res && res.session) {
        updateStudentExamSessionLocal(examId, student.id, res.session);
        return {
          session: res.session as StudentExamSession,
          serverNowMs: Number(res.serverNowMs) || Date.now(),
        };
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      // Surface authoritative 403/429 gate errors (Invalid PIN, Rate Limit, Not Whitelisted, Time Window, Inactive) directly
      if (
        msg.toLowerCase().includes('pin') ||
        msg.toLowerCase().includes('too many') ||
        msg.toLowerCase().includes('whitelisted') ||
        msg.toLowerCase().includes('inactive') ||
        msg.toLowerCase().includes('suspended') ||
        msg.toLowerCase().includes('not started') ||
        msg.toLowerCase().includes('window')
      ) {
        return {
          session: null,
          serverNowMs: Date.now(),
          error: msg,
        };
      }
      console.warn('Could not reach server exam session start endpoint, using local fallback:', err);
    }
  }

  // Fallback for offline / local-only mode: still preserve startedAtMs so refresh won't reset
  const fallbackKey = `mec_exam_start_${examId}_${student.id}`;
  const storedStart = Number(localStorage.getItem(fallbackKey));
  const nowMs = Date.now();
  const startedAtMs = Number.isFinite(storedStart) && storedStart > 0 ? storedStart : nowMs;
  if (!storedStart) {
    try {
      localStorage.setItem(fallbackKey, String(startedAtMs));
    } catch {
      // ignore storage quota errors
    }
  }

  const existingExam = getExamById(examId);
  const existingSession = existingExam?.liveSessions?.[student.id];
  const extraSeconds = Number(existingSession?.extraSeconds) || 0;
  const durationSeconds = Number(existingSession?.durationSeconds) || defaultDurationSeconds;
  const elapsed = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  const remainingSeconds = Math.max(0, durationSeconds + extraSeconds - elapsed);
  const nowIso = new Date(nowMs).toISOString();

  const localSession: StudentExamSession = {
    ...(existingSession || {
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber,
      violationCount: 0,
    }),
    studentId: student.id,
    studentName: student.name,
    rollNumber: student.rollNumber,
    startedAtMs,
    startedAt: existingSession?.startedAt || new Date(startedAtMs).toISOString(),
    durationSeconds,
    extraSeconds,
    remainingSeconds,
    sessionToken: options?.sessionToken || existingSession?.sessionToken,
    deviceId: options?.deviceId || existingSession?.deviceId,
    lastHeartbeatAt: nowIso,
    lastHeartbeatAtMs: nowMs,
    isOffline: false,
    multiMonitorDetected: Boolean(existingSession?.multiMonitorDetected || options?.multiMonitorDetected),
    multiMonitorDetectedAt:
      existingSession?.multiMonitorDetectedAt || (options?.multiMonitorDetected ? nowIso : undefined),
    status: remainingSeconds <= 0 ? 'completed' : (existingSession?.status === 'locked' ? 'locked' : 'in_exam'),
    lastActiveAt: nowIso,
  };

  updateStudentExamSessionLocal(examId, student.id, localSession);
  return { session: localSession, serverNowMs: nowMs };
}

export async function syncStudentExamSession(
  examId: string,
  studentId: string,
  payload: SessionSyncPayload
): Promise<ServerSessionResponse | null> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (hasStoredToken()) {
    try {
      const res = await api.post<any>(`/exams/${examId}/session/sync`, {
        studentId,
        ...payload,
      });
      if (res && res.session) {
        updateStudentExamSessionLocal(examId, studentId, res.session);
        return {
          session: res.session as StudentExamSession,
          serverNowMs: Number(res.serverNowMs) || nowMs,
          conflict: Boolean(res.conflict),
        };
      }
    } catch (err) {
      console.warn('Could not sync student exam session with server:', err);
    }
  }

  // Local fallback mirror so same-device cross-tab listeners also reflect changes
  const existing = getExamById(examId)?.liveSessions?.[studentId];
  if (existing) {
    if (payload.sessionToken && existing.sessionToken && payload.sessionToken !== existing.sessionToken) {
      return { session: existing, serverNowMs: nowMs, conflict: true };
    }
    const prevDisconnects = Array.isArray(existing.offlineDisconnects) ? existing.offlineDisconnects : [];
    const nextDisconnects =
      payload.offlineDisconnect && payload.offlineDisconnect.durationSeconds > 0
        ? [...prevDisconnects, payload.offlineDisconnect].slice(-20)
        : prevDisconnects;
    const prevLog = Array.isArray(existing.activityLog) ? existing.activityLog : [];
    const nextLog = Array.isArray(payload.activityEvents)
      ? [...prevLog, ...payload.activityEvents].slice(-60)
      : prevLog;

    const merged: Partial<StudentExamSession> = {
      status: payload.status || existing.status,
      lockReason: payload.lockReason ?? existing.lockReason,
      violationCount:
        payload.violationCount !== undefined
          ? Math.max(existing.violationCount || 0, payload.violationCount)
          : existing.violationCount,
      tabSwitchCount:
        payload.tabSwitchCount !== undefined
          ? Math.max(existing.tabSwitchCount || 0, payload.tabSwitchCount)
          : existing.tabSwitchCount,
      currentQuestion: payload.currentQuestion ?? existing.currentQuestion,
      connectionStatus: payload.isOffline ? 'disconnected' : 'connected',
      lastHeartbeatAt: nowIso,
      lastHeartbeatAtMs: nowMs,
      isOffline: payload.isOffline ?? false,
      offlineDisconnects: nextDisconnects,
      lastOfflineGapSeconds: payload.offlineDisconnect?.durationSeconds ?? existing.lastOfflineGapSeconds,
      multiMonitorDetected: Boolean(existing.multiMonitorDetected || payload.multiMonitorDetected),
      multiMonitorDetectedAt:
        existing.multiMonitorDetectedAt || (payload.multiMonitorDetected ? nowIso : undefined),
      fullscreenExits: Math.max(Number(existing.fullscreenExits) || 0, Number(payload.fullscreenExits) || 0),
      answers: payload.answers
        ? { ...(existing.answers || {}), ...payload.answers }
        : existing.answers,
      activityLog: nextLog,
      lastActiveAt: nowIso,
      lastActivityAt: nowIso,
    };
    updateStudentExamSessionLocal(examId, studentId, merged);
    return {
      session: { ...existing, ...merged } as StudentExamSession,
      serverNowMs: nowMs,
      conflict: false,
    };
  }
  return null;
}

export async function submitStudentExamSession(
  examId: string,
  studentId: string,
  answers?: Record<string, string>
): Promise<ServerSessionResponse | null> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (hasStoredToken()) {
    try {
      const res = await api.post<any>(`/exams/${examId}/session/submit`, {
        studentId,
        answers,
      });
      if (res && res.session) {
        updateStudentExamSessionLocal(examId, studentId, res.session);
        return {
          session: res.session as StudentExamSession,
          serverNowMs: Number(res.serverNowMs) || nowMs,
        };
      }
    } catch (err) {
      console.warn('Could not submit exam session to server:', err);
    }
  }

  const existing = getExamById(examId)?.liveSessions?.[studentId];
  const merged: Partial<StudentExamSession> = {
    status: 'completed',
    submittedAt: nowIso,
    remainingSeconds: 0,
    remainingTime: 0,
    connectionStatus: 'connected',
    isOffline: false,
    answers: answers ? { ...(existing?.answers || {}), ...answers } : existing?.answers,
    lastActiveAt: nowIso,
    lastActivityAt: nowIso,
  };
  updateStudentExamSessionLocal(examId, studentId, merged);
  return { session: { ...(existing || {} as StudentExamSession), ...merged }, serverNowMs: nowMs };
}

export async function fetchMyExamSession(examId: string): Promise<ServerSessionResponse | null> {
  if (!hasStoredToken()) return null;
  try {
    const res = await api.get<any>(`/exams/${examId}/my-session`);
    if (res && res.session) {
      updateStudentExamSessionLocal(examId, res.session.studentId, res.session);
    }
    return {
      session: (res?.session as StudentExamSession) || null,
      serverNowMs: Number(res?.serverNowMs) || Date.now(),
    };
  } catch (err) {
    console.warn('Could not fetch student exam session:', err);
    return null;
  }
}

export async function fetchExamLiveStatus(examId: string): Promise<{
  sessions: Record<string, StudentExamSession & { activityCount?: number; offlineDisconnectCount?: number }>;
  serverNowMs: number;
} | null> {
  if (!hasStoredToken()) return null;
  try {
    const res = await api.get<any>(`/exams/${examId}/live-status`);
    if (res?.sessions && typeof res.sessions === 'object') {
      return {
        sessions: res.sessions,
        serverNowMs: Number(res.serverNowMs) || Date.now(),
      };
    }
  } catch (err) {
    console.warn('Could not fetch lightweight live-status:', err);
  }
  return null;
}

export async function fetchStudentActivityLog(
  examId: string,
  studentId: string
): Promise<ExamActivityEvent[]> {
  if (!hasStoredToken()) return [];
  try {
    const res = await api.get<any>(`/exams/${examId}/sessions/${studentId}/activity`);
    return Array.isArray(res?.activityLog) ? res.activityLog : [];
  } catch (err) {
    console.warn('Could not fetch student activity log:', err);
    return [];
  }
}

export async function fetchExamSessions(examId: string): Promise<{
  sessions: Record<string, StudentExamSession>;
  serverNowMs: number;
} | null> {
  if (!hasStoredToken()) return null;
  try {
    const res = await api.get<any>(`/exams/${examId}/sessions`);
    if (res?.sessions && typeof res.sessions === 'object') {
      applyServerLiveSessions(examId, res.sessions);
      return {
        sessions: res.sessions as Record<string, StudentExamSession>,
        serverNowMs: Number(res.serverNowMs) || Date.now(),
      };
    }
  } catch (err) {
    console.warn('Could not fetch teacher exam sessions:', err);
  }
  return null;
}

export function generateRandomFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function setExamEntryPin(
  examId: string,
  pin: string | undefined
): QuestionPaperItem | null {
  const cleanPin = pin && /^\d{4}$/.test(pin.trim()) ? pin.trim() : undefined;
  return updateExamPaper(examId, {
    entryPin: cleanPin,
    requiresEntryPin: Boolean(cleanPin),
  });
}

function updateStudentExamSessionLocal(
  examId: string,
  studentId: string,
  sessionData: Partial<StudentExamSession>
): void {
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

      return {
        ...exam,
        liveSessions: {
          ...currentSessions,
          [studentId]: {
            ...prevSession,
            ...sessionData,
            lastActiveAt: sessionData.lastActiveAt || new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };
    })
  );
}

export interface ProtectedPaperPayload {
  questionFileUrl?: string;
  questionFileType?: 'pdf' | 'image';
  questions?: QuestionPaperItem['questions'];
}

export async function fetchProtectedExamPaper(examId: string): Promise<ProtectedPaperPayload | null> {
  if (!hasStoredToken()) return null;
  try {
    const res = await api.get<ProtectedPaperPayload>(`/exams/${examId}/paper`);
    return res || null;
  } catch (err) {
    console.warn('Could not fetch protected exam paper:', err);
    return null;
  }
}

function applyServerLiveSessions(examId: string, liveSessions: Record<string, StudentExamSession>): void {
  examsStore.update((prev) =>
    prev.map((exam) =>
      exam.id === examId
        ? { ...exam, liveSessions, updatedAt: new Date().toISOString() }
        : exam
    )
  );
}

export function updateStudentExamSession(
  examId: string,
  studentId: string,
  sessionData: Partial<StudentExamSession>
): void {
  // Update local store immediately for responsive UI
  updateStudentExamSessionLocal(examId, studentId, sessionData);

  // Use transactional per-student sync endpoint instead of overwriting full liveSessions map
  syncStudentExamSession(examId, studentId, {
    status: sessionData.status,
    lockReason: sessionData.lockReason,
    violationCount: sessionData.violationCount,
    sessionToken: sessionData.sessionToken,
    isOffline: sessionData.isOffline,
    multiMonitorDetected: sessionData.multiMonitorDetected,
  }).catch((err) => console.warn('Could not sync student exam session:', err));
}

export function unlockStudentExam(examId: string, studentId: string): void {
  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;
      return {
        ...exam,
        liveSessions: {
          ...currentSessions,
          [studentId]: {
            ...s,
            status: 'in_exam',
            lockReason: undefined,
            lastActiveAt: new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };
    })
  );

  api.post<any>(`/exams/${examId}/session/teacher-action`, {
    action: 'unlock_student',
    studentId,
  })
    .then((res) => {
      if (res?.liveSessions) applyServerLiveSessions(examId, res.liveSessions);
    })
    .catch((err) => console.warn('Could not unlock exam atomically:', err));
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

// ─── Narrow Live Subscriptions (Zero Full Exam-List Polling) ───
export function subscribeToMyExamSession(
  examId: string,
  studentId: string,
  callback: (session: StudentExamSession | null, serverNowMs: number) => void
): () => void {
  const initial = getExamById(examId)?.liveSessions?.[studentId] || null;
  if (initial) callback(initial, Date.now());

  const unsubStore = subscribeToExams(() => {
    const live = getExamById(examId)?.liveSessions?.[studentId] || null;
    if (live) callback(live, Date.now());
  });

  // Narrow single-document poll every 8s (only when tab visible)
  let inFlight = false;
  const pollTimer = setInterval(() => {
    if (inFlight || !hasStoredToken()) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    inFlight = true;
    fetchMyExamSession(examId)
      .then((res) => {
        if (res) callback(res.session, res.serverNowMs);
      })
      .finally(() => {
        inFlight = false;
      });
  }, 8000);

  return () => {
    unsubStore();
    clearInterval(pollTimer);
  };
}

export function subscribeToTeacherExamSessions(
  examId: string,
  callback: (sessions: Record<string, StudentExamSession & { activityCount?: number; offlineDisconnectCount?: number }>, serverNowMs: number) => void
): () => void {
  const current = getExamById(examId);
  if (current) callback(current.liveSessions || {}, Date.now());

  // Initial lightweight live-status fetch (no full answers/activityLog/PDFs)
  if (hasStoredToken()) {
    fetchExamLiveStatus(examId).then((res) => {
      if (res) callback(res.sessions, res.serverNowMs);
    });
  }

  // Optimized 12-second polling (down from 5s/6s -> 50%+ fewer reads)
  let inFlight = false;
  const pollTimer = setInterval(() => {
    if (inFlight || !hasStoredToken()) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    inFlight = true;
    fetchExamLiveStatus(examId)
      .then((res) => {
        if (res) callback(res.sessions, res.serverNowMs);
      })
      .finally(() => {
        inFlight = false;
      });
  }, 12000);

  return () => {
    clearInterval(pollTimer);
  };
}

// Backward-compatible wrapper using narrow store subscription
export function subscribeToLiveExam(
  examId: string,
  callback: (exam: QuestionPaperItem) => void
): () => void {
  const current = getExamById(examId);
  if (current) callback(current);

  const unsubStore = subscribeToExams(() => {
    const live = getExamById(examId);
    if (live) callback(live);
  });

  return unsubStore;
}

// ─── Batch Unlock & Remote Action Engines (Atomic Transactions) ─
export function unlockAllStudents(examId: string): void {
  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const newMap: Record<string, StudentExamSession> = { ...currentSessions };
      const now = new Date().toISOString();
      Object.keys(newMap).forEach((stdId) => {
        if (newMap[stdId].status === 'locked') {
          newMap[stdId] = { ...newMap[stdId], status: 'in_exam', lockReason: undefined, lastActiveAt: now };
        }
      });
      return { ...exam, liveSessions: newMap, updatedAt: now };
    })
  );

  api.post<any>(`/exams/${examId}/session/teacher-action`, { action: 'unlock_all' })
    .then((res) => {
      if (res?.liveSessions) applyServerLiveSessions(examId, res.liveSessions);
    })
    .catch((err) => console.warn('Could not unlock all students atomically:', err));
}

export function addStudentExtraTime(
  examId: string,
  studentId: string,
  extraMinutes: number
): void {
  const extraSeconds = extraMinutes * 60;
  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;
      const newRemaining = Math.max(0, s.remainingSeconds + extraSeconds);
      return {
        ...exam,
        liveSessions: {
          ...currentSessions,
          [studentId]: {
            ...s,
            remainingSeconds: newRemaining,
            extraSeconds: (Number(s.extraSeconds) || 0) + extraSeconds,
            status: s.status === 'completed' && newRemaining > 0 ? 'in_exam' : s.status,
            lastActiveAt: new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };
    })
  );

  api.post<any>(`/exams/${examId}/session/teacher-action`, {
    action: 'add_extra_time',
    studentId,
    extraMinutes,
  })
    .then((res) => {
      if (res?.liveSessions) applyServerLiveSessions(examId, res.liveSessions);
    })
    .catch((err) => console.warn('Could not add extra time atomically:', err));
}

export function addBatchExtraTime(examId: string, extraMinutes: number): void {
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
            extraSeconds: (Number(s.extraSeconds) || 0) + extraSeconds,
            lastActiveAt: now,
          };
        }
      });
      return { ...exam, liveSessions: newMap, updatedAt: now };
    })
  );

  api.post<any>(`/exams/${examId}/session/teacher-action`, {
    action: 'add_batch_extra_time',
    extraMinutes,
  })
    .then((res) => {
      if (res?.liveSessions) applyServerLiveSessions(examId, res.liveSessions);
    })
    .catch((err) => console.warn('Could not add batch extra time atomically:', err));
}

export function forceCompleteStudentExam(examId: string, studentId: string): void {
  examsStore.update((prev) =>
    prev.map((exam) => {
      if (exam.id !== examId) return exam;
      const currentSessions = exam.liveSessions || {};
      const s = currentSessions[studentId];
      if (!s) return exam;
      return {
        ...exam,
        liveSessions: {
          ...currentSessions,
          [studentId]: {
            ...s,
            status: 'completed',
            remainingSeconds: 0,
            lastActiveAt: new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };
    })
  );

  api.post<any>(`/exams/${examId}/session/teacher-action`, {
    action: 'force_complete',
    studentId,
  })
    .then((res) => {
      if (res?.liveSessions) applyServerLiveSessions(examId, res.liveSessions);
    })
    .catch((err) => console.warn('Could not force complete student exam atomically:', err));
}
