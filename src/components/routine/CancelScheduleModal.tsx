/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, CalendarX, AlertTriangle } from 'lucide-react';
import { ScheduleItem } from '../../teaching/types';
import { Button } from '../common/Button';

interface CancelScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: ScheduleItem;
  onConfirmCancel: (
    reason: 'Personal reason' | 'Holiday' | 'Student request' | 'Teacher unavailable' | 'Other',
    note?: string
  ) => void;
}

const CANCELLATION_REASONS: ('Personal reason' | 'Holiday' | 'Student request' | 'Teacher unavailable' | 'Other')[] = [
  'Personal reason',
  'Holiday',
  'Student request',
  'Teacher unavailable',
  'Other',
];

export const CancelScheduleModal: React.FC<CancelScheduleModalProps> = ({
  isOpen,
  onClose,
  schedule,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState<'Personal reason' | 'Holiday' | 'Student request' | 'Teacher unavailable' | 'Other'>('Holiday');
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmCancel(reason, note);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center">
              <CalendarX className="w-4 h-4" />
            </div>
            <div>
              <h2 id="cancel-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Cancel Class Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Session will be marked cancelled in timetable history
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
          {/* Target class info */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <div className="font-bold text-slate-900 dark:text-slate-100">
              {schedule.className} — {schedule.batchName}
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Date: <strong className="font-mono text-slate-700 dark:text-slate-300">{schedule.date}</strong> ({schedule.startTime} – {schedule.endTime})
            </div>
            {schedule.topic && (
              <div className="text-indigo-600 dark:text-indigo-400 font-medium truncate">
                Topic: {schedule.topic}
              </div>
            )}
          </div>

          {/* Reason selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Reason for Cancellation <span className="text-rose-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as any)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20"
            >
              {CANCELLATION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Cancellation note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Cancellation Note / Reason Details
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Teacher faculty conference or student practical exam clash"
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          {/* Informational notice */}
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Cancelled classes are retained in your calendar with a strike-through and reason label so your academic teaching history is preserved.
            </span>
          </div>

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button
              id="btn-cancel-cancellation"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Keep Class
            </Button>
            <Button
              id="btn-confirm-cancellation"
              type="submit"
              variant="danger"
              size="sm"
            >
              Confirm Cancellation
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
