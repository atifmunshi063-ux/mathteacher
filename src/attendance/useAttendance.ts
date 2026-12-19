/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AttendanceSession,
  AttendanceRecord,
  AttendanceStats,
  AttendanceSettings,
  StudentAttendanceSummary,
  BatchAttendanceSummary,
  AttendanceFilterState,
  CalendarDateAttendance,
} from './types';
import {
  getAllAttendanceSessions,
  getFilteredAttendanceSessions,
  getAttendanceSessionById,
  checkAttendanceExists,
  getAttendanceRecordsBySession,
  getAttendanceRecordsByStudent,
  saveAttendance,
  deleteAttendanceSession,
  getAttendanceStats,
  getStudentAttendanceSummary,
  getBatchAttendanceSummary,
  getLowAttendanceStudentsList,
  getAttendanceCalendar,
  exportAttendanceToCSV,
  getAttendanceSettings,
  updateAttendanceSettings,
  subscribeToAttendance,
  SaveAttendancePayload,
  syncAttendanceWithBackend,
} from './attendanceService';

export function useAttendance() {
  const [sessions, setSessions] = useState<AttendanceSession[]>(() => getAllAttendanceSessions());
  const [stats, setStats] = useState<AttendanceStats>(() => getAttendanceStats());
  const [settings, setSettings] = useState<AttendanceSettings>(() => getAttendanceSettings());
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setSessions(getAllAttendanceSessions());
    setStats(getAttendanceStats());
    setSettings(getAttendanceSettings());
    setRevision((prev) => prev + 1);
  }, []);

  useEffect(() => {
    // Sync with backend on mount
    syncAttendanceWithBackend().then(() => {
      refresh();
    });

    // Subscribe to internal updates
    const unsubscribe = subscribeToAttendance(() => {
      refresh();
    });

    // Also listen to window event for multi-tab or cross-component sync
    const handleStorage = () => refresh();
    window.addEventListener('mathematics_attendance_changed', handleStorage);
    window.addEventListener('storage', handleStorage);

    return () => {
      unsubscribe();
      window.removeEventListener('mathematics_attendance_changed', handleStorage);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refresh]);

  const handleSaveAttendance = useCallback(
    (payload: SaveAttendancePayload) => {
      const res = saveAttendance(payload);
      refresh();
      return res;
    },
    [refresh]
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      const res = deleteAttendanceSession(sessionId);
      refresh();
      return res;
    },
    [refresh]
  );

  const handleUpdateSettings = useCallback(
    (newSettings: Partial<AttendanceSettings>) => {
      const res = updateAttendanceSettings(newSettings);
      refresh();
      return res;
    },
    [refresh]
  );

  return {
    sessions,
    stats,
    settings,
    revision,
    refresh,
    saveAttendance: handleSaveAttendance,
    deleteSession: handleDeleteSession,
    updateSettings: handleUpdateSettings,
    getSessionById: getAttendanceSessionById,
    checkExists: checkAttendanceExists,
    getFilteredSessions: getFilteredAttendanceSessions,
    getRecordsBySession: getAttendanceRecordsBySession,
    getRecordsByStudent: getAttendanceRecordsByStudent,
    getStudentSummary: getStudentAttendanceSummary,
    getBatchSummary: getBatchAttendanceSummary,
    getLowAttendanceStudents: getLowAttendanceStudentsList,
    getCalendar: getAttendanceCalendar,
    exportCSV: exportAttendanceToCSV,
  };
}
