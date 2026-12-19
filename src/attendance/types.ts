/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type ExcuseReason = 
  | 'Medical' 
  | 'Family reason' 
  | 'Official leave' 
  | 'Teacher-approved' 
  | 'Other';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  batchId: string;
  scheduleId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  arrivalTime?: string; // e.g., "06:15 PM"
  minutesLate?: number; // e.g., 15
  remark?: string;
  excuseReason?: ExcuseReason;
  markedBy: string; // e.g., "Mathematics Faculty"
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceSession {
  id: string;
  scheduleId: string;
  classId: string;
  className: string;
  batchId: string;
  batchName: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  topic?: string;
  room?: string;
  status: 'completed' | 'draft';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number; // e.g. 91.5 (%)
  notes?: string;
  markedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceStats {
  todayClasses: number;
  attendanceTaken: number;
  studentsPresent: number;
  studentsAbsent: number;
  studentsLate: number;
  studentsExcused: number;
  averageAttendance: number; // percentage, e.g. 92
  pendingClassesCount: number;
  lowAttendanceCount: number;
}

export interface StudentAttendanceSummary {
  studentId: string;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendancePercentage: number;
  isLowAttendance: boolean; // below threshold
  records: AttendanceRecord[];
  weeklyTrend: {
    weekLabel: string;
    percentage: number;
    present: number;
    total: number;
  }[];
}

export interface BatchAttendanceSummary {
  batchId: string;
  batchName: string;
  className: string;
  totalStudents: number;
  averageAttendance: number;
  todayPresent: number;
  todayAbsent: number;
  todayLate: number;
  lowAttendanceCount: number;
  lowAttendanceStudents: {
    studentId: string;
    studentName: string;
    rollNumber: string;
    percentage: number;
  }[];
}

export interface AttendanceSettings {
  lowAttendanceThreshold: number; // Default 75 (%)
  defaultStatus: AttendanceStatus; // Default 'present'
  countLateAsPresent: boolean; // Default true (in calculating attendance rate)
}

export interface AttendanceFilterState {
  search: string;
  status: 'all' | AttendanceStatus | 'unmarked';
  classId: 'all' | string;
  batchId: 'all' | string;
  dateRange: 'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom';
  startDate?: string;
  endDate?: string;
}

export interface CalendarDateAttendance {
  date: string;
  hasClasses: boolean;
  totalScheduled: number;
  sessionsCompleted: number;
  sessionsPending: number;
  sessions: {
    sessionId?: string;
    scheduleId: string;
    className: string;
    batchName: string;
    time: string;
    topic?: string;
    isTaken: boolean;
    presentCount?: number;
    totalCount?: number;
  }[];
}
