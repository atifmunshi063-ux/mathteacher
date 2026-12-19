/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Clock,
  Sparkles,
  CalendarClock,
  CalendarX,
  BookOpen,
  CalendarPlus,
  Eye,
  FileSpreadsheet,
  Flag,
  ArrowRight,
} from 'lucide-react';
import { ScheduleItem } from '../../teaching/types';
import { QuestionPaperItem } from '../../exams/types';
import { Assignment } from '../../homework/types';
import { AcademicHoliday } from './academicCalendarData';
import { calculateScheduleStatus } from '../../teaching/teachingService';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface RoutineDayViewProps {
  dateStr: string;
  schedules: ScheduleItem[];
  exams?: QuestionPaperItem[];
  homework?: Assignment[];
  holidays?: AcademicHoliday[];
  onSelectSchedule: (schedule: ScheduleItem) => void;
  onSelectExam?: (exam: QuestionPaperItem) => void;
  onSelectHomework?: (homework: Assignment) => void;
  onReschedule?: (schedule: ScheduleItem) => void;
  onCancel?: (schedule: ScheduleItem) => void;
  onScheduleClass?: () => void;
}

export const RoutineDayView: React.FC<RoutineDayViewProps> = ({
  dateStr,
  schedules,
  exams = [],
  homework = [],
  holidays = [],
  onSelectSchedule,
  onSelectExam,
  onSelectHomework,
  onReschedule,
  onCancel,
  onScheduleClass,
}) => {
  const daySchedules = schedules.filter((s) => s.date === dateStr);
  const dayExams = exams.filter((e) => e.scheduledDate === dateStr);
  const dayHomework = homework.filter((h) => h.dueDate === dateStr);
  const dayHolidays = holidays.filter((h) => {
    if (h.date === dateStr) return true;
    if (h.endDate && dateStr >= h.date && dateStr <= h.endDate) return true;
    return false;
  });

  const isHoliday = dayHolidays.length > 0;
  const isAllEmpty =
    daySchedules.length === 0 && dayExams.length === 0 && dayHomework.length === 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Day Timetable:</span>
            <span className="font-mono text-indigo-600 dark:text-indigo-400">{dateStr}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {daySchedules.length} lecture{daySchedules.length === 1 ? '' : 's'} • {dayExams.length} exam{dayExams.length === 1 ? '' : 's'} • {dayHomework.length} homework deadline{dayHomework.length === 1 ? '' : 's'}
          </p>
        </div>

        {onScheduleClass && (
          <Button
            id="btn-day-schedule-session"
            variant="primary"
            size="sm"
            onClick={onScheduleClass}
            icon={<CalendarPlus className="w-3.5 h-3.5" />}
          >
            Schedule Session
          </Button>
        )}
      </div>

      {/* Holiday Alert Card if this day is a holiday */}
      {isHoliday && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 border border-emerald-200/80 dark:border-emerald-800/80 flex items-start gap-3.5 shadow-2xs">
          <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-2xs shrink-0 mt-0.5">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-100 uppercase tracking-wider">
                Academic Holiday / Observance
              </span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
                {dayHolidays[0].type.replace('_', ' ')}
              </span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-emerald-950 dark:text-emerald-100 mt-0.5">
              {dayHolidays[0].name}
            </h4>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1 leading-relaxed">
              {dayHolidays[0].description || 'Institution closed for regular academic lectures. Preparation or optional doubt-solving may continue.'}
            </p>
          </div>
        </div>
      )}

      {/* Examinations Scheduled for this Day */}
      {dayExams.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Examinations Scheduled Today ({dayExams.length})</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dayExams.map((exam) => (
              <div
                key={exam.id}
                onClick={() => onSelectExam?.(exam)}
                className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 hover:border-rose-400 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-rose-900 dark:text-rose-100 group-hover:text-rose-600 transition-colors">
                    {exam.title}
                  </span>
                  <Badge variant="rose" size="xs">
                    {exam.maximumMarks} Marks
                  </Badge>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono mt-1">
                  Class: <strong>{exam.academicClass}</strong> • Paper: {exam.paperCode} • {exam.duration || 90} mins
                </div>
                {exam.scheduledTime && (
                  <div className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Starts at {exam.scheduledTime}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Homework Deadlines Due Today */}
      {dayHomework.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span>Assignments & Problem Sets Due Today ({dayHomework.length})</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dayHomework.map((hw) => (
              <div
                key={hw.id}
                onClick={() => onSelectHomework?.(hw)}
                className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/30 hover:border-amber-400 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-amber-900 dark:text-amber-100 group-hover:text-amber-600 transition-colors truncate">
                    {hw.title}
                  </span>
                  <Badge variant="amber" size="xs">
                    {hw.expectedMarks} Points
                  </Badge>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono mt-1">
                  Target: <strong>{hw.className}</strong> • Code: {hw.assignmentCode}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Routine Classes Section */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-indigo-500" />
          <span>Teaching Lectures & Sessions ({daySchedules.length})</span>
        </h4>

        {daySchedules.length === 0 ? (
          <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No regular lecture sessions scheduled for this date
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Schedule a regular lecture or extra doubt solving session for your batches.
            </p>
            {onScheduleClass && (
              <Button
                id="btn-day-empty-schedule"
                variant="secondary"
                size="sm"
                onClick={onScheduleClass}
                icon={<CalendarPlus className="w-3.5 h-3.5" />}
              >
                Add Class Session
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl px-4">
            {daySchedules.map((item) => {
              const liveStatus = calculateScheduleStatus(item);
              const isCancelled = item.status === 'cancelled';
              const isRescheduled = item.status === 'rescheduled';
              const isInProgress = liveStatus === 'in-progress';

              return (
                <div
                  key={item.id}
                  className={`py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                    isInProgress ? 'bg-emerald-50/40 dark:bg-emerald-950/20 -mx-4 px-4 rounded-xl' : ''
                  }`}
                >
                  {/* Left: Timing & Class details */}
                  <div className="flex items-start gap-4">
                    <div className="w-28 shrink-0 text-left">
                      <div className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                        {item.startTime}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        to {item.endTime}
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.durationMinutes} mins
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-bold ${
                            isCancelled
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.className}
                        </span>
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          • {item.batchName}
                        </span>

                        {isInProgress && (
                          <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 animate-pulse">
                            ● In Progress
                          </span>
                        )}

                        {isCancelled && <Badge variant="rose" size="sm">Cancelled</Badge>}

                        {isRescheduled && <Badge variant="amber" size="sm">Rescheduled</Badge>}

                        {item.isExtraClass && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Extra Class
                          </span>
                        )}
                      </div>

                      {item.topic && (
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-medium text-slate-400">Topic:</span> {item.topic}
                        </div>
                      )}

                      {item.notes && (
                        <div className="text-[11px] text-slate-400">
                          Notes: {item.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                    <Button
                      id={`btn-day-view-${item.id}`}
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectSchedule(item)}
                      icon={<Eye className="w-3.5 h-3.5" />}
                    >
                      Details
                    </Button>

                    {!isCancelled && onReschedule && onCancel && (
                      <>
                        <Button
                          id={`btn-day-reschedule-${item.id}`}
                          variant="ghost"
                          size="sm"
                          onClick={() => onReschedule(item)}
                          icon={<CalendarClock className="w-3.5 h-3.5 text-indigo-500" />}
                        >
                          Reschedule
                        </Button>

                        <Button
                          id={`btn-day-cancel-${item.id}`}
                          variant="ghost"
                          size="sm"
                          onClick={() => onCancel(item)}
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          icon={<CalendarX className="w-3.5 h-3.5" />}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
