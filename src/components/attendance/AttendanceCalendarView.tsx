/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  CheckCircle2,
  Clock3,
  X,
  FileText,
} from 'lucide-react';
import { useAttendance } from '../../attendance/useAttendance';
import { CalendarDateAttendance } from '../../attendance/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface AttendanceCalendarViewProps {
  onTakeAttendanceForSchedule?: (scheduleId: string, date: string) => void;
  onViewSession?: (sessionId: string) => void;
}

export const AttendanceCalendarView: React.FC<AttendanceCalendarViewProps> = ({
  onTakeAttendanceForSchedule,
  onViewSession,
}) => {
  const { getCalendar } = useAttendance();

  // Selected Year and Month (Default to September 2026)
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(9); // 1-indexed (9 = Sept)

  // Selected date cell for detail drawer
  const [selectedDayData, setSelectedDayData] = useState<CalendarDateAttendance | null>(null);

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Calendar matrix calculation
  const calendarData = useMemo(() => {
    return getCalendar(currentYear, currentMonth);
  }, [getCalendar, currentYear, currentMonth]);

  // First day of month offset
  const firstDayWeekday = useMemo(() => {
    // 0 = Sunday, 1 = Monday, etc.
    return new Date(currentYear, currentMonth - 1, 1).getDay();
  }, [currentYear, currentMonth]);

  const monthName = useMemo(() => {
    return new Date(currentYear, currentMonth - 1, 1).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
  }, [currentYear, currentMonth]);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Monthly Attendance Routine
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Visual routine status showing completed and pending class attendance sessions.
          </p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-xs">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 px-3 min-w-[130px] text-center">
            {monthName}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Calendar Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        {/* Days of week header */}
        <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-center py-2.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {daysOfWeek.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
          {/* Empty cells before month start */}
          {Array.from({ length: firstDayWeekday }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className="min-h-[100px] p-2 bg-slate-50/40 dark:bg-slate-950/20"
            />
          ))}

          {/* Actual days */}
          {calendarData.map((dayItem, idx) => {
            const dayNum = idx + 1;
            const isToday =
              currentYear === 2026 && currentMonth === 9 && dayNum === 22;
            const isSelected = selectedDayData?.date === dayItem.date;

            return (
              <div
                key={dayItem.date}
                onClick={() => setSelectedDayData(dayItem)}
                className={`min-h-[110px] p-2 transition-all cursor-pointer hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 ${
                  isSelected ? 'bg-indigo-50/50 dark:bg-indigo-950/30 ring-1 ring-indigo-500' : ''
                } ${isToday ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''}`}
              >
                {/* Date header inside cell */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayItem.totalScheduled > 0 && (
                    <span className="text-[10px] font-semibold text-slate-400">
                      {dayItem.sessionsCompleted}/{dayItem.totalScheduled}
                    </span>
                  )}
                </div>

                {/* Session Indicators in cell */}
                <div className="space-y-1">
                  {dayItem.sessions.slice(0, 3).map((sess, sIdx) => {
                    return (
                      <div
                        key={sIdx}
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium truncate flex items-center gap-1 ${
                          sess.isTaken
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            sess.isTaken ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        <span className="truncate">{sess.batchName}</span>
                      </div>
                    );
                  })}
                  {dayItem.sessions.length > 3 && (
                    <div className="text-[9px] font-semibold text-slate-400 text-center">
                      +{dayItem.sessions.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details Drawer / Modal */}
      {selectedDayData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {new Date(selectedDayData.date + 'T00:00:00').toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedDayData.sessionsCompleted} of {selectedDayData.totalScheduled} attendance
                  sessions completed
                </p>
              </div>
              <button
                onClick={() => setSelectedDayData(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedDayData.sessions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No classes were scheduled for this date.
              </div>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {selectedDayData.sessions.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border transition-all ${
                      item.isTaken
                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10'
                        : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                          {item.className}
                        </div>
                        <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                          {item.batchName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {item.time}
                        </div>
                        {item.topic && (
                          <div className="text-[11px] text-slate-700 dark:text-slate-300 mt-1">
                            Topic: {item.topic}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        {item.isTaken ? (
                          <Badge variant="emerald" size="sm" className="font-bold text-[10px]">
                            <CheckCircle2 className="w-2.5 h-2.5 mr-1" />
                            {item.presentCount}/{item.totalCount} Present
                          </Badge>
                        ) : (
                          <Badge variant="amber" size="sm" className="font-bold text-[10px]">
                            <Clock3 className="w-2.5 h-2.5 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Action button inside card */}
                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      {item.isTaken ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs py-1"
                          onClick={() => {
                            if (item.sessionId && onViewSession) {
                              setSelectedDayData(null);
                              onViewSession(item.sessionId);
                            }
                          }}
                        >
                          View Session Details
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          className="text-xs py-1 font-bold"
                          onClick={() => {
                            if (onTakeAttendanceForSchedule) {
                              const schId = item.scheduleId;
                              const dt = selectedDayData.date;
                              setSelectedDayData(null);
                              onTakeAttendanceForSchedule(schId, dt);
                            }
                          }}
                        >
                          Take Attendance Now
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedDayData(null)}
                className="text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
