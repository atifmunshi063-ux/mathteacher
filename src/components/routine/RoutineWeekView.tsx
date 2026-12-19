/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Clock,
  Sparkles,
  CalendarClock,
  Plus,
  BookOpen,
  FileSpreadsheet,
  Flag,
} from 'lucide-react';
import { ScheduleItem } from '../../teaching/types';
import { QuestionPaperItem } from '../../exams/types';
import { Assignment } from '../../homework/types';
import { AcademicHoliday } from './academicCalendarData';
import { timeStringToMinutes } from '../../teaching/teachingService';

interface RoutineWeekViewProps {
  currentWeekDays: { dateStr: string; dayName: string; dayNumber: number; isToday: boolean }[];
  schedules: ScheduleItem[];
  exams?: QuestionPaperItem[];
  homework?: Assignment[];
  holidays?: AcademicHoliday[];
  onSelectSchedule: (schedule: ScheduleItem) => void;
  onSelectExam?: (exam: QuestionPaperItem) => void;
  onSelectHomework?: (homework: Assignment) => void;
  onQuickScheduleSlot?: (dateStr: string, hourStr: string) => void;
}

export const RoutineWeekView: React.FC<RoutineWeekViewProps> = ({
  currentWeekDays,
  schedules,
  exams = [],
  homework = [],
  holidays = [],
  onSelectSchedule,
  onSelectExam,
  onSelectHomework,
  onQuickScheduleSlot,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <div className="min-w-[840px]">
          {/* Week Header Row */}
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850">
            {currentWeekDays.map((day) => {
              const dayHolidays = holidays.filter((h) => {
                if (h.date === day.dateStr) return true;
                if (h.endDate && day.dateStr >= h.date && day.dateStr <= h.endDate) return true;
                return false;
              });
              const isHoliday = dayHolidays.length > 0;

              return (
                <div
                  key={day.dateStr}
                  className={`py-3 px-3 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-800 ${
                    day.isToday
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                      : isHoliday
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {day.dayName}
                  </div>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                        day.isToday
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : isHoliday
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {day.dayNumber}
                    </span>
                  </div>

                  {isHoliday && (
                    <div className="mt-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 truncate px-1 py-0.5 rounded bg-emerald-100/80 dark:bg-emerald-900/50 flex items-center justify-center gap-0.5">
                      <Flag className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{dayHolidays[0].name}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Week Schedule Columns Grid */}
          <div className="grid grid-cols-7 divide-x divide-slate-100 dark:divide-slate-800 min-h-[580px] bg-slate-50/20 dark:bg-slate-900/40">
            {currentWeekDays.map((day) => {
              // Find schedules, exams, and homework on this date
              const daySchedules = schedules
                .filter((s) => s.date === day.dateStr)
                .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));

              const dayExams = exams.filter((e) => e.scheduledDate === day.dateStr);
              const dayHomework = homework.filter((h) => h.dueDate === day.dateStr);

              const isEmpty =
                daySchedules.length === 0 && dayExams.length === 0 && dayHomework.length === 0;

              return (
                <div
                  key={day.dateStr}
                  className={`p-2 space-y-2.5 flex flex-col justify-start transition-colors ${
                    day.isToday ? 'bg-indigo-50/20 dark:bg-indigo-950/10' : ''
                  }`}
                >
                  {/* Scheduled Exams on this day */}
                  {dayExams.map((exam) => (
                    <div
                      key={exam.id}
                      onClick={() => onSelectExam?.(exam)}
                      className="rounded-xl p-2.5 border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 text-left cursor-pointer hover:shadow-xs hover:border-rose-400 transition-all group"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wider mb-1">
                        <span className="flex items-center gap-1">
                          <FileSpreadsheet className="w-3 h-3" />
                          <span>EXAM</span>
                        </span>
                        <span className="font-mono bg-rose-200/80 dark:bg-rose-900/80 px-1 py-0.2 rounded text-rose-800 dark:text-rose-200">
                          {exam.maximumMarks} Marks
                        </span>
                      </div>
                      <div className="font-bold text-xs text-rose-950 dark:text-rose-100 group-hover:text-rose-600 transition-colors line-clamp-2">
                        {exam.title}
                      </div>
                      <div className="text-[11px] text-rose-700 dark:text-rose-300 font-medium mt-1 font-mono">
                        {exam.academicClass} • {exam.duration || 90}m
                      </div>
                    </div>
                  ))}

                  {/* Homework due on this day */}
                  {dayHomework.map((hw) => (
                    <div
                      key={hw.id}
                      onClick={() => onSelectHomework?.(hw)}
                      className="rounded-xl p-2.5 border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/40 text-left cursor-pointer hover:shadow-xs hover:border-amber-400 transition-all group"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider mb-1">
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          <span>DUE TODAY</span>
                        </span>
                        <span className="font-mono bg-amber-200/80 dark:bg-amber-900/80 px-1 py-0.2 rounded text-amber-800 dark:text-amber-200">
                          {hw.expectedMarks} pts
                        </span>
                      </div>
                      <div className="font-bold text-xs text-amber-950 dark:text-amber-100 group-hover:text-amber-600 transition-colors line-clamp-2">
                        {hw.title}
                      </div>
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-medium mt-1 font-mono">
                        {hw.className}
                      </div>
                    </div>
                  ))}

                  {/* Regular / Extra Class Routines */}
                  {daySchedules.map((item) => {
                    const isCancelled = item.status === 'cancelled';
                    const isRescheduled = item.status === 'rescheduled';

                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectSchedule(item)}
                        className={`rounded-xl p-3 border text-left cursor-pointer transition-all duration-150 hover:shadow-xs relative group ${
                          isCancelled
                            ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 opacity-75'
                            : isRescheduled
                            ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 hover:border-amber-400'
                            : item.isExtraClass
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                        }`}
                      >
                        {/* Time & Badge */}
                        <div className="flex items-center justify-between gap-1 mb-1.5 text-[11px]">
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-300 truncate">
                            {item.startTime}
                          </span>

                          {isCancelled ? (
                            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 px-1.5 py-0.2 rounded-sm bg-rose-100 dark:bg-rose-900/40">
                              Cancelled
                            </span>
                          ) : isRescheduled ? (
                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 px-1.5 py-0.2 rounded-sm bg-amber-100 dark:bg-amber-900/40 flex items-center gap-0.5">
                              <CalendarClock className="w-2.5 h-2.5" /> Shifted
                            </span>
                          ) : item.isExtraClass ? (
                            <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 px-1.5 py-0.2 rounded-sm bg-indigo-100 dark:bg-indigo-900/40 flex items-center gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" /> Extra
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                              {item.durationMinutes}m
                            </span>
                          )}
                        </div>

                        {/* Class & Batch */}
                        <div
                          className={`font-bold text-xs leading-tight mb-1 ${
                            isCancelled
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                          }`}
                        >
                          {item.className}
                        </div>

                        <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium truncate mb-1">
                          {item.batchName}
                        </div>

                        {/* Topic */}
                        {item.topic && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                            {item.topic}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Empty state per day */}
                  {isEmpty && (
                    <div className="h-full flex flex-col items-center justify-center py-12 text-center text-slate-300 dark:text-slate-700 select-none group">
                      <span className="text-xs text-slate-400 dark:text-slate-600 font-mono">
                        No events
                      </span>
                      {onQuickScheduleSlot && (
                        <button
                          onClick={() => onQuickScheduleSlot(day.dateStr, '09:00 AM')}
                          className="mt-2 text-[11px] font-medium text-indigo-500 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Schedule
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
