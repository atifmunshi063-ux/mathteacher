/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import {
  ClassItem,
  BatchItem,
  ScheduleItem,
  ClassStats,
  ScheduleConflict,
} from './types';
import {
  getClasses,
  getClassById,
  createClass,
  updateClass,
  archiveClass,
  getBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  addStudentsToBatch,
  removeStudentFromBatch,
  getSchedules,
  getSchedulesForDate,
  getSchedulesForRange,
  createSchedule,
  updateSchedule,
  cancelSchedule,
  rescheduleClass,
  detectScheduleConflict,
  previewMonthlyRoutineRollover,
  copyRoutineToMonth,
  getTeachingStats,
  getNextUpcomingClass,
  subscribeToTeachingStore,
  NextClassCountdown,
  syncBatchesWithBackend,
} from './teachingService';

export function useTeaching() {
  const [classes, setClasses] = useState<ClassItem[]>(() => getClasses());
  const [batches, setBatches] = useState<BatchItem[]>(() => getBatches());
  const [schedules, setSchedules] = useState<ScheduleItem[]>(() => getSchedules());
  const [stats, setStats] = useState<ClassStats>(() => getTeachingStats());
  const [nextClass, setNextClass] = useState<NextClassCountdown | null>(() => getNextUpcomingClass());

  const refresh = useCallback(() => {
    setClasses(getClasses());
    setBatches(getBatches());
    setSchedules(getSchedules());
    setStats(getTeachingStats());
    setNextClass(getNextUpcomingClass());
  }, []);

  useEffect(() => {
    const refreshState = () => {
      refresh();
    };

    syncBatchesWithBackend().then(() => {
      refreshState();
    });

    const unsubscribe = subscribeToTeachingStore(() => {
      refreshState();
    });

    // Also update countdown every minute for real-time accuracy
    const timer = setInterval(() => {
      setNextClass(getNextUpcomingClass());
    }, 60000);

    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [refresh]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySchedules = schedules.filter((s) => s.date === todayStr);

  return {
    classes,
    batches,
    schedules,
    todaySchedules,
    stats,
    nextClass,
    refresh,

    // Methods
    getClassById,
    createClass,
    updateClass,
    archiveClass,

    getBatchById,
    createBatch,
    updateBatch,
    deleteBatch,
    addStudentsToBatch,
    removeStudentFromBatch,

    getSchedulesForDate,
    getSchedulesForRange,
    createSchedule,
    updateSchedule,
    cancelSchedule,
    rescheduleClass,
    detectScheduleConflict,
    previewMonthlyRoutineRollover,
    copyRoutineToMonth,
  };
}
