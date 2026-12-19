/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Authentication & RBAC Types
export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'admin' | 'teacher' | 'student' | 'parent';

export interface UserProfileDocument {
  uid: string;
  name: string;
  email: string;
  role: 'teacher' | 'student';
  createdAt: any;
  student_id?: string | null;
  status?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  student_id?: string | null;
  status?: string;
}

// Navigation and Layout Types
export type NavCategory = 
  | 'Overview' 
  | 'Teaching' 
  | 'Mathematics' 
  | 'Management' 
  | 'Productivity' 
  | 'Insights' 
  | 'System';

export interface NavItem {
  id: string;
  label: string;
  category: NavCategory;
  iconName: string;
  badge?: string | number;
  badgeColor?: 'indigo' | 'emerald' | 'amber' | 'blue' | 'rose';
  targetStep?: number;
  description?: string;
}

// Teacher Profile (Local temporary state, architected for future auth)
export interface TeacherProfile {
  id: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  institution: string;
  avatarInitials: string;
}

// Statistics Types
export type StatChangeType = 'increase' | 'decrease' | 'neutral';

export interface StatItem {
  id: string;
  key: 'students' | 'classes' | 'attendance' | 'homework' | 'exams' | 'syllabus' | 'fees';
  title: string;
  value: string | number;
  unit?: string;
  label: string;
  subtext: string;
  change?: string;
  changeType?: StatChangeType;
  mathSymbol: string;
}

// Today's Schedule Types
export type ClassStatus = 'upcoming' | 'in-progress' | 'completed';

export interface ScheduledClass {
  id: string;
  time: string;
  endTime: string;
  classGrade: string; // e.g. "Class 10"
  subject: string; // "Mathematics"
  topic: string; // e.g. "Algebra: Quadratic Equations"
  studentCount: number;
  status: ClassStatus;
  notes?: string;
}

// Upcoming Types
export interface UpcomingExam {
  id: string;
  title: string;
  classGrade: string;
  topic: string;
  date: string;
  time: string;
  durationMinutes: number;
  totalMarks: number;
  status: 'scheduled' | 'draft';
}

export interface ImportantDate {
  id: string;
  title: string;
  category: 'assignment' | 'meeting' | 'extra_class' | 'exam';
  dateLabel: string;
  urgency: 'high' | 'medium' | 'normal';
  description?: string;
}

// Syllabus Progress Types
export interface SyllabusTopic {
  id: string;
  topic: string;
  classGrade: string;
  progressPercentage: number;
  completedUnits: number;
  totalUnits: number;
  status: 'completed' | 'in-progress' | 'not-started';
}

// Recent Activity Types
export type ActivityType = 
  | 'completed_class' 
  | 'question_bank' 
  | 'attendance' 
  | 'document' 
  | 'marks';

export interface ActivityItem {
  id: string;
  dateGroup: string; // 'Today' | 'Yesterday' | '2 days ago'
  time: string;
  actionText: string;
  type: ActivityType;
  meta?: string;
}

// Quick Actions
export interface QuickActionItem {
  id: string;
  label: string;
  iconName: string;
  description: string;
  stepName: string;
  colorScheme: 'indigo' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple' | 'cyan' | 'teal';
}

// Mathematics Quick Panel Types
export interface MathFormula {
  id: string;
  name: string;
  latex: string;
  context: string;
  category: string;
}

export interface MathConstant {
  symbol: string;
  name: string;
  value: string;
  description: string;
}

export interface PerformanceDataPoint {
  day: string;
  score: number;
  target: number;
  attendanceRate: number;
}

/* =========================================================================
 * FUTURE FIREBASE FIRESTORE ARCHITECTURE TYPES
 * Compatible with future steps:
 * teachers/{teacherId}, students/{studentId}, classes/{classId}, etc.
 * ========================================================================= */

export interface TeacherDocument {
  teacherId: string;
  fullName: string;
  email: string;
  subjectSpecialization: string[];
  assignedClassIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudentDocument {
  studentId: string;
  rollNumber: string;
  fullName: string;
  classId: string;
  guardianContact: string;
  activeStatus: boolean;
}

export interface ClassDocument {
  classId: string;
  grade: string;
  section: string;
  academicYear: string;
  totalStudents: number;
  subject: string;
}

export interface AttendanceDocument {
  attendanceId: string;
  classId: string;
  date: string;
  presentStudentIds: string[];
  absentStudentIds: string[];
  totalPresent: number;
}

export interface ExamDocument {
  examId: string;
  title: string;
  classId: string;
  scheduledDate: string;
  maxMarks: number;
  passingMarks: number;
}

export interface QuestionDocument {
  questionId: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questionText: string;
  correctAnswer: string;
}

export interface NoteDocument {
  noteId: string;
  title: string;
  content: string;
  classId?: string;
  tags: string[];
}

export interface DocumentRecord {
  documentId: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  category: 'syllabus' | 'worksheet' | 'test_paper';
}

export interface ResultDocument {
  resultId: string;
  examId: string;
  studentId: string;
  marksObtained: number;
  grade: string;
}
