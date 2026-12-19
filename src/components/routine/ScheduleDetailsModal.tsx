/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  Users,
  Repeat,
  Sparkles,
  AlertTriangle,
  CalendarClock,
  CalendarX,
  Edit,
  ExternalLink,
} from 'lucide-react';
import { ScheduleItem } from '../../teaching/types';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface ScheduleDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: ScheduleItem;
  onEdit: (schedule: ScheduleItem) => void;
  onReschedule: (schedule: ScheduleItem) => void;
  onCancel: (schedule: ScheduleItem) => void;
  onViewBatch?: (batchId: string) => void;
}

export const ScheduleDetailsModal: React.FC<ScheduleDetailsModalProps> = ({
  isOpen,
  onClose,
  schedule,
  onEdit,
  onReschedule,
  onCancel,
  onViewBatch,
}) => {
  if (!isOpen) return null;

  const getStatusBadge = () => {
    switch (schedule.status) {
      case 'upcoming':
        return <Badge variant="indigo" size="sm">Upcoming</Badge>;
      case 'in-progress':
        return <Badge variant="emerald" size="sm">In Progress</Badge>;
      case 'completed':
        return <Badge variant="slate" size="sm">Completed</Badge>;
      case 'rescheduled':
        return <Badge variant="amber" size="sm">Rescheduled</Badge>;
      case 'cancelled':
        return <Badge variant="rose" size="sm">Cancelled</Badge>;
      default:
        return null;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-details-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {getStatusBadge()}
              {schedule.isExtraClass && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Extra Class
                </span>
              )}
            </div>
            <h2 id="schedule-details-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {schedule.className}
            </h2>
            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
              {schedule.batchName}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Rescheduled Notice */}
          {schedule.status === 'rescheduled' && schedule.reschedule && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                Rescheduled Session
              </div>
              <div className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                Originally scheduled for <strong>{schedule.reschedule.originalDate}</strong> ({schedule.reschedule.originalStartTime} – {schedule.reschedule.originalEndTime}).
              </div>
              {schedule.reschedule.reason && (
                <div className="text-[11px] italic">
                  Reason: "{schedule.reschedule.reason}"
                </div>
              )}
            </div>
          )}

          {/* Cancelled Notice */}
          {schedule.status === 'cancelled' && schedule.cancellation && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-200 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <CalendarX className="w-4 h-4 text-rose-600" />
                Class Cancelled ({schedule.cancellation.reason})
              </div>
              {schedule.cancellation.note && (
                <div className="text-[11px] text-rose-800/90 dark:text-rose-300/90">
                  Note: {schedule.cancellation.note}
                </div>
              )}
            </div>
          )}

          {/* Topic */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 block mb-1">
              Topic / Syllabus Focus
            </span>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {schedule.topic || 'General Mathematics Session'}
            </div>
          </div>

          {/* Date, Time & Room */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5 mb-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Date
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                {schedule.date}
              </span>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                Timing & Duration
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                {schedule.startTime} – {schedule.endTime} ({schedule.durationMinutes}m)
              </span>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 col-span-2">
              <span className="text-[11px] text-slate-400 flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                Room / Facility
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {schedule.room}
              </span>
            </div>
          </div>

          {/* Recurrence & Extra notes */}
          {schedule.recurrence && schedule.recurrence.type !== 'none' && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <Repeat className="w-4 h-4 text-indigo-500" />
              <span>
                Recurrence: <strong>{schedule.recurrence.type}</strong>
                {schedule.recurrence.daysOfWeek && ` on ${schedule.recurrence.daysOfWeek.join(', ')}`}
              </span>
            </div>
          )}

          {schedule.notes && (
            <div className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold block mb-0.5 text-slate-700 dark:text-slate-300">
                Preparation Notes:
              </span>
              <p className="bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                {schedule.notes}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {onViewBatch && (
              <Button
                id="btn-view-batch-from-details"
                variant="ghost"
                size="sm"
                onClick={() => onViewBatch(schedule.batchId)}
                icon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                Batch Roster
              </Button>
            )}
            <Button
              id="btn-edit-schedule"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(schedule)}
              icon={<Edit className="w-3.5 h-3.5" />}
            >
              Edit
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {schedule.status !== 'cancelled' && (
              <>
                <Button
                  id="btn-reschedule-action"
                  variant="outline"
                  size="sm"
                  onClick={() => onReschedule(schedule)}
                  icon={<CalendarClock className="w-3.5 h-3.5 text-indigo-600" />}
                >
                  Reschedule
                </Button>

                <Button
                  id="btn-cancel-schedule-action"
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancel(schedule)}
                  className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  icon={<CalendarX className="w-3.5 h-3.5" />}
                >
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
