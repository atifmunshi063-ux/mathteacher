/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Users,
  AlertTriangle,
  Calendar,
  Clock3,
  TrendingUp,
  FileText,
  Download,
  Printer,
  ChevronRight,
  Sparkles,
  Search,
  BookOpen,
  MapPin,
  ArrowUpRight,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useAttendance } from '../../attendance/useAttendance';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { TakeAttendanceView } from './TakeAttendanceView';
import { AttendanceHistoryView } from './AttendanceHistoryView';
import { AttendanceCalendarView } from './AttendanceCalendarView';
import { AttendanceReportView } from './AttendanceReportView';
import { PrintAttendanceModal } from './PrintAttendanceModal';
import { AttendanceSession } from '../../attendance/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface AttendanceViewProps {
  onSelectStudent?: (studentId: string) => void;
  onNavigateToSchedule?: () => void;
}

type AttendanceTab = 'overview' | 'take' | 'history' | 'calendar' | 'report';

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  onSelectStudent,
  onNavigateToSchedule,
}) => {
  const { sessions, stats, settings, checkExists, getLowAttendanceStudents, exportCSV } = useAttendance();
  const { schedules, batches, classes } = useTeaching();
  const { students } = useStudents();

  // Active tab state
  const [activeTab, setActiveTab] = useState<AttendanceTab>('overview');

  // Passing schedule/date to take attendance
  const [targetScheduleId, setTargetScheduleId] = useState<string | undefined>(undefined);
  const [targetDate, setTargetDate] = useState<string | undefined>(undefined);

  // Print modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Today's date string
  const todayStr = new Date().toISOString().split('T')[0];

  // Today's scheduled non-cancelled classes
  const todayScheduledClasses = useMemo(() => {
    return schedules
      .filter((s) => s.date === todayStr && s.status !== 'cancelled')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedules, todayStr]);

  // Today's completed sessions
  const todayCompletedSessions = useMemo(() => {
    return sessions.filter((s) => s.date === todayStr);
  }, [sessions, todayStr]);

  // Pending classes today (Requirement 25)
  const pendingClassesToday = useMemo(() => {
    return todayScheduledClasses.filter(
      (sch) => !todayCompletedSessions.some((sess) => sess.scheduleId === sch.id)
    );
  }, [todayScheduledClasses, todayCompletedSessions]);

  // Low attendance students
  const lowAttendanceList = useMemo(() => {
    return getLowAttendanceStudents();
  }, [getLowAttendanceStudents]);

  // Handler to open Take Attendance for a specific scheduled lecture
  const handleOpenTakeForSchedule = (scheduleId: string, date: string) => {
    setTargetScheduleId(scheduleId);
    setTargetDate(date);
    setActiveTab('take');
  };

  const handleEditSession = (session: AttendanceSession) => {
    setTargetScheduleId(session.scheduleId);
    setTargetDate(session.date);
    setActiveTab('take');
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header (Requirement 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
            <span>Attendance</span>
            <Badge variant="indigo" size="sm" className="font-semibold font-mono text-xs">
              Term {new Date().getFullYear()}
            </Badge>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track and manage student attendance.
          </p>
        </div>

        {/* Top Action Buttons (Requirement 3) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveTab('history')}
            className="text-xs"
          >
            <Clock3 className="w-3.5 h-3.5 mr-1.5" />
            View History
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPrintModalOpen(true)}
            className="text-xs"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Report
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setTargetScheduleId(undefined);
              setTargetDate(undefined);
              setActiveTab('take');
            }}
            className="text-xs font-bold"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            Take Attendance
          </Button>
        </div>
      </div>

      {/* 2. Warning / Reminder Banner for Pending Classes (Requirement 25) */}
      {pendingClassesToday.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold">
                Attendance pending for {pendingClassesToday.map((c) => `${c.className} (${c.batchName})`).join(', ')}.
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                {pendingClassesToday.length} lecture period{pendingClassesToday.length > 1 ? 's' : ''} scheduled for today {pendingClassesToday.length > 1 ? 'have' : 'has'} not had attendance recorded yet.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleOpenTakeForSchedule(pendingClassesToday[0].id, todayStr)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-1"
            >
              Take Attendance Now
              <ChevronRight className="w-3 h-3 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* 3. Statistics Cards (Requirement 4) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Today's Classes */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Today's Classes
          </span>
          <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
            {stats.todayClasses}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Scheduled Today</span>
        </div>

        {/* Attendance Taken */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Attendance Taken
          </span>
          <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {stats.attendanceTaken} <span className="text-xs font-semibold text-slate-400">/ {stats.todayClasses}</span>
          </p>
          <span className="text-[10px] text-indigo-600 font-medium">
            {stats.todayClasses > 0 ? `${Math.round((stats.attendanceTaken / stats.todayClasses) * 100)}% Recorded` : '0%'}
          </span>
        </div>

        {/* Students Present */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Students Present
          </span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.studentsPresent}
          </p>
          <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">In Class Today</span>
        </div>

        {/* Students Absent */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Students Absent
          </span>
          <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1">
            {stats.studentsAbsent}
          </p>
          <span className="text-[10px] text-rose-600 font-medium">Recorded Absences</span>
        </div>

        {/* Late */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Late Arrivals
          </span>
          <p className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {stats.studentsLate}
          </p>
          <span className="text-[10px] text-amber-600 font-medium">With Note / Time</span>
        </div>

        {/* Average Attendance */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Avg Attendance
          </span>
          <p className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
            {stats.averageAttendance}%
          </p>
          <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5">
            <TrendingUp className="w-2.5 h-2.5" /> High Retention
          </span>
        </div>
      </div>

      {/* 4. Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-xs font-semibold overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Daily Overview
        </button>

        <button
          onClick={() => setActiveTab('take')}
          className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'take'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Take Attendance Sheet
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'history'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Session History & Logs ({sessions.length})
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'calendar'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Monthly Calendar Routine
        </button>

        <button
          onClick={() => setActiveTab('report')}
          className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'report'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Monthly Analytics & Compliance
        </button>
      </div>

      {/* 5. Tab Views Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Today's Teaching Schedule & Attendance Status */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Today's Classes & Attendance Status
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tuesday, September 22, 2026 — 5 scheduled lectures
                </p>
              </div>

              {onNavigateToSchedule && (
                <button
                  onClick={onNavigateToSchedule}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  View Teaching Schedule
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {todayScheduledClasses.map((sch) => {
                const check = checkExists(sch.id, todayStr);
                const isCompleted = check.exists;
                const sess = check.existingSession;

                return (
                  <div
                    key={sch.id}
                    className={`p-4 rounded-xl border transition-all ${
                      isCompleted
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10'
                        : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                          {sch.className}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                          {sch.batchName}
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {sch.startTime} – {sch.endTime}
                          <span className="mx-1">•</span>
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {sch.room}
                        </p>
                      </div>

                      <div>
                        {isCompleted ? (
                          <Badge variant="emerald" size="sm" className="font-bold text-[10px]">
                            <CheckCircle2 className="w-2.5 h-2.5 mr-1" />
                            {sess?.presentCount}/{sess?.totalStudents} ({sess?.attendanceRate}%)
                          </Badge>
                        ) : (
                          <Badge variant="amber" size="sm" className="font-bold text-[10px]">
                            <Clock3 className="w-2.5 h-2.5 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </div>
                    </div>

                    {sch.topic && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-2 line-clamp-1">
                        Topic: <strong>{sch.topic}</strong>
                      </p>
                    )}

                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400">
                        {sch.durationMinutes} min lecture
                      </span>
                      {isCompleted ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditSession(sess!)}
                          className="text-[11px] py-1"
                        >
                          Edit Sheet
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleOpenTakeForSchedule(sch.id, todayStr)}
                          className="text-[11px] font-bold py-1"
                        >
                          Take Attendance
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Low Attendance Watchlist & Quick Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Low Attendance Alert Card */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Low Attendance Watchlist (&lt;{settings.lowAttendanceThreshold}%)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Students requiring parent contact or intervention.
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab('report')}
                  className="text-xs py-1"
                >
                  Full Report
                </Button>
              </div>

              {lowAttendanceList.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-850 rounded-xl">
                  All active students currently satisfy the minimum {settings.lowAttendanceThreshold}% attendance requirement.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lowAttendanceList
                    .filter((item): item is typeof item & { student: NonNullable<typeof item.student> } => !!item.student)
                    .slice(0, 5)
                    .map((item) => (
                    <div
                      key={item.student.id}
                      onClick={() => onSelectStudent && onSelectStudent(item.student.id)}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 font-mono font-bold text-slate-500 text-xs text-center">
                          #{item.student.rollNumber}
                        </span>
                        <div>
                          <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                            {item.student.name}
                          </span>
                          <div className="text-[10px] text-slate-400">
                            {item.student.studentId} • {item.student.className}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            {item.percentage}%
                          </span>
                          <div className="text-[10px] text-slate-400">
                            {item.absentCount} abs / {item.totalSessions} sess
                          </div>
                        </div>
                        <Badge variant="rose" size="sm" className="font-bold text-[10px]">
                          Warning
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Tips & Institutional Policy */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Attendance Policy Guidelines
              </h3>
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Threshold: {settings.lowAttendanceThreshold}% Minimum
                  </span>
                  <p className="text-[11px]">
                    Board examination eligibility mandates at least 75% recorded presence across all scheduled practical and theoretical modules.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Excused Absences
                  </span>
                  <p className="text-[11px]">
                    Doctor-certified leaves and inter-school academic representations do not count against student examination eligibility.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Late Arrivals
                  </span>
                  <p className="text-[11px]">
                    Arrivals beyond 15 minutes after bell are tracked with arrival timestamps for student review.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'take' && (
        <TakeAttendanceView
          initialScheduleId={targetScheduleId}
          initialDate={targetDate}
          onDone={() => setActiveTab('history')}
          onNavigateToHistory={() => setActiveTab('history')}
        />
      )}

      {activeTab === 'history' && (
        <AttendanceHistoryView
          onEditSession={(sess) => handleEditSession(sess)}
          onTakeAttendance={() => {
            setTargetScheduleId(undefined);
            setTargetDate(undefined);
            setActiveTab('take');
          }}
        />
      )}

      {activeTab === 'calendar' && (
        <AttendanceCalendarView
          onTakeAttendanceForSchedule={(schId, dt) => {
            handleOpenTakeForSchedule(schId, dt);
          }}
          onViewSession={(sessId) => {
            setActiveTab('history');
          }}
        />
      )}

      {activeTab === 'report' && (
        <AttendanceReportView
          onSelectStudent={onSelectStudent}
          onPrintPreview={() => setIsPrintModalOpen(true)}
        />
      )}

      {/* Print Modal */}
      {isPrintModalOpen && (
        <PrintAttendanceModal onClose={() => setIsPrintModalOpen(false)} />
      )}
    </div>
  );
};
