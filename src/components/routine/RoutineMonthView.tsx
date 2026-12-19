/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ScheduleItem } from '../../teaching/types';
import { QuestionPaperItem } from '../../exams/types';
import { Assignment } from '../../homework/types';
import { AcademicHoliday } from './academicCalendarData';
import { Sparkles, FileSpreadsheet, BookOpen, Flag } from 'lucide-react';

interface RoutineMonthViewProps {
  currentDate: Date;
  schedules: ScheduleItem[];
  exams?: QuestionPaperItem[];
  homework?: Assignment[];
  holidays?: AcademicHoliday[];
  onSelectDate: (dateStr: string) => void;
  onSelectSchedule: (schedule: ScheduleItem) => void;
  onSelectExam?: (exam: QuestionPaperItem) => void;
  onSelectHomework?: (homework: Assignment) => void;
}

export const RoutineMonthView: React.FC<RoutineMonthViewProps> = ({
  currentDate,
  schedules,
  exams = [],
  homework = [],
  holidays = [],
  onSelectDate,
  onSelectSchedule,
  onSelectExam,
  onSelectHomework,
}) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // First day of month
  const firstDay = new Date(year, month, 1);
  const startingDayIndex = (firstDay.getDay() + 6) % 7; // Monday as 0

  // Days in month
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Days in previous month
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const todayStr = new Date().toISOString().split('T')[0];

  const calendarDays: {
    dayNumber: number;
    dateStr: string;
    isCurrentMonth: boolean;
    isToday: boolean;
  }[] = [];

  // Previous month trailing days
  for (let i = startingDayIndex - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const prevMonthDate = new Date(year, month - 1, day);
    const dateStr = prevMonthDate.toISOString().split('T')[0];
    calendarDays.push({
      dayNumber: day,
      dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
    });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    calendarDays.push({
      dayNumber: i,
      dateStr,
      isCurrentMonth: true,
      isToday: dateStr === todayStr,
    });
  }

  // Next month leading days to complete grid (42 cells)
  const remaining = 42 - calendarDays.length;
  for (let i = 1; i <= remaining; i++) {
    const nextMonthDate = new Date(year, month + 1, i);
    const dateStr = nextMonthDate.toISOString().split('T')[0];
    calendarDays.push({
      dayNumber: i,
      dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
    });
  }

  const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
      {/* Day Headers */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850">
        {DAY_HEADERS.map((day) => (
          <div
            key={day}
            className="py-2.5 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
          >
            {day}
          </div>
        ))}
      </div>

      {/* 42 Calendar Cells */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
        {calendarDays.map((cell) => {
          const dayClasses = schedules.filter((s) => s.date === cell.dateStr);
          const dayExams = exams.filter((e) => e.scheduledDate === cell.dateStr);
          const dayHomework = homework.filter((h) => h.dueDate === cell.dateStr);
          const dayHolidays = holidays.filter((h) => {
            if (h.date === cell.dateStr) return true;
            if (h.endDate && cell.dateStr >= h.date && cell.dateStr <= h.endDate) return true;
            return false;
          });

          const isHoliday = dayHolidays.length > 0;
          const totalEvents = dayClasses.length + dayExams.length + dayHomework.length;

          return (
            <div
              key={cell.dateStr}
              onClick={() => onSelectDate(cell.dateStr)}
              className={`min-h-[112px] p-2 flex flex-col justify-between cursor-pointer transition-colors relative ${
                cell.isCurrentMonth
                  ? cell.isToday
                    ? 'bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-50/80 ring-1 ring-inset ring-indigo-500/20'
                    : isHoliday
                    ? 'bg-emerald-50/30 dark:bg-emerald-950/20 hover:bg-emerald-50/50'
                    : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850'
                  : 'bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 opacity-60'
              }`}
            >
              {/* Cell Top Header */}
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-mono font-bold inline-flex items-center justify-center w-6 h-6 rounded-full ${
                    cell.isToday
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : isHoliday
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : cell.isCurrentMonth
                      ? 'text-slate-800 dark:text-slate-200'
                      : 'text-slate-400'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {totalEvents > 0 && (
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 font-mono">
                    {totalEvents} {totalEvents === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>

              {/* Event pills inside day cell */}
              <div className="space-y-1 mt-1">
                {/* Holiday banner if any */}
                {dayHolidays.slice(0, 1).map((h) => (
                  <div
                    key={h.id}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold truncate bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center gap-1 border border-emerald-200 dark:border-emerald-800/60"
                    title={`Holiday: ${h.name}`}
                  >
                    <Flag className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{h.name}</span>
                  </div>
                ))}

                {/* Exam pill */}
                {dayExams.slice(0, 1).map((exam) => (
                  <div
                    key={exam.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectExam?.(exam);
                    }}
                    className="px-1.5 py-0.5 rounded text-[10px] font-bold truncate bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 flex items-center gap-1 border border-rose-200 dark:border-rose-800/80 shadow-2xs hover:scale-102 transition-transform"
                    title={`Exam: ${exam.title} (${exam.maximumMarks} Marks)`}
                  >
                    <FileSpreadsheet className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">Exam: {exam.title}</span>
                  </div>
                ))}

                {/* Homework Deadline */}
                {dayHomework.slice(0, 1).map((hw) => (
                  <div
                    key={hw.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectHomework?.(hw);
                    }}
                    className="px-1.5 py-0.5 rounded text-[10px] font-medium truncate bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center gap-1 border border-amber-200 dark:border-amber-800/60"
                    title={`Due: ${hw.title}`}
                  >
                    <BookOpen className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">Due: {hw.title}</span>
                  </div>
                ))}

                {/* Class Routine slots */}
                {dayClasses.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSchedule(item);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate ${
                      item.status === 'cancelled'
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 line-through'
                        : item.status === 'rescheduled'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : item.isExtraClass
                        ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                    title={`${item.startTime}: ${item.className} (${item.batchName})`}
                  >
                    <span className="font-mono mr-1 font-bold">{item.startTime.split(' ')[0]}</span>
                    {item.className.split(' ')[0]} {item.className.split(' ')[1]}
                  </div>
                ))}

                {totalEvents > 3 && (
                  <div className="text-[9px] text-slate-400 font-mono text-center">
                    +{totalEvents - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
