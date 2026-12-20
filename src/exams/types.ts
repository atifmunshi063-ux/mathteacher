/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ExamType =
  | 'Unit Test'
  | 'Mid-Term'
  | 'Final'
  | 'Weekly Test'
  | 'Practice Test'
  | 'Board Mock'
  | 'Custom';

export type ExamStatus = 'draft' | 'published' | 'completed' | 'cancelled';

export interface ExamSection {
  id: string;
  name: string; // e.g. "Section A — Objective", "Section B — Short Answer"
  marks: number;
  questionCount: number;
  instructions?: string;
}

export interface SyllabusCoverage {
  chapterName: string;
  topicNames: string[];
}

export interface ExamQuestionOption {
  id: string; // Canonical option ID
  text: string;
}

export interface ExamQuestionItem {
  id: string; // Canonical question ID
  prompt: string;
  options: ExamQuestionOption[];
  marks?: number;
  correctOptionId?: string;
}

export interface OfflineDisconnectRecord {
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

export interface SelfieSnapshotRecord {
  capturedAt: string;
  dataUrl: string; // Low-resolution JPEG data URL
}

export interface StudentExamSession {
  studentId: string;
  studentName: string;
  rollNumber: string;
  status: 'not_started' | 'in_exam' | 'locked' | 'completed';
  startedAt?: string;
  startedAtMs?: number; // Authoritative server timestamp (epoch ms)
  durationSeconds?: number; // Base exam duration in seconds
  extraSeconds?: number; // Extra time granted by teacher
  remainingSeconds: number;
  violationCount: number;
  lockReason?: string;
  lastActiveAt: string;

  // Single-device session lock
  sessionToken?: string;
  deviceId?: string;

  // Heartbeat & offline disconnect tracking
  lastHeartbeatAt?: string;
  lastHeartbeatAtMs?: number;
  isOffline?: boolean;
  offlineDisconnects?: OfflineDisconnectRecord[];
  lastOfflineGapSeconds?: number;

  // Multi-monitor detection (desktop)
  multiMonitorDetected?: boolean;
  multiMonitorDetectedAt?: string;

  // Fullscreen exits count (for student risk badge)
  fullscreenExits?: number;

  // Synced MCQ answers keyed by canonical question ID
  answers?: Record<string, string>;

  // Periodic selfie snapshots (optional remote/online exams only)
  selfieSnapshots?: SelfieSnapshotRecord[];
}

export interface QuestionPaperItem {
  teacherId?: string;
  id: string;
  title: string;
  paperCode: string;
  academicClass: string;
  maximumMarks: number;
  passingMarks: number;
  examType: ExamType;
  status: ExamStatus;
  description?: string;
  instructions?: string;
  duration: number; // in minutes
  sections: ExamSection[];
  syllabusCoverage: SyllabusCoverage[];
  targetBatchId?: string;
  targetBatchName?: string;
  scheduledDate?: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  room?: string;

  // Safe Exam & Exam Centre Features
  questionFileUrl?: string; // PDF or Image URL / base64 / Drive link
  questionFileType?: 'pdf' | 'image';
  questions?: ExamQuestionItem[]; // Optional structured/MCQ items for per-student shuffling
  isSafeExamEnabled?: boolean;
  maxGraceStrikes?: number; // Defaults to 3; zero-grace instant lock after limit
  requirePeriodicSelfie?: boolean; // Optional (default false) — remote/online exams only
  entryPin?: string; // Optional 4-digit classroom entry PIN (stripped for students)
  requiresEntryPin?: boolean; // Exposed to students so UI prompts for PIN without leaking it
  whitelistedStudentIds?: string[]; // Student IDs permitted by Sir
  isQuestionPublished?: boolean; // Published for revision & download after exam
  publishedAt?: string;
  liveSessions?: Record<string, StudentExamSession>;

  createdAt: string;
  updatedAt: string;
}

export interface ExamFilters {
  search: string;
  academicClass: string;
  examType: string;
  status: string;
  dateRange: 'all' | 'today' | 'this_week' | 'this_month' | 'upcoming' | 'past';
}

export interface ExamStats {
  total: number;
  drafts: number;
  published: number;
  completed: number;
  cancelled: number;
  upcoming: number;
}
