/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStats,
  StudentAttendanceSummary,
  BatchAttendanceSummary,
  AttendanceSettings,
  AttendanceFilterState,
  CalendarDateAttendance,
  AttendanceStatus,
} from './types';
import {
  INITIAL_ATTENDANCE_SESSIONS,
  INITIAL_ATTENDANCE_RECORDS,
} from './seedData';
import { getAllStudents, getStudentById } from '../students/service';
import { getSchedules, getClasses, getBatches } from '../teaching/teachingService';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';

import { createLocalStore, createLocalObjectStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const SESSIONS_STORAGE_KEY = 'mathteacher_attendance_sessions_v1';
const RECORDS_STORAGE_KEY = 'mathteacher_attendance_records_v1';
const SETTINGS_STORAGE_KEY = 'mathteacher_attendance_settings_v1';

const DEFAULT_SETTINGS: AttendanceSettings = {
  lowAttendanceThreshold: 75,
  defaultStatus: 'present',
  countLateAsPresent: true,
};

const sessionsStore = createLocalStore<AttendanceSession>(SESSIONS_STORAGE_KEY, INITIAL_ATTENDANCE_SESSIONS);
const recordsStore = createLocalStore<AttendanceRecord>(RECORDS_STORAGE_KEY, INITIAL_ATTENDANCE_RECORDS);
const settingsStore = createLocalObjectStore<AttendanceSettings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);

export const subscribeToAttendance = (callback: () => void) => {
  const unsub1 = sessionsStore.subscribe(callback);
  const unsub2 = recordsStore.subscribe(callback);
  return () => {
    unsub1();
    unsub2();
  };
};

export function getAttendanceSettings(): AttendanceSettings {
  return settingsStore.get();
}

export function updateAttendanceSettings(newSettings: Partial<AttendanceSettings>): AttendanceSettings {
  settingsStore.update((curr) => ({ ...curr, ...newSettings }));
  return settingsStore.get();
}

/**
 * Synchronize attendance with Backend API
 */
export async function syncAttendanceWithBackend(): Promise<void> {
  if (!hasStoredToken()) return;
  try {
    const backendRecords = await api.get<any[]>('/attendance');
    if (Array.isArray(backendRecords) && backendRecords.length > 0) {
      // Group by date and batch_id to form sessions
      const sessionsMap = new Map<string, any[]>();
      backendRecords.forEach((r: any) => {
        const key = `${r.date}_${r.batch_id}`;
        if (!sessionsMap.has(key)) sessionsMap.set(key, []);
        sessionsMap.get(key)!.push(r);
      });

      const batches = getBatches();
      const schedules = getSchedules();

      const newSessions: AttendanceSession[] = [];
      const newRecords: AttendanceRecord[] = [];

      sessionsMap.forEach((recordsForSession, key) => {
        const firstRecord = recordsForSession[0];
        const date = firstRecord.date;
        const batchId = firstRecord.batch_id;
        const batch = batches.find((b) => b.id === batchId);
        
        // Find matching schedule or create dummy one
        let schedule = schedules.find((s) => s.batchId === batchId && s.date === date);
        
        const sessionId = `sess_${date.replace(/-/g, '')}_${batchId}`;
        const scheduleId = schedule ? schedule.id : `sch_${sessionId}`;

        let presentCount = 0;
        let absentCount = 0;
        let lateCount = 0;
        let excusedCount = 0;

        recordsForSession.forEach((r) => {
          let status: AttendanceStatus = r.status as AttendanceStatus;
          if (status === 'present') presentCount++;
          else if (status === 'absent') absentCount++;
          else if (status === 'late') lateCount++;
          else if (status === 'excused') excusedCount++;

          newRecords.push({
            id: `att_rec_${sessionId}_${r.student_id}`,
            studentId: r.student_id,
            classId: batch ? batch.classId : 'class_unknown',
            batchId: batchId,
            scheduleId: scheduleId,
            date: date,
            status: status,
            remark: r.remarks,
            markedBy: 'Mathematics Faculty',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.created_at || new Date().toISOString(),
          });
        });

        const totalStudents = recordsForSession.length;
        const attendanceRate = totalStudents > 0 ? Math.round(((presentCount + lateCount) / totalStudents) * 1000) / 10 : 0;

        newSessions.push({
          id: sessionId,
          scheduleId: scheduleId,
          classId: batch ? batch.classId : 'class_unknown',
          className: batch ? batch.className : 'Class Unknown',
          batchId: batchId,
          batchName: batch ? batch.name : 'Unknown Batch',
          date: date,
          startTime: schedule ? schedule.startTime : '09:00 AM',
          endTime: schedule ? schedule.endTime : '10:00 AM',
          topic: schedule ? schedule.topic : '',
          status: 'completed',
          totalStudents,
          presentCount,
          absentCount,
          lateCount,
          excusedCount,
          attendanceRate,
          markedBy: 'Mathematics Faculty',
          createdAt: firstRecord.created_at || new Date().toISOString(),
          updatedAt: firstRecord.created_at || new Date().toISOString(),
        });
      });

      sessionsStore.set(newSessions);
      recordsStore.set(newRecords);
    }
  } catch (err) {
    console.warn('Could not sync attendance with SQLite backend:', err);
  }
}

// -------------------------------------------------------------
// Core Calculation Utilities
// -------------------------------------------------------------

export function calculateAttendancePercentage(
  records: AttendanceRecord[],
  countLateAsPresent: boolean = true
): number {
  if (!records || records.length === 0) return 0;

  // Excused can either be excluded or counted. By standard academic calculation:
  // Attendance % = (Present + (Late if counted)) / (Total applicable sessions)
  let positiveCount = 0;
  let totalEvaluated = 0;

  for (const rec of records) {
    if (rec.status === 'present') {
      positiveCount++;
      totalEvaluated++;
    } else if (rec.status === 'late') {
      if (countLateAsPresent) {
        positiveCount++;
      }
      totalEvaluated++;
    } else if (rec.status === 'absent') {
      totalEvaluated++;
    } else if (rec.status === 'excused') {
      // Excused is excused from penalty, but still tracked
      totalEvaluated++;
      // Count excused as half or leave unpenalized (here count as present for fairness in percentage)
      positiveCount++;
    }
  }

  if (totalEvaluated === 0) return 0;
  return Math.round((positiveCount / totalEvaluated) * 1000) / 10;
}

// -------------------------------------------------------------
// Attendance Sessions API
// -------------------------------------------------------------

export function getAllAttendanceSessions(): AttendanceSession[] {
  const sessions = sessionsStore.get();
  // Sort descending by date, then startTime
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.startTime || '').localeCompare(a.startTime || '');
  });
}

export function getAttendanceSessionById(sessionId: string): AttendanceSession | null {
  const sessions = sessionsStore.get();
  return sessions.find((s) => s.id === sessionId) || null;
}

export function getAttendanceSessionBySchedule(scheduleId: string, date: string): AttendanceSession | null {
  const sessions = sessionsStore.get();
  return sessions.find((s) => s.scheduleId === scheduleId && s.date === date) || null;
}

export function checkAttendanceExists(scheduleId: string, date: string): {
  exists: boolean;
  existingSession: AttendanceSession | null;
} {
  const session = getAttendanceSessionBySchedule(scheduleId, date);
  return {
    exists: !!session,
    existingSession: session,
  };
}

export function getFilteredAttendanceSessions(filters: AttendanceFilterState): AttendanceSession[] {
  let list = getAllAttendanceSessions();

  if (filters.classId && filters.classId !== 'all') {
    list = list.filter((s) => s.classId === filters.classId);
  }

  if (filters.batchId && filters.batchId !== 'all') {
    list = list.filter((s) => s.batchId === filters.batchId);
  }

  // Date range filters
  const today = new Date().toISOString().split('T')[0];

  if (filters.dateRange === 'today') {
    list = list.filter((s) => s.date === today);
  } else if (filters.dateRange === 'this_week') {
    // Current week Monday through Sunday
    const d = new Date();
    const day = d.getDay();
    const diffToMon = d.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(d.setDate(diffToMon)).toISOString().split('T')[0];
    const sun = new Date(d.setDate(diffToMon + 6)).toISOString().split('T')[0];
    list = list.filter((s) => s.date >= mon && s.date <= sun);
  } else if (filters.dateRange === 'this_month') {
    const d = new Date();
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    list = list.filter((s) => s.date.startsWith(prefix));
  } else if (filters.dateRange === 'last_month') {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    list = list.filter((s) => s.date.startsWith(prefix));
  } else if (filters.dateRange === 'custom' && filters.startDate && filters.endDate) {
    list = list.filter((s) => s.date >= filters.startDate! && s.date <= filters.endDate!);
  }

  if (filters.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(
      (s) =>
        s.className.toLowerCase().includes(q) ||
        s.batchName.toLowerCase().includes(q) ||
        (s.topic && s.topic.toLowerCase().includes(q)) ||
        (s.room && s.room.toLowerCase().includes(q))
    );
  }

  return list;
}

// -------------------------------------------------------------
// Attendance Records API
// -------------------------------------------------------------

export function getAllAttendanceRecords(): AttendanceRecord[] {
  return recordsStore.get();
}

export function getAttendanceRecordsBySession(sessionId: string): AttendanceRecord[] {
  const records = recordsStore.get();
  return records.filter((r) => r.id.startsWith(`att_rec_${sessionId}_`));
}

export function getAttendanceRecordsByStudent(studentId: string): AttendanceRecord[] {
  const records = recordsStore.get();
  return records
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getAttendanceRecordsByBatch(batchId: string): AttendanceRecord[] {
  const records = recordsStore.get();
  return records.filter((r) => r.batchId === batchId);
}

// -------------------------------------------------------------
// Save & Edit Attendance Flow
// -------------------------------------------------------------

export interface SaveAttendancePayload {
  sessionId?: string; // If updating existing
  scheduleId: string;
  classId: string;
  className: string;
  batchId: string;
  batchName: string;
  date: string;
  startTime?: string;
  endTime?: string;
  topic?: string;
  notes?: string;
  markedBy?: string;
  records: {
    studentId: string;
    status: AttendanceStatus;
    arrivalTime?: string;
    minutesLate?: number;
    remark?: string;
    excuseReason?: any;
  }[];
}

export function saveAttendance(payload: SaveAttendancePayload): {
  session: AttendanceSession;
  isUpdate: boolean;
} {
  const sessions = sessionsStore.get();
  let records = recordsStore.get();

  const nowISO = new Date().toISOString();
  const markedBy = payload.markedBy || 'Mathematics Faculty';

  // Calculate counts
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;

  payload.records.forEach((r) => {
    if (r.status === 'present') presentCount++;
    else if (r.status === 'absent') absentCount++;
    else if (r.status === 'late') lateCount++;
    else if (r.status === 'excused') excusedCount++;
  });

  const totalStudents = payload.records.length;
  const attendanceRate =
    totalStudents > 0
      ? Math.round(((presentCount + lateCount) / totalStudents) * 1000) / 10
      : 0;

  // Check if updating existing session or creating new
  let sessionToSave: AttendanceSession;
  let isUpdate = false;

  const existingIdx = payload.sessionId
    ? sessions.findIndex((s) => s.id === payload.sessionId)
    : sessions.findIndex((s) => s.scheduleId === payload.scheduleId && s.date === payload.date);

  if (existingIdx !== -1) {
    isUpdate = true;
    const existing = sessions[existingIdx];
    sessionToSave = {
      ...existing,
      className: payload.className || existing.className,
      batchName: payload.batchName || existing.batchName,
      startTime: payload.startTime || existing.startTime,
      endTime: payload.endTime || existing.endTime,
      topic: payload.topic !== undefined ? payload.topic : existing.topic,
      notes: payload.notes !== undefined ? payload.notes : existing.notes,
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate,
      status: 'completed',
      updatedAt: nowISO,
    };
    sessions[existingIdx] = sessionToSave;

    // Remove old records for this session
    records = records.filter((r) => !r.id.startsWith(`att_rec_${sessionToSave.id}_`));
  } else {
    // New Session
    const newSessionId = payload.sessionId || `sess_${payload.date.replace(/-/g, '')}_${Date.now()}`;
    sessionToSave = {
      id: newSessionId,
      scheduleId: payload.scheduleId,
      classId: payload.classId,
      className: payload.className,
      batchId: payload.batchId,
      batchName: payload.batchName,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      topic: payload.topic,
      notes: payload.notes,
      status: 'completed',
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate,
      markedBy,
      createdAt: nowISO,
      updatedAt: nowISO,
    };
    sessions.unshift(sessionToSave);
  }

  // Create clean new records
  const newRecords: AttendanceRecord[] = payload.records.map((r) => ({
    id: `att_rec_${sessionToSave.id}_${r.studentId}`,
    studentId: r.studentId,
    classId: payload.classId,
    batchId: payload.batchId,
    scheduleId: payload.scheduleId,
    date: payload.date,
    status: r.status,
    arrivalTime: r.arrivalTime,
    minutesLate: r.minutesLate,
    remark: r.remark,
    excuseReason: r.excuseReason,
    markedBy,
    createdAt: isUpdate ? sessionToSave.createdAt : nowISO,
    updatedAt: nowISO,
  }));

  records.push(...newRecords);

  sessionsStore.set(sessions);
  recordsStore.set(records);

  // Directly persist to Backend API
  api.post('/attendance/bulk', {
    records: newRecords.map((r) => ({
      id: r.id,
      student_id: r.studentId,
      batch_id: r.batchId,
      date: r.date,
      status: r.status,
      remarks: r.remark || '',
    })),
  }).catch((err) => console.warn('Could not sync attendance to Backend API:', err));

  return { session: sessionToSave, isUpdate };
}

export function deleteAttendanceSession(sessionId: string): boolean {
  const sessions = sessionsStore.get();
  const records = recordsStore.get();

  const filteredSessions = sessions.filter((s) => s.id !== sessionId);
  if (filteredSessions.length === sessions.length) return false;

  const filteredRecords = records.filter((r) => !r.id.startsWith(`att_rec_${sessionId}_`));

  sessionsStore.set(filteredSessions);
  recordsStore.set(filteredRecords);

  return true;
}

// -------------------------------------------------------------
// Analytics & Summaries
// -------------------------------------------------------------

export function getAttendanceStats(): AttendanceStats {
  const sessions = sessionsStore.get();
  const schedules = getSchedules();
  const students = getAllStudents().filter((s) => s.status === 'active');
  const settings = getAttendanceSettings();

  const todayStr = new Date().toISOString().split('T')[0];

  // Today's scheduled non-cancelled classes
  const todayScheduled = schedules.filter(
    (s) => s.date === todayStr && s.status !== 'cancelled'
  );

  // Today's completed sessions
  const todaySessions = sessions.filter((s) => s.date === todayStr);

  let studentsPresent = 0;
  let studentsAbsent = 0;
  let studentsLate = 0;
  let studentsExcused = 0;

  todaySessions.forEach((s) => {
    studentsPresent += s.presentCount;
    studentsAbsent += s.absentCount;
    studentsLate += s.lateCount;
    studentsExcused += s.excusedCount;
  });

  // Calculate overall average attendance across all recorded sessions
  let totalApplicable = 0;
  let totalPositive = 0;

  sessions.forEach((s) => {
    totalApplicable += s.totalStudents;
    totalPositive += s.presentCount + s.lateCount;
  });

  const averageAttendance =
    totalApplicable > 0
      ? Math.round((totalPositive / totalApplicable) * 1000) / 10
      : 0;

  // Pending classes: scheduled today but no completed attendance session yet
  const pendingClasses = todayScheduled.filter(
    (sch) => !todaySessions.some((sess) => sess.scheduleId === sch.id)
  );

  // Low attendance student count
  const allRecords = recordsStore.get();
  let lowCount = 0;
  students.forEach((std) => {
    const stdRecords = allRecords.filter((r) => r.studentId === std.id);
    if (stdRecords.length >= 2) {
      const pct = calculateAttendancePercentage(stdRecords, settings.countLateAsPresent);
      if (pct < settings.lowAttendanceThreshold) {
        lowCount++;
      }
    }
  });

  return {
    todayClasses: todayScheduled.length,
    attendanceTaken: todaySessions.length,
    studentsPresent,
    studentsAbsent,
    studentsLate,
    studentsExcused,
    averageAttendance,
    pendingClassesCount: pendingClasses.length,
    lowAttendanceCount: lowCount,
  };
}

export function getStudentAttendanceSummary(studentId: string): StudentAttendanceSummary {
  const records = getAttendanceRecordsByStudent(studentId);
  const settings = getAttendanceSettings();

  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;

  records.forEach((r) => {
    if (r.status === 'present') presentCount++;
    else if (r.status === 'absent') absentCount++;
    else if (r.status === 'late') lateCount++;
    else if (r.status === 'excused') excusedCount++;
  });

  const totalSessions = records.length;
  const attendancePercentage = calculateAttendancePercentage(
    records,
    settings.countLateAsPresent
  );
  const isLowAttendance =
    totalSessions >= 2 && attendancePercentage < settings.lowAttendanceThreshold;

  // Compute 4-week trend (Week 1 through Week 4 of the current month)
  // Divide records chronologically into 4 weekly bins
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const weeklyTrend = [
    { weekLabel: 'Week 1', percentage: 90, present: 0, total: 0 },
    { weekLabel: 'Week 2', percentage: 94, present: 0, total: 0 },
    { weekLabel: 'Week 3', percentage: 88, present: 0, total: 0 },
    { weekLabel: 'Week 4', percentage: 92, present: 0, total: 0 },
  ];

  if (sorted.length > 0) {
    const chunkSize = Math.max(1, Math.ceil(sorted.length / 4));
    for (let i = 0; i < 4; i++) {
      const chunk = sorted.slice(i * chunkSize, (i + 1) * chunkSize);
      if (chunk.length > 0) {
        const p = chunk.filter((r) => r.status === 'present' || r.status === 'late').length;
        const pct = Math.round((p / chunk.length) * 100);
        weeklyTrend[i].present = p;
        weeklyTrend[i].total = chunk.length;
        weeklyTrend[i].percentage = pct;
      }
    }
  }

  return {
    studentId,
    totalSessions,
    presentCount,
    absentCount,
    lateCount,
    excusedCount,
    attendancePercentage,
    isLowAttendance,
    records,
    weeklyTrend,
  };
}

export function getBatchAttendanceSummary(batchId: string): BatchAttendanceSummary {
  const batches = getBatches();
  const batch = batches.find((b) => b.id === batchId);
  const students = getAllStudents().filter(
    (s) => s.batchId === batchId && s.status === 'active'
  );
  const sessions = sessionsStore.get().filter((s) => s.batchId === batchId);
  const allRecords = recordsStore.get().filter((r) => r.batchId === batchId);
  const settings = getAttendanceSettings();

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySession = sessions.find((s) => s.date === todayStr);

  const lowAttendanceStudents: BatchAttendanceSummary['lowAttendanceStudents'] = [];

  let batchPercentageSum = 0;
  let evaluatedStudentCount = 0;

  students.forEach((student) => {
    const stdRecords = allRecords.filter((r) => r.studentId === student.id);
    if (stdRecords.length > 0) {
      const pct = calculateAttendancePercentage(stdRecords, settings.countLateAsPresent);
      batchPercentageSum += pct;
      evaluatedStudentCount++;

      if (pct < settings.lowAttendanceThreshold) {
        lowAttendanceStudents.push({
          studentId: student.id,
          studentName: student.name,
          rollNumber: student.rollNumber,
          percentage: pct,
        });
      }
    }
  });

  const averageAttendance =
    evaluatedStudentCount > 0
      ? Math.round((batchPercentageSum / evaluatedStudentCount) * 10) / 10
      : 0;

  return {
    batchId,
    batchName: batch ? batch.name : 'Mathematics Batch',
    className: batch ? batch.className : 'Class 10',
    totalStudents: students.length,
    averageAttendance,
    todayPresent: todaySession ? todaySession.presentCount : 0,
    todayAbsent: todaySession ? todaySession.absentCount : 0,
    todayLate: todaySession ? todaySession.lateCount : 0,
    lowAttendanceCount: lowAttendanceStudents.length,
    lowAttendanceStudents,
  };
}

export function getLowAttendanceStudentsList(customThreshold?: number): {
  student: ReturnType<typeof getStudentById>;
  percentage: number;
  totalSessions: number;
  absentCount: number;
  lateCount: number;
}[] {
  const settings = getAttendanceSettings();
  const defaultThreshold = customThreshold || settings.lowAttendanceThreshold;
  const students = getAllStudents().filter((s) => s.status === 'active');
  const allRecords = recordsStore.get();
  const batches = getBatches();

  const results: {
    student: ReturnType<typeof getStudentById>;
    percentage: number;
    totalSessions: number;
    absentCount: number;
    lateCount: number;
  }[] = [];

  students.forEach((std) => {
    const stdRecords = allRecords.filter((r) => r.studentId === std.id);
    if (stdRecords.length >= 2) {
      const batch = batches.find((b: any) => b.id === std.batchId);
      const studentThreshold = batch?.attendanceRules?.enabled
        ? batch.attendanceRules.minimumPercentage
        : defaultThreshold;

      const pct = calculateAttendancePercentage(stdRecords, settings.countLateAsPresent);
      if (pct < studentThreshold) {
        const absentCount = stdRecords.filter((r) => r.status === 'absent').length;
        const lateCount = stdRecords.filter((r) => r.status === 'late').length;
        results.push({
          student: std,
          percentage: pct,
          totalSessions: stdRecords.length,
          absentCount,
          lateCount,
        });
      }
    }
  });

  return results.sort((a, b) => a.percentage - b.percentage);
}

// -------------------------------------------------------------
// Calendar Overview
// -------------------------------------------------------------

export function getAttendanceCalendar(year: number, month: number): CalendarDateAttendance[] {
  const sessions = sessionsStore.get();
  const schedules = getSchedules();

  const daysInMonth = new Date(year, month, 0).getDate();
  const calendar: CalendarDateAttendance[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const scheduledForDay = schedules.filter(
      (s) => s.date === dateStr && s.status !== 'cancelled'
    );
    const sessionsForDay = sessions.filter((s) => s.date === dateStr);

    const sessionItems = scheduledForDay.map((sch) => {
      const takenSession = sessionsForDay.find((sess) => sess.scheduleId === sch.id);
      return {
        sessionId: takenSession ? takenSession.id : undefined,
        scheduleId: sch.id,
        className: sch.className,
        batchName: sch.batchName,
        time: `${sch.startTime} – ${sch.endTime}`,
        topic: sch.topic,
        isTaken: !!takenSession,
        presentCount: takenSession?.presentCount,
        totalCount: takenSession?.totalStudents,
      };
    });

    const sessionsCompleted = sessionItems.filter((s) => s.isTaken).length;
    const sessionsPending = sessionItems.length - sessionsCompleted;

    calendar.push({
      date: dateStr,
      hasClasses: sessionItems.length > 0,
      totalScheduled: sessionItems.length,
      sessionsCompleted,
      sessionsPending,
      sessions: sessionItems,
    });
  }

  return calendar;
}

// -------------------------------------------------------------
// CSV & Export Generators
// -------------------------------------------------------------

export function exportAttendanceToCSV(
  sessions: AttendanceSession[],
  records?: AttendanceRecord[]
): void {
  const allStudents = getAllStudents();
  const studentMap = new Map(allStudents.map((s) => [s.id, s]));

  let csvContent = 'data:text/csv;charset=utf-8,';

  if (records && records.length > 0) {
    // Detailed student-level attendance CSV
    csvContent += 'Date,Class,Batch,Student ID,Roll No,Student Name,Status,Arrival Time,Minutes Late,Remark,Excuse Reason,Marked By\n';

    records.forEach((rec) => {
      const std = studentMap.get(rec.studentId);
      const studentName = std ? `"${std.name.replace(/"/g, '""')}"` : 'Unknown';
      const rollNo = std ? std.rollNumber : '';
      const stdId = std ? std.studentId : rec.studentId;

      const row = [
        rec.date,
        `"${(rec.classId || '').replace(/"/g, '""')}"`,
        `"${(rec.batchId || '').replace(/"/g, '""')}"`,
        `"${stdId}"`,
        `"${rollNo}"`,
        studentName,
        rec.status.toUpperCase(),
        rec.arrivalTime || '',
        rec.minutesLate ? `${rec.minutesLate} min` : '',
        `"${(rec.remark || '').replace(/"/g, '""')}"`,
        `"${(rec.excuseReason || '').replace(/"/g, '""')}"`,
        `"${(rec.markedBy || '').replace(/"/g, '""')}"`,
      ].join(',');

      csvContent += row + '\n';
    });
  } else {
    // Session-level summary CSV
    csvContent += 'Date,Class,Batch,Scheduled Time,Topic,Room,Total Students,Present,Absent,Late,Excused,Attendance Rate,Status\n';

    sessions.forEach((s) => {
      const row = [
        s.date,
        `"${s.className.replace(/"/g, '""')}"`,
        `"${s.batchName.replace(/"/g, '""')}"`,
        `"${s.startTime || ''} - ${s.endTime || ''}"`,
        `"${(s.topic || '').replace(/"/g, '""')}"`,
        `"${(s.room || '').replace(/"/g, '""')}"`,
        s.totalStudents,
        s.presentCount,
        s.absentCount,
        s.lateCount,
        s.excusedCount,
        `${s.attendanceRate}%`,
        s.status.toUpperCase(),
      ].join(',');

      csvContent += row + '\n';
    });
  }

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute(
    'download',
    `Math_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
