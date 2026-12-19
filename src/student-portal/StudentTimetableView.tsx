/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  Download,
  Printer,
  Sparkles,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Tag,
  ArrowRight,
  Video,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useTeaching } from '../teaching/useTeaching';
import { DayOfWeek, ScheduleItem } from '../teaching/types';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const StudentTimetableView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { schedules, batches } = useTeaching();

  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'weekly' | 'upcoming'>('weekly');

  // Enrolled batches for active student
  const studentBatches = useMemo(() => {
    if (!activeStudent) return [];
    return batches.filter(
      (b) =>
        b.studentIds?.includes(activeStudent.id) ||
        b.id === activeStudent.batchId ||
        b.academicClass === activeStudent.className
    );
  }, [batches, activeStudent]);

  const studentBatchIds = useMemo(() => {
    return new Set(studentBatches.map((b) => b.id));
  }, [studentBatches]);

  // Filtered schedules belonging to student
  const studentSchedules = useMemo(() => {
    return schedules.filter((s) => {
      const matchBatch =
        studentBatchIds.has(s.batchId) ||
        (activeStudent?.batchId && s.batchId === activeStudent.batchId);
      if (!matchBatch && studentBatches.length > 0) return false;
      if (selectedBatchId !== 'all' && s.batchId !== selectedBatchId) return false;
      return true;
    });
  }, [schedules, studentBatchIds, activeStudent, studentBatches, selectedBatchId]);

  // Next upcoming class calculation
  const nextClass = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const upcoming = studentSchedules
      .filter((s) => s.status !== 'cancelled' && s.date >= todayStr)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      });
    return upcoming[0] || null;
  }, [studentSchedules]);

  // Weekly grouped schedule
  const weeklySchedule = useMemo(() => {
    const grouped: Record<DayOfWeek, ScheduleItem[]> = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    };

    // Populate from active schedules & batch recurring days
    studentSchedules.forEach((s) => {
      const d = new Date(s.date + 'T00:00:00');
      const dayName = d.toLocaleDateString('en-US', { weekday: 'long' }) as DayOfWeek;
      if (grouped[dayName]) {
        if (!grouped[dayName].some((item) => item.id === s.id)) {
          grouped[dayName].push(s);
        }
      }
    });

    // Also include regular batch day definitions if no specific schedule items exist
    studentBatches.forEach((b) => {
      if (selectedBatchId !== 'all' && b.id !== selectedBatchId) return;
      b.days?.forEach((day) => {
        const alreadyHasBatch = grouped[day]?.some((s) => s.batchId === b.id);
        if (!alreadyHasBatch && grouped[day]) {
          // Synthetic schedule item for regular routine
          grouped[day].push({
            id: `routine_${b.id}_${day}`,
            classId: b.classId || 'class_math',
            className: b.className || 'Mathematics',
            batchId: b.id,
            batchName: b.name,
            date: 'Recurring Routine',
            startTime: b.startTime,
            endTime: b.endTime,
            durationMinutes: 75,
            room: b.room || 'Main Hall',
            topic: 'Regular Weekly Mathematics Lecture',
            status: 'upcoming',
            isExtraClass: false,
            recurrence: { type: 'weekly' },
            createdAt: '',
            updatedAt: '',
          });
        }
      });
    });

    // Sort items inside each day by startTime
    Object.keys(grouped).forEach((dayKey) => {
      const day = dayKey as DayOfWeek;
      grouped[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    return grouped;
  }, [studentSchedules, studentBatches, selectedBatchId]);

  // Export to .ics calendar file
  const handleExportICS = () => {
    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Math Education Center//Student Timetable//EN',
      'CALSCALE:GREGORIAN',
    ];

    studentSchedules.forEach((s) => {
      const dateClean = s.date.replace(/-/g, '');
      const uid = `mec-class-${s.id}@mathteacher.app`;
      icsContent.push('BEGIN:VEVENT');
      icsContent.push(`UID:${uid}`);
      icsContent.push(`SUMMARY:${s.className} - ${s.batchName}`);
      icsContent.push(`DESCRIPTION:Topic: ${s.topic || 'Math Session'}\\nRoom: ${s.room || 'Classroom'}`);
      icsContent.push(`LOCATION:${s.room || 'Mathematics Hall'}`);
      icsContent.push(`DTSTART;VALUE=DATE:${dateClean}`);
      icsContent.push(`STATUS:CONFIRMED`);
      icsContent.push('END:VEVENT');
    });

    icsContent.push('END:VCALENDAR');

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `MEC_Timetable_${activeStudent?.name || 'Student'}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 print:p-0">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:border-none print:shadow-none">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
              Student Schedule
            </span>
            <span className="text-xs text-slate-400">Class Timetable</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            My Weekly Timetable
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View your class routines, upcoming special lectures, timings, and classroom allocations.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportICS}
            className="text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            Add to Calendar (.ics)
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handlePrint}
            className="text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-slate-600 dark:text-slate-400" />
            Print Timetable
          </Button>
        </div>
      </div>

      {/* Hero: Next Upcoming Class Alert */}
      {nextClass && (
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 text-white p-5 rounded-2xl shadow-md border border-indigo-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl shrink-0 border border-white/10 text-indigo-200">
              <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Next Scheduled Class
                </span>
                <span className="text-xs font-bold text-indigo-200">
                  {nextClass.date === new Date().toISOString().split('T')[0]
                    ? 'Today'
                    : new Date(nextClass.date + 'T00:00:00').toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
                <span>{nextClass.batchName}</span>
                <span className="text-indigo-300 text-sm font-normal">• {nextClass.topic || 'Mathematics Lecture'}</span>
              </h3>
              <div className="flex flex-wrap items-center gap-4 text-xs text-indigo-200 mt-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-300" />
                  {nextClass.startTime} – {nextClass.endTime}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-300" />
                  {nextClass.room || 'Main Classroom'}
                </span>
                {nextClass.isExtraClass && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                    Special / Extra Class
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <span className="text-xs text-indigo-300 block">Class Mode</span>
              <span className="text-sm font-bold text-white flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> In-Person Class
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 print:hidden">
        {/* Batch Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5" />
            Batch:
          </span>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All My Batches ({studentBatches.length})</option>
            {studentBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.academicClass})
              </option>
            ))}
          </select>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
              viewMode === 'weekly'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Weekly Routine
          </button>
          <button
            onClick={() => setViewMode('upcoming')}
            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
              viewMode === 'upcoming'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Upcoming Dates
          </button>
        </div>
      </div>

      {/* Weekly View Grid */}
      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {DAYS_OF_WEEK.map((day) => {
            const dayItems = weeklySchedule[day] || [];
            const isToday =
              new Date().toLocaleDateString('en-US', { weekday: 'long' }) === day;

            return (
              <div
                key={day}
                className={`rounded-2xl border transition-all ${
                  isToday
                    ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800 shadow-xs ring-1 ring-indigo-400/40'
                    : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800'
                } p-4 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span
                      className={`text-sm font-bold ${
                        isToday
                          ? 'text-indigo-700 dark:text-indigo-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {day}
                    </span>
                    {isToday ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                        Today
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {dayItems.length} {dayItems.length === 1 ? 'class' : 'classes'}
                      </span>
                    )}
                  </div>

                  {dayItems.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs italic">
                      No regular class scheduled
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dayItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {item.batchName}
                            </span>
                            {item.isExtraClass && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                                Extra
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {item.startTime} – {item.endTime}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.room || 'Room 101'}</span>
                          </div>

                          {item.topic && (
                            <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1 italic pt-0.5">
                              {item.topic}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upcoming List View */}
      {viewMode === 'upcoming' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs divide-y divide-slate-100 dark:divide-slate-800">
          {studentSchedules.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No specific upcoming classes found. Please check weekly routine above.
            </div>
          ) : (
            studentSchedules.map((s) => (
              <div
                key={s.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/60 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] font-bold uppercase leading-none">
                      {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', {
                        month: 'short',
                      })}
                    </span>
                    <span className="text-base font-extrabold leading-none mt-1">
                      {new Date(s.date + 'T00:00:00').getDate()}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {s.batchName}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', {
                          weekday: 'long',
                        })}
                      </span>
                      {s.isExtraClass && (
                        <Badge variant="amber" size="sm">
                          Special Class
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {s.topic || 'Mathematics Session'}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                      <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                        <Clock className="w-3.5 h-3.5" />
                        {s.startTime} – {s.endTime}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {s.room || 'Main Hall'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                  <Badge
                    variant={
                      s.status === 'completed'
                        ? 'emerald'
                        : s.status === 'cancelled'
                        ? 'rose'
                        : 'indigo'
                    }
                    size="sm"
                  >
                    {s.status.toUpperCase()}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Routine Guidelines Info Box */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-slate-800 dark:text-slate-200">
            Attendance & Routine Guidelines:
          </span>
          <p className="mt-0.5">
            Students are advised to arrive 5 minutes prior to the scheduled lecture time. In case of illness or unforeseen absence, please submit an absence notice or contact Sir via WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
};
