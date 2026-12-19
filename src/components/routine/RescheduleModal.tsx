/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, CalendarClock, AlertTriangle, Check, Clock, Calendar } from 'lucide-react';
import { ScheduleItem, ScheduleConflict } from '../../teaching/types';
import { detectScheduleConflict, timeStringToMinutes, minutesToTimeString } from '../../teaching/teachingService';
import { Button } from '../common/Button';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: ScheduleItem;
  onConfirmReschedule: (
    newDate: string,
    newStartTime: string,
    newEndTime: string,
    reason?: string
  ) => void;
}

export const RescheduleModal: React.FC<RescheduleModalProps> = ({
  isOpen,
  onClose,
  schedule,
  onConfirmReschedule,
}) => {
  const [newDate, setNewDate] = useState(schedule.date);
  const [newStartTime, setNewStartTime] = useState(schedule.startTime);
  const [newEndTime, setNewEndTime] = useState(schedule.endTime);
  const [reason, setReason] = useState('');
  const [conflict, setConflict] = useState<ScheduleConflict>({ hasConflict: false });

  useEffect(() => {
    if (schedule) {
      setNewDate(schedule.date);
      setNewStartTime(schedule.startTime);
      setNewEndTime(schedule.endTime);
      setReason('');
    }
  }, [schedule, isOpen]);

  // Check conflicts for the new slot
  useEffect(() => {
    if (!isOpen || !newDate || !newStartTime || !newEndTime) return;

    const check = detectScheduleConflict({
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      batchId: schedule.batchId,
      excludeScheduleId: schedule.id,
    });
    setConflict(check);
  }, [newDate, newStartTime, newEndTime, isOpen, schedule]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (conflict.hasConflict) return;

    onConfirmReschedule(newDate, newStartTime, newEndTime, reason);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <h2 id="reschedule-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Reschedule Class Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Move class to a new date and time slot
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Original Timing Summary */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {schedule.className} — {schedule.batchName}
            </div>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <span className="font-mono text-slate-700 dark:text-slate-300 font-medium">
                Current: {schedule.date} ({schedule.startTime} – {schedule.endTime})
              </span>
            </div>
            {schedule.topic && (
              <div className="text-indigo-600 dark:text-indigo-400 font-medium truncate">
                Topic: {schedule.topic}
              </div>
            )}
          </div>

          {/* Conflict Alert */}
          {conflict.hasConflict && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block mb-0.5">Schedule Conflict</strong>
                <p className="leading-relaxed">{conflict.message}</p>
              </div>
            </div>
          )}

          {/* New Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Session Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* New Times */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                placeholder="06:00 PM"
                className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                placeholder="07:15 PM"
                className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reason for Rescheduling
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. School science lab practical clash requested by students"
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button
              id="btn-cancel-reschedule"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="btn-confirm-reschedule"
              type="submit"
              variant="primary"
              size="sm"
              disabled={conflict.hasConflict}
              icon={<Check className="w-3.5 h-3.5" />}
            >
              Confirm Reschedule
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
