/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AcademicClassLevel = 'Class 6' | 'Class 7' | 'Class 8' | 'Class 9' | 'Class 10' | 'Class 11' | 'Class 12' | 'General';

export type ClassStatusType = 'active' | 'inactive' | 'archived';

export type BatchStatusType = 'active' | 'full' | 'suspended' | 'completed' | 'archived';

export type BoardType = 'West Bengal Board' | 'CBSE';

export type ScheduleStatusType = 
  | 'upcoming' 
  | 'in-progress' 
  | 'completed' 
  | 'cancelled' 
  | 'rescheduled';

export type DayOfWeek = 
  | 'Monday' 
  | 'Tuesday' 
  | 'Wednesday' 
  | 'Thursday' 
  | 'Friday' 
  | 'Saturday' 
  | 'Sunday';

export type RecurrenceType = 
  | 'none' 
  | 'daily' 
  | 'weekly' 
  | 'biweekly' 
  | 'custom_days';

export interface RecurrenceConfig {
  type: RecurrenceType;
  daysOfWeek?: DayOfWeek[];
  endDate?: string;
}

export interface ClassItem {
  teacherId?: string;
  id: string;
  name: string; // e.g. "Class 10 Mathematics"
  academicClass: AcademicClassLevel; // e.g. "Class 10"
  subject: string; // Default: "Mathematics"
  description?: string;
  maxStudents: number;
  batchIds: string[];
  room?: string;
  status: ClassStatusType;
  colorTheme?: 'indigo' | 'emerald' | 'amber' | 'blue' | 'purple' | 'cyan' | 'rose';
  createdAt: string;
  updatedAt: string;
}

export interface BatchItem {
  teacherId?: string;
  id: string; // e.g. "batch_wb_10"
  code: string; // legacy, can keep
  inviteCode: string; // e.g. "WB10XQ" - for students to join
  name: string; // e.g. "Morning Batch A"
  board: BoardType;
  classId: string; // legacy mapping
  className: string; // e.g. "Class 10"
  academicClass: AcademicClassLevel; // e.g. "Class 10"
  studentIds: string[]; // List of student IDs
  capacity: number; // Maximum students, e.g. 35
  room?: string;
  days: DayOfWeek[];
  startTime: string; // e.g. "07:30" (24h) or "07:30 AM"
  endTime: string; // e.g. "08:45" (24h) or "08:45 AM"
  status: BatchStatusType;
  notes?: string;
  attendanceRules?: {
    enabled: boolean;
    minimumPercentage: number;
  };
  driveFolderId?: string;
  driveFolderUrl?: string;
  studyMaterialsFolderId?: string;
  studyMaterialsUrl?: string; // Public view link for students
  homeworkFolderId?: string;
  homeworkUrl?: string; // Public view link for students
  testPapersFolderId?: string;
  testPapersUrl?: string; // Public view link for students
  doubtsFolderId?: string;
  doubtsUrl?: string; // Public view link for students
  feeReceiptsFolderId?: string;
  feeReceiptsUrl?: string; // Private link for Sir
  commonClassResourcesUrl?: string; // Public link for class-wide resources
  createdAt: string;
  updatedAt: string;
}

export interface CancellationInfo {
  cancelledAt: string;
  reason: 'Personal reason' | 'Holiday' | 'Student request' | 'Teacher unavailable' | 'Other';
  note?: string;
}

export interface RescheduleInfo {
  rescheduledAt: string;
  originalDate: string;
  originalStartTime: string;
  originalEndTime: string;
  reason?: string;
}

export interface ScheduleItem {
  teacherId?: string;
  id: string;
  classId: string;
  className: string;
  batchId: string;
  batchName: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "09:00 AM" or "09:00"
  endTime: string; // "10:00 AM" or "10:00"
  durationMinutes: number;
  room?: string;
  topic?: string; // e.g. "Algebra: Quadratic Equations"
  notes?: string;
  recurrence: RecurrenceConfig;
  status: ScheduleStatusType;
  isExtraClass: boolean;
  extraClassReason?: string;
  cancellation?: CancellationInfo;
  reschedule?: RescheduleInfo;
  colorTheme?: 'indigo' | 'emerald' | 'amber' | 'blue' | 'purple' | 'cyan' | 'rose';
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleConflict {
  hasConflict: boolean;
  type?: 'teacher' | 'batch';
  conflictingItem?: ScheduleItem;
  message?: string;
}

export interface ClassStats {
  totalClasses: number;
  activeClasses: number;
  todayClasses: number;
  thisWeekClasses: number;
}

export interface ClassFilters {
  search: string;
  academicClass: 'all' | AcademicClassLevel;
  batchId: 'all' | string;
  status: 'all' | ClassStatusType;
  subject: 'all' | string;
}

export interface RoutineFilters {
  classId: 'all' | string;
  batchId: 'all' | string;
  status: 'all' | ScheduleStatusType;
}

export type RoutineViewMode = 'day' | 'week' | 'month';
