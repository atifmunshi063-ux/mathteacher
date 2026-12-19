/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Clock, Users, ChevronRight, Sparkles, CalendarClock } from 'lucide-react';
import { ScheduledClass, ClassStatus } from '../../types';
import { ScheduleItem } from '../../teaching/types';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface ScheduleSectionProps {
  classes?: ScheduledClass[];
  schedules?: ScheduleItem[];
  onSelectClass?: (classItem: ScheduledClass) => void;
  onSelectScheduleItem?: (schedule: ScheduleItem) => void;
  onViewAllClasses?: () => void;
}

export const ScheduleSection: React.FC<ScheduleSectionProps> = ({
  classes = [],
  schedules,
  onSelectClass,
  onSelectScheduleItem,
  onViewAllClasses,
}) => {
  // Use real schedules from teachingService if provided
  const hasRealSchedules = Boolean(schedules && schedules.length > 0);

  const getStatusBadge = (status: ClassStatus | string) => {
    switch (status) {
      case 'in-progress':
        return (
          <Badge variant="emerald" size="sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1" />
            In Progress
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="slate" size="sm">
            Completed
          </Badge>
        );
      case 'rescheduled':
        return (
          <Badge variant="amber" size="sm">
            Rescheduled
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="rose" size="sm">
            Cancelled
          </Badge>
        );
      case 'upcoming':
      default:
        return (
          <Badge variant="indigo" size="sm">
            Upcoming
          </Badge>
        );
    }
  };

  const totalCount = hasRealSchedules ? schedules!.length : classes.length;

  return (
    <div id="schedule-section" className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Today's Classes</span>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/60">
              {totalCount} Sessions
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily mathematics lecture periods & batch schedule
          </p>
        </div>

        {onViewAllClasses && (
          <Button
            id="btn-view-all-classes"
            variant="ghost"
            size="sm"
            onClick={onViewAllClasses}
            iconRight={<ChevronRight className="w-3.5 h-3.5" />}
          >
            Full Routine
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {!hasRealSchedules && classes.length === 0 ? (
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/90 rounded-2xl p-8 text-center shadow-xs">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 shadow-2xs">
              <CalendarClock className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
              No classes scheduled for today
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
              Schedule your weekly lecture timetable to see today's periods and roll call status.
            </p>
            {onViewAllClasses && (
              <Button variant="secondary" size="sm" onClick={onViewAllClasses}>
                Create Class Schedule
              </Button>
            )}
          </div>
        ) : hasRealSchedules ? (
          schedules!.map((item) => {
            const isCancelled = item.status === 'cancelled';
            return (
              <div
                key={item.id}
                id={`schedule-item-${item.id}`}
                onClick={() => onSelectScheduleItem && onSelectScheduleItem(item)}
                className={`bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border rounded-2xl p-4 sm:p-4.5 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                  isCancelled
                    ? 'border-rose-200 dark:border-rose-900/40 opacity-75'
                    : 'border-slate-200/85 dark:border-slate-800/90 hover:border-indigo-400/80 dark:hover:border-indigo-600/70 hover:-translate-y-0.5'
                }`}
              >
                {/* Time badge & Class Info */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="shrink-0 flex flex-col items-center justify-center w-20 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 shadow-2xs">
                    <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                      {item.startTime}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 mt-0.5">
                      to {item.endTime}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`text-sm font-semibold ${
                          isCancelled
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.className}
                      </span>
                      <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        • {item.batchName}
                      </span>
                      {getStatusBadge(item.status)}
                      {item.isExtraClass && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> Extra
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1.5 mb-1.5 truncate">
                      <span className="font-mono text-slate-400">Topic:</span>
                      <span className="font-semibold truncate">{item.topic || 'Curriculum Mathematics Session'}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <strong className="text-slate-600 dark:text-slate-300 font-mono">{item.durationMinutes}</strong> mins
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Action right side */}
                <div className="shrink-0 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  {item.notes && (
                    <span className="hidden xl:inline text-[11px] text-slate-400 italic max-w-xs truncate">
                      "{item.notes}"
                    </span>
                  )}
                  <Button
                    id={`btn-class-action-${item.id}`}
                    variant="secondary"
                    size="sm"
                    className="group-hover:bg-indigo-50 group-hover:text-indigo-700 dark:group-hover:bg-indigo-950/50 dark:group-hover:text-indigo-300 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScheduleItem && onSelectScheduleItem(item);
                    }}
                    iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    Class Details
                  </Button>
                </div>
              </div>
            );
          })
        ) : (
          classes.map((item) => (
            <div
              key={item.id}
              id={`schedule-item-${item.id}`}
              onClick={() => onSelectClass && onSelectClass(item)}
              className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/90 rounded-2xl p-4 sm:p-4.5 shadow-xs hover:border-indigo-400/80 dark:hover:border-indigo-600/70 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
            >
              {/* Time badge & Class Info */}
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="shrink-0 flex flex-col items-center justify-center w-20 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 shadow-2xs">
                  <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                    {item.time}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 mt-0.5">
                    to {item.endTime}
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.classGrade}
                    </span>
                    {getStatusBadge(item.status)}
                  </div>

                  <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1.5 mb-1.5">
                    <span className="font-mono text-slate-400">Topic:</span>
                    <span className="font-semibold">{item.topic}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" />
                      <strong className="text-slate-600 dark:text-slate-300">{item.studentCount}</strong> Students
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Action right side */}
              <div className="shrink-0 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                {item.notes && (
                  <span className="hidden xl:inline text-[11px] text-slate-400 italic max-w-xs truncate">
                    "{item.notes}"
                  </span>
                )}
                <Button
                  id={`btn-class-action-${item.id}`}
                  variant="secondary"
                  size="sm"
                  className="group-hover:bg-indigo-50 group-hover:text-indigo-700 dark:group-hover:bg-indigo-950/50 dark:group-hover:text-indigo-300 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectClass && onSelectClass(item);
                  }}
                  iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                >
                  Class Details
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
