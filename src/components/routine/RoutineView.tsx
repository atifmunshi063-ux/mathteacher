/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarPlus,
  Filter,
  Layers,
  Sparkles,
  CalendarClock,
  Clock,
  Flag,
  FileSpreadsheet,
  BookOpen,
  Copy,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useTeaching } from '../../teaching/useTeaching';
import { useExams } from '../../exams/useExams';
import { useHomework } from '../../homework/useHomework';
import { ScheduleItem } from '../../teaching/types';
import { QuestionPaperItem } from '../../exams/types';
import { Assignment } from '../../homework/types';
import {
  getAllHolidays,
  AcademicHoliday,
} from './academicCalendarData';
import { RoutineWeekView } from './RoutineWeekView';
import { RoutineDayView } from './RoutineDayView';
import { RoutineMonthView } from './RoutineMonthView';
import { CreateScheduleModal } from './CreateScheduleModal';
import { ScheduleDetailsModal } from './ScheduleDetailsModal';
import { RescheduleModal } from './RescheduleModal';
import { CancelScheduleModal } from './CancelScheduleModal';
import { AddHolidayModal } from './AddHolidayModal';
import { NextClassWidget } from './NextClassWidget';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { useStudentContext } from '../../student-portal/StudentContext';

interface RoutineViewProps {
  onNavigateToBatch?: (batchId: string) => void;
  onNavigateToExam?: (examId?: string) => void;
  onNavigateToHomework?: (homeworkId?: string) => void;
}

type EventTypeFilter = 'all' | 'classes' | 'exams' | 'homework' | 'holidays';

export const RoutineView: React.FC<RoutineViewProps> = ({
  onNavigateToBatch,
  onNavigateToExam,
  onNavigateToHomework,
}) => {
  const { user } = useAuth();
  const { role, activeStudent } = useStudentContext();
  const isStudent = role === 'student' || user?.role === 'STUDENT' || user?.role === 'student';

  const {
    classes,
    batches,
    schedules,
    stats,
    nextClass,
    createSchedule,
    updateSchedule,
    rescheduleClass,
    cancelSchedule,
    previewMonthlyRoutineRollover,
    copyRoutineToMonth,
  } = useTeaching();

  const { papers: exams } = useExams();
  const { allAssignments: homework } = useHomework();

  // Active view: 'week' | 'day' | 'month'
  const [activeView, setActiveView] = useState<'week' | 'day' | 'month'>('week');

  // Selected date state
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  // Filters
  const [classFilter, setClassFilter] = useState<string>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [eventTypeFilter, setEventTypeFilter] = useState<EventTypeFilter>('all');

  // Holidays state
  const [holidays, setHolidays] = useState<AcademicHoliday[]>(() => getAllHolidays());

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [quickDate, setQuickDate] = useState<string | undefined>(undefined);
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleItem | null>(null);
  const [scheduleToReschedule, setScheduleToReschedule] = useState<ScheduleItem | null>(null);
  const [scheduleToCancel, setScheduleToCancel] = useState<ScheduleItem | null>(null);
  const [isRolloverModalOpen, setIsRolloverModalOpen] = useState(false);
  const [rolloverMessage, setRolloverMessage] = useState<string | null>(null);

  const sourceMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const nextMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  const targetMonthKey = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const sourceMonthLabel = currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const targetMonthLabel = nextMonthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const rolloverPreview = useMemo(
    () => (isRolloverModalOpen ? previewMonthlyRoutineRollover(sourceMonthKey, targetMonthKey) : null),
    [isRolloverModalOpen, previewMonthlyRoutineRollover, sourceMonthKey, targetMonthKey, schedules]
  );

  // Derive Week Days (Monday to Sunday) for current week
  const weekDays = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay();
    const diffToMon = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diffToMon));

    const todayStr = new Date().toISOString().split('T')[0];
    const days: { dateStr: string; dayName: string; dayNumber: number; isToday: boolean }[] = [];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    for (let i = 0; i < 7; i++) {
      const target = new Date(monday);
      target.setDate(monday.getDate() + i);
      const dateStr = target.toISOString().split('T')[0];
      days.push({
        dateStr,
        dayName: dayNames[i],
        dayNumber: target.getDate(),
        isToday: dateStr === todayStr,
      });
    }
    return days;
  }, [currentDate]);

  // Date formatted headers
  const dateHeader = useMemo(() => {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    if (activeView === 'month') {
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }

    if (activeView === 'week') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.dateStr} – ${last.dateStr}`;
    }

    // Day
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [activeView, currentDate, weekDays]);

  // Date Navigation handlers
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (activeView === 'day') {
      d.setDate(d.getDate() - 1);
    } else if (activeView === 'week') {
      d.setDate(d.getDate() - 7);
    } else {
      d.setMonth(d.getMonth() - 1);
    }
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (activeView === 'day') {
      d.setDate(d.getDate() + 1);
    } else if (activeView === 'week') {
      d.setDate(d.getDate() + 7);
    } else {
      d.setMonth(d.getMonth() + 1);
    }
    setCurrentDate(d);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Filtered schedules
  const filteredSchedules = useMemo(() => {
    if (eventTypeFilter !== 'all' && eventTypeFilter !== 'classes') return [];
    return schedules.filter((s) => {
      if (isStudent && activeStudent) {
        const matchesBatch = !s.batchId || s.batchId === activeStudent.batchId;
        const matchesClass = !s.className || s.className.includes(activeStudent.className);
        if (!matchesBatch && !matchesClass) return false;
      }
      const matchClass = classFilter === 'all' || s.classId === classFilter;
      const matchBatch = batchFilter === 'all' || s.batchId === batchFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchClass && matchBatch && matchStatus;
    });
  }, [schedules, classFilter, batchFilter, statusFilter, eventTypeFilter, isStudent, activeStudent]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    if (eventTypeFilter !== 'all' && eventTypeFilter !== 'exams') return [];
    return (exams as QuestionPaperItem[]).filter((e) => {
      if (isStudent && activeStudent) {
        const matchesBatch = !e.targetBatchId || e.targetBatchId === activeStudent.batchId;
        const matchesClass = !e.academicClass || e.academicClass.includes(activeStudent.className);
        if (!matchesBatch && !matchesClass) return false;
      }
      if (batchFilter !== 'all' && e.targetBatchId && e.targetBatchId !== batchFilter) return false;
      return Boolean(e.scheduledDate);
    });
  }, [exams, batchFilter, eventTypeFilter, isStudent, activeStudent]);

  // Filtered homework
  const filteredHomework = useMemo(() => {
    if (eventTypeFilter !== 'all' && eventTypeFilter !== 'homework') return [];
    return homework.filter((h) => {
      if (isStudent && activeStudent) {
        const matchesBatch = !h.batchId || h.batchId === activeStudent.batchId;
        const matchesClass = !h.className || h.className.includes(activeStudent.className);
        if (!matchesBatch && !matchesClass) return false;
      }
      if (batchFilter !== 'all' && h.batchId && h.batchId !== batchFilter) return false;
      return Boolean(h.dueDate);
    });
  }, [homework, batchFilter, eventTypeFilter, isStudent, activeStudent]);

  // Filtered holidays
  const filteredHolidays = useMemo(() => {
    if (eventTypeFilter !== 'all' && eventTypeFilter !== 'holidays') return [];
    return holidays;
  }, [holidays, eventTypeFilter]);

  const currentDateStr = currentDate.toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
              Timetable & Academic Calendar
            </span>
            <span className="text-xs text-slate-400">Class Scheduling, Exams & Holiday Tracker</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Teaching Routine & Academic Calendar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organize regular lectures, track scheduled examinations, homework deadlines, and academic breaks.
          </p>
        </div>

        {!isStudent && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              id="btn-copy-routine-next-month"
              variant="secondary"
              size="sm"
              onClick={() => setIsRolloverModalOpen(true)}
              icon={<Copy className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
            >
              Copy Routine → Next Month
            </Button>
            <Button
              id="btn-open-holiday-modal"
              variant="secondary"
              size="sm"
              onClick={() => setIsHolidayModalOpen(true)}
              icon={<Flag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            >
              Mark Holiday / Off-Day
            </Button>
            <Button
              id="btn-open-schedule-class"
              variant="primary"
              size="sm"
              onClick={() => {
                setQuickDate(currentDateStr);
                setIsCreateModalOpen(true);
              }}
              icon={<CalendarPlus className="w-3.5 h-3.5" />}
            >
              Schedule Class
            </Button>
          </div>
        )}
      </div>

      {/* Rollover Success Feedback Banner */}
      {rolloverMessage && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 text-xs font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{rolloverMessage}</span>
          </div>
          <button
            onClick={() => setRolloverMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Next Class Live Highlight Widget */}
      <NextClassWidget
        nextClass={nextClass}
        onViewRoutine={() => {}}
      />

      {/* Routine Controls Bar: View Switcher, Date Navigation & Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: View Switcher (Day / Week / Month) */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 self-start">
            <button
              onClick={() => setActiveView('day')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'day'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Day
            </button>
            <button
              onClick={() => setActiveView('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'week'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Week
            </button>
            <button
              onClick={() => setActiveView('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'month'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Month
            </button>
          </div>

          {/* Center: Date Navigation (Prev, Today, Next) */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={handleToday}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Today
            </button>

            <button
              onClick={handleNext}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 ml-2 font-mono">
              {dateHeader}
            </span>
          </div>

          {/* Right: Event Summary Counts */}
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-3">
            <span>
              Sessions: <strong className="text-indigo-600 dark:text-indigo-400 font-mono">{filteredSchedules.length}</strong>
            </span>
            <span>•</span>
            <span>
              Exams: <strong className="text-rose-600 dark:text-rose-400 font-mono">{filteredExams.length}</strong>
            </span>
            <span>•</span>
            <span>
              Deadlines: <strong className="text-amber-600 dark:text-amber-400 font-mono">{filteredHomework.length}</strong>
            </span>
          </div>
        </div>

        {/* Filter Pills row: Event Type Switcher */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 overflow-x-auto scrollbar-none">
          <span className="text-xs text-slate-400 font-medium mr-1 shrink-0">Filter Events:</span>
          {(
            [
              { key: 'all', label: 'All Calendar Events' },
              { key: 'classes', label: 'Classes & Sessions' },
              { key: 'exams', label: 'Exams & Tests' },
              { key: 'homework', label: 'Homework Deadlines' },
              { key: 'holidays', label: 'Holidays & Breaks' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setEventTypeFilter(t.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                eventTypeFilter === t.key
                  ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Filter dropdowns row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            >
              <option value="all">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.board})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Routine Views */}
      {activeView === 'week' && (
        <RoutineWeekView
          currentWeekDays={weekDays}
          schedules={filteredSchedules}
          exams={filteredExams}
          homework={filteredHomework}
          holidays={filteredHolidays}
          onSelectSchedule={(sch) => setSelectedSchedule(sch)}
          onSelectExam={(exam) => {
            if (onNavigateToExam) onNavigateToExam(exam.id);
          }}
          onSelectHomework={(hw) => {
            if (onNavigateToHomework) onNavigateToHomework(hw.id);
          }}
          onQuickScheduleSlot={
            isStudent
              ? undefined
              : (dateStr) => {
                  setQuickDate(dateStr);
                  setIsCreateModalOpen(true);
                }
          }
        />
      )}

      {activeView === 'day' && (
        <RoutineDayView
          dateStr={currentDateStr}
          schedules={filteredSchedules}
          exams={filteredExams}
          homework={filteredHomework}
          holidays={filteredHolidays}
          onSelectSchedule={(sch) => setSelectedSchedule(sch)}
          onSelectExam={(exam) => {
            if (onNavigateToExam) onNavigateToExam(exam.id);
          }}
          onSelectHomework={(hw) => {
            if (onNavigateToHomework) onNavigateToHomework(hw.id);
          }}
          onReschedule={isStudent ? undefined : (sch) => setScheduleToReschedule(sch)}
          onCancel={isStudent ? undefined : (sch) => setScheduleToCancel(sch)}
          onScheduleClass={
            isStudent
              ? undefined
              : () => {
                  setQuickDate(currentDateStr);
                  setIsCreateModalOpen(true);
                }
          }
        />
      )}

      {activeView === 'month' && (
        <RoutineMonthView
          currentDate={currentDate}
          schedules={filteredSchedules}
          exams={filteredExams}
          homework={filteredHomework}
          holidays={filteredHolidays}
          onSelectDate={(dateStr) => {
            setCurrentDate(new Date(dateStr));
            setActiveView('day');
          }}
          onSelectSchedule={(sch) => setSelectedSchedule(sch)}
          onSelectExam={(exam) => {
            if (onNavigateToExam) onNavigateToExam(exam.id);
          }}
          onSelectHomework={(hw) => {
            if (onNavigateToHomework) onNavigateToHomework(hw.id);
          }}
        />
      )}

      {/* Routine Timetable Legend */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-800 dark:text-slate-200">Calendar Key:</span>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-600" />
            <span>Regular Lecture</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
            <span>Extra / Doubt Class</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <span>Examination / Mock</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Homework Deadline</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            <span>Holiday / Off-Day</span>
          </div>
        </div>
      </div>

      {/* Create / Edit Schedule Modal */}
      {isCreateModalOpen && (
        <CreateScheduleModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={(data) => {
            createSchedule(data);
            setIsCreateModalOpen(false);
          }}
          availableClasses={classes}
          availableBatches={batches}
          defaultDate={quickDate || currentDateStr}
        />
      )}

      {/* Add Holiday Modal */}
      {isHolidayModalOpen && (
        <AddHolidayModal
          isOpen={isHolidayModalOpen}
          onClose={() => setIsHolidayModalOpen(false)}
          onHolidayAdded={(newHol) => {
            setHolidays((prev) => [newHol, ...prev]);
          }}
          defaultDate={currentDateStr}
        />
      )}

      {/* Schedule Details Modal */}
      {selectedSchedule && (
        <ScheduleDetailsModal
          isOpen={Boolean(selectedSchedule)}
          onClose={() => setSelectedSchedule(null)}
          schedule={selectedSchedule}
          onEdit={(sch) => {
            setSelectedSchedule(null);
            setIsCreateModalOpen(true);
          }}
          onReschedule={(sch) => {
            setSelectedSchedule(null);
            setScheduleToReschedule(sch);
          }}
          onCancel={(sch) => {
            setSelectedSchedule(null);
            setScheduleToCancel(sch);
          }}
          onViewBatch={(batchId) => {
            setSelectedSchedule(null);
            if (onNavigateToBatch) onNavigateToBatch(batchId);
          }}
        />
      )}

      {/* Reschedule Modal */}
      {scheduleToReschedule && (
        <RescheduleModal
          isOpen={Boolean(scheduleToReschedule)}
          onClose={() => setScheduleToReschedule(null)}
          schedule={scheduleToReschedule}
          onConfirmReschedule={(newDate, newStart, newEnd, reason) => {
            rescheduleClass(scheduleToReschedule.id, newDate, newStart, newEnd, reason);
            setScheduleToReschedule(null);
          }}
        />
      )}

      {/* Cancel Class Modal */}
      {scheduleToCancel && (
        <CancelScheduleModal
          isOpen={Boolean(scheduleToCancel)}
          onClose={() => setScheduleToCancel(null)}
          schedule={scheduleToCancel}
          onConfirmCancel={(reason, note) => {
            cancelSchedule(scheduleToCancel.id, reason, note);
            setScheduleToCancel(null);
          }}
        />
      )}

      {/* Copy Routine to Next Month Modal */}
      {isRolloverModalOpen && rolloverPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Copy Regular Routine to Next Month
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {sourceMonthLabel} → <span className="font-semibold text-indigo-600 dark:text-indigo-400">{targetMonthLabel}</span>
                </p>
              </div>
              <button
                onClick={() => setIsRolloverModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Regular weekly slots detected</span>
                <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{rolloverPreview.regularTemplateCount}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50">
                <span className="text-slate-700 dark:text-slate-300 font-medium">New sessions to create in {targetMonthLabel}</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{rolloverPreview.sessionsToCreate}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Extra classes automatically excluded</span>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-300">{rolloverPreview.excludedExtraCount}</span>
              </div>
              {rolloverPreview.sessionsAlreadyExisting > 0 && (
                <p className="text-[11px] text-slate-400">
                  {rolloverPreview.sessionsAlreadyExisting} session(s) already exist in {targetMonthLabel} and will be skipped.
                </p>
              )}
              {rolloverPreview.regularTemplateCount === 0 && (
                <p className="text-[11px] text-rose-500">
                  No regular (non-extra) classes found in {sourceMonthLabel}. Schedule regular classes first.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setIsRolloverModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={rolloverPreview.sessionsToCreate === 0}
                onClick={() => {
                  const res = copyRoutineToMonth(sourceMonthKey, targetMonthKey);
                  setIsRolloverModalOpen(false);
                  setRolloverMessage(
                    `Copied ${res.createdCount} regular class session(s) to ${targetMonthLabel}` +
                    (res.excludedExtraCount > 0 ? ` (${res.excludedExtraCount} extra class(es) excluded).` : '.')
                  );
                }}
                icon={<Copy className="w-3.5 h-3.5" />}
              >
                Copy to {targetMonthLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
