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

export interface StudentExamSession {
  studentId: string;
  studentName: string;
  rollNumber: string;
  status: 'not_started' | 'in_exam' | 'locked' | 'completed';
  startedAt?: string;
  remainingSeconds: number;
  violationCount: number;
  lockReason?: string;
  lastActiveAt: string;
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
  isSafeExamEnabled?: boolean;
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
