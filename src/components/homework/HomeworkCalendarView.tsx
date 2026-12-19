/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Assignment } from '../../homework/types';

interface HomeworkCalendarViewProps {
  assignments: Assignment[];
  onSelectAssignment: (id: string) => void;
  onCreateForDate: (dateStr: string) => void;
}

export const HomeworkCalendarView: React.FC<HomeworkCalendarViewProps> = ({
  assignments,
  onSelectAssignment,
  onCreateForDate,
}) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };
  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };
  const goToday = () => {
    setCurrentDate(new Date());
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Map assignments by due date (YYYY-MM-DD)
  const assignmentsByDueDate = useMemo(() => {
    const map: Record<string, Assignment[]> = {};
    assignments.forEach((a) => {
      if (a.dueDate) {
        if (!map[a.dueDate]) map[a.dueDate] = [];
        map[a.dueDate].push(a);
      }
    });
    return map;
  }, [assignments]);

  // Generate calendar days for month view
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean; isToday: boolean }[] = [];
    const todayStr = new Date().toISOString().split('T')[0];

    // Leading padding days from prev month
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevM = month === 0 ? 11 : month - 1;
      const prevY = month === 0 ? year - 1 : year;
      const dStr = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr: dStr, dayNum: d, isCurrentMonth: false, isToday: dStr === todayStr });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr: dStr, dayNum: d, isCurrentMonth: true, isToday: dStr === todayStr });
    }

    // Trailing padding days to fill 35 or 42 grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = month === 11 ? 0 : month + 1;
      const nextY = month === 11 ? year + 1 : year;
      const dStr = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dateStr: dStr, dayNum: d, isCurrentMonth: false, isToday: dStr === todayStr });
    }

    return days;
  }, [year, month]);

  const getStatusDot = (status: string) => {
    switch (status) {
      case 'Overdue':
        return 'bg-rose-500 text-white';
      case 'Due Soon':
        return 'bg-amber-500 text-white';
      case 'Completed':
        return 'bg-emerald-500 text-white';
      default:
        return 'bg-indigo-600 text-white';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
      {/* Calendar Header Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{monthName}</h3>
            <p className="text-xs text-slate-500">Homework deadlines & assignment calendar</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-xs font-medium">
            {(['month', 'week', 'day'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 rounded-md capitalize transition-colors ${
                  viewMode === m
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          {/* Month Navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Today
            </button>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-center py-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* Month Days Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80 bg-slate-100/50 dark:bg-slate-900">
        {calendarDays.map((day) => {
          const dayAssignments = assignmentsByDueDate[day.dateStr] || [];

          return (
            <div
              key={day.dateStr}
              className={`min-h-[110px] p-2 bg-white dark:bg-slate-900 transition-colors flex flex-col justify-between group ${
                !day.isCurrentMonth ? 'opacity-40 bg-slate-50/50 dark:bg-slate-950/40' : ''
              } ${day.isToday ? 'ring-2 ring-indigo-500 ring-inset' : ''}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-mono font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                    day.isToday
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {day.dayNum}
                </span>

                <button
                  type="button"
                  onClick={() => onCreateForDate(day.dateStr)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-all"
                  title="Assign Homework for this Date"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Assignment Pills */}
              <div className="flex-1 space-y-1 overflow-y-auto max-h-[85px]">
                {dayAssignments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectAssignment(a.id)}
                    className={`w-full text-left p-1.5 rounded text-[11px] font-medium leading-tight truncate block transition-transform hover:scale-[1.02] ${getStatusDot(
                      a.status
                    )} shadow-2xs`}
                    title={`${a.assignmentCode} - ${a.title} (${a.className})`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-mono font-bold text-[9px] opacity-90">
                        {a.assignmentCode}
                      </span>
                      <span className="truncate">{a.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
