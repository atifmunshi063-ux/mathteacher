/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AssignmentType =
  | 'Homework'
  | 'Classwork'
  | 'Practice Set'
  | 'Worksheet'
  | 'Revision'
  | 'Project'
  | 'Take-home Test'
  | 'Holiday Homework'
  | string;

export type AssignmentPriority = 'Low' | 'Normal' | 'High';

export type AssignmentStatus =
  | 'Draft'
  | 'Scheduled'
  | 'Active'
  | 'Due Soon'
  | 'Completed'
  | 'Overdue'
  | 'Archived';

export type StudentHomeworkStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted'
  | 'Checked'
  | 'Not Submitted'
  | 'Excused';

export type QuestionBankType =
  | 'MCQ'
  | 'Short'
  | 'Long'
  | 'Numerical'
  | 'Proof'
  | 'Assertion/Reason';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface AssignmentAttachment {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'worksheet' | 'doc';
  mimeType?: string;
  size: string;
  url: string;
  uploadedAt?: string;
}

export interface AssignmentQuestion {
  id: string;
  questionNumber: number;
  questionId?: string; // Reference to Question Bank question if linked
  questionText: string;
  type?: QuestionBankType;
  difficulty?: DifficultyLevel;
  marks: number;
  solution?: string;
  formula?: string;
  hints?: string[];
  commonMistakes?: string[];
  source?: string;
  tags?: string[];
}

export interface AssignmentSolution {
  finalAnswer?: string;
  detailedSolution?: string;
  formula?: string;
  hints?: string[];
  commonMistakes?: string[];
}

export interface StudentSubmissionRecord {
  studentId: string;
  studentName: string;
  rollNumber?: string;
  status: StudentHomeworkStatus;
  submittedDate?: string;
  checkedDate?: string;
  marksObtained?: number;
  feedback?: string;
  notes?: string;
  attachmentUrl?: string;
  fileName?: string;
}

export interface AssignmentProgressSummary {
  totalAssigned: number;
  submitted: number;
  checked: number;
  pending: number; // submitted but not checked, or not yet submitted
  notSubmitted: number;
  excused: number;
  averageMarks?: number;
}

export interface Assignment {
  teacherId?: string;
  id: string;
  assignmentCode: string; // e.g. "HW-0001"
  title: string;
  description: string;
  type: AssignmentType;
  classId: string;
  className: string;
  batchId?: string;
  batchName?: string;
  targetType: 'class' | 'batch' | 'students';
  studentIds: string[]; // Specific students assigned
  chapterId?: string;
  chapterName?: string;
  topicId?: string;
  topicName?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  questions: AssignmentQuestion[];
  attachments: AssignmentAttachment[];
  instructions: string;
  assignedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  expectedMarks: number;
  estimatedTime: string; // e.g. "45 minutes"
  priority: AssignmentPriority;
  status: AssignmentStatus;
  solution: AssignmentSolution;
  teacherNotes?: string;
  studentSubmissions: Record<string, StudentSubmissionRecord>;
  templateId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentTemplate {
  id: string;
  name: string;
  type: AssignmentType;
  classLevel: string;
  subject: string;
  instructions: string;
  estimatedTime: string;
  defaultMarks: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  defaultQuestions?: Partial<AssignmentQuestion>[];
  createdAt: string;
  updatedAt: string;
}

export interface QuestionBankItem {
  id: string;
  title: string;
  questionText: string;
  type: QuestionBankType;
  difficulty: DifficultyLevel;
  marks: number;
  classLevel: string;
  chapterName: string;
  topicName: string;
  tags: string[];
  solution?: string;
  formula?: string;
  hints?: string[];
  usageCount: number;
  options?: string[];
  correctOptionIndex?: number;
}

export interface HomeworkFilters {
  search: string;
  classLevel: string;
  batchId: string;
  type: string;
  status: string;
  priority: string;
  chapter: string;
  dateRange: 'all' | 'today' | 'this_week' | 'this_month' | 'overdue';
}

export type HomeworkSortOption =
  | 'due_soonest'
  | 'due_latest'
  | 'newest'
  | 'oldest'
  | 'highest_marks'
  | 'lowest_marks'
  | 'priority'
  | 'most_questions';

export interface HomeworkStats {
  total: number;
  active: number;
  dueSoon: number;
  overdue: number;
  completed: number;
  drafts: number;
  archived: number;
  totalSubmissionsToReview: number;
}
