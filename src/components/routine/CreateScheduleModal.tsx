/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  CalendarPlus,
  Clock,
  MapPin,
  BookOpen,
  AlertTriangle,
  Repeat,
  Check,
  Calendar,
  Sparkles,
} from 'lucide-react';
import {
  ScheduleItem,
  ClassItem,
  BatchItem,
  RecurrenceType,
  DayOfWeek,
  ScheduleConflict,
} from '../../teaching/types';
import { detectScheduleConflict, timeStringToMinutes, minutesToTimeString } from '../../teaching/teachingService';
import { Button } from '../common/Button';

interface CreateScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<ScheduleItem>, options?: { ignoreConflicts?: boolean }) => void;
  availableClasses: ClassItem[];
  availableBatches: BatchItem[];
  initialSchedule?: ScheduleItem | null;
  defaultDate?: string;
  defaultClassId?: string;
  defaultBatchId?: string;
}

const RECURRENCE_OPTIONS: { label: string; value: RecurrenceType }[] = [
  { label: 'Does not repeat (One-time)', value: 'none' },
  { label: 'Every day', value: 'daily' },
  { label: 'Every week (Weekly)', value: 'weekly' },
  { label: 'Every 2 weeks (Bi-weekly)', value: 'biweekly' },
  { label: 'Custom weekly routine days', value: 'custom_days' },
];

const ALL_DAYS: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const CreateScheduleModal: React.FC<CreateScheduleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  availableClasses,
  availableBatches,
  initialSchedule,
  defaultDate,
  defaultClassId,
  defaultBatchId,
}) => {
  const isEdit = Boolean(initialSchedule);
  const todayStr = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    classId: '',
    batchId: '',
    date: todayStr,
    startTime: '09:00 AM',
    endTime: '10:15 AM',
    topic: '',
    notes: '',
    recurrenceType: 'none' as RecurrenceType,
    customDays: ['Monday', 'Wednesday', 'Friday'] as DayOfWeek[],
    isExtraClass: false,
    extraClassReason: '',
  });

  const [conflict, setConflict] = useState<ScheduleConflict>({ hasConflict: false });
  const [error, setError] = useState<string | null>(null);

  // Initialize form
  useEffect(() => {
    if (initialSchedule) {
      setFormData({
        classId: initialSchedule.classId,
        batchId: initialSchedule.batchId,
        date: initialSchedule.date,
        startTime: initialSchedule.startTime,
        endTime: initialSchedule.endTime,
        topic: initialSchedule.topic || '',
        notes: initialSchedule.notes || '',
        recurrenceType: initialSchedule.recurrence?.type || 'none',
        customDays: initialSchedule.recurrence?.daysOfWeek || ['Monday', 'Wednesday', 'Friday'],
        isExtraClass: Boolean(initialSchedule.isExtraClass),
        extraClassReason: initialSchedule.extraClassReason || '',
      });
    } else {
      const selectedClass = availableClasses.find((c) => c.id === defaultClassId) || availableClasses[0];
      const selectedBatch = availableBatches.find(
        (b) => b.id === defaultBatchId || (selectedClass && b.classId === selectedClass.id)
      ) || availableBatches[0];

      setFormData({
        classId: selectedClass?.id || '',
        batchId: selectedBatch?.id || '',
        date: defaultDate || todayStr,
        startTime: selectedBatch?.startTime || '09:00 AM',
        endTime: selectedBatch?.endTime || '10:15 AM',
        topic: '',
        notes: '',
        recurrenceType: 'none',
        customDays: (selectedBatch?.days as DayOfWeek[]) || ['Monday', 'Wednesday', 'Friday'],
        isExtraClass: false,
        extraClassReason: '',
      });
    }
    setError(null);
  }, [initialSchedule, isOpen, defaultDate, defaultClassId, defaultBatchId, availableClasses, availableBatches]);

  // Live conflict detection whenever date, time, or batch changes
  useEffect(() => {
    if (!isOpen || !formData.date || !formData.startTime || !formData.endTime) {
      setConflict({ hasConflict: false });
      return;
    }

    const check = detectScheduleConflict({
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      batchId: formData.batchId,
      excludeScheduleId: initialSchedule?.id,
    });

    setConflict(check);
  }, [formData.date, formData.startTime, formData.endTime, formData.batchId, isOpen, initialSchedule]);

  if (!isOpen) return null;

  // Filter batches matching currently selected class
  const filteredBatches = availableBatches.filter(
    (b) => !formData.classId || b.classId === formData.classId
  );

  const handleClassChange = (classId: string) => {
    const matchedClass = availableClasses.find((c) => c.id === classId);
    const matchedBatches = availableBatches.filter((b) => b.classId === classId);
    const newBatch = matchedBatches[0] || availableBatches[0];

    setFormData((prev) => ({
      ...prev,
      classId,
      batchId: newBatch?.id || prev.batchId,
      startTime: newBatch?.startTime || prev.startTime,
      endTime: newBatch?.endTime || prev.endTime,
    }));
  };

  const handleBatchChange = (batchId: string) => {
    const matched = availableBatches.find((b) => b.id === batchId);
    setFormData((prev) => ({
      ...prev,
      batchId,
      startTime: matched?.startTime || prev.startTime,
      endTime: matched?.endTime || prev.endTime,
    }));
  };

  const handleDurationPreset = (minutes: number) => {
    const startMin = timeStringToMinutes(formData.startTime);
    const newEndMin = startMin + minutes;
    setFormData((prev) => ({
      ...prev,
      endTime: minutesToTimeString(newEndMin),
    }));
  };

  const toggleCustomDay = (day: DayOfWeek) => {
    setFormData((prev) => {
      const exists = prev.customDays.includes(day);
      return {
        ...prev,
        customDays: exists ? prev.customDays.filter((d) => d !== day) : [...prev.customDays, day],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.classId) {
      setError('Please select a class.');
      return;
    }
    if (!formData.batchId) {
      setError('Please select a batch.');
      return;
    }
    if (!formData.date) {
      setError('Schedule date is required.');
      return;
    }
    if (conflict.hasConflict) {
      setError(conflict.message || 'Schedule conflict detected. Please resolve time overlap.');
      return;
    }

    const matchedClass = availableClasses.find((c) => c.id === formData.classId);
    const matchedBatch = availableBatches.find((b) => b.id === formData.batchId);

    onSave({
      classId: formData.classId,
      className: matchedClass?.name,
      batchId: formData.batchId,
      batchName: matchedBatch?.name,
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      topic: formData.topic.trim(),
      notes: formData.notes.trim(),
      isExtraClass: formData.isExtraClass,
      extraClassReason: formData.isExtraClass ? formData.extraClassReason.trim() : undefined,
      recurrence: {
        type: formData.recurrenceType,
        daysOfWeek: formData.recurrenceType === 'custom_days' ? formData.customDays : undefined,
      },
    });

    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <CalendarPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 id="schedule-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isEdit ? 'Edit Scheduled Session' : 'Schedule Mathematics Class'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set class, topic, room, and recurrence with conflict prevention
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Conflict Warning Alert */}
          {conflict.hasConflict && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block mb-0.5">
                  {conflict.type === 'batch' ? 'Batch Schedule Conflict' : 'Teacher Overlap Conflict'}
                </strong>
                <p className="leading-relaxed">{conflict.message}</p>
              </div>
            </div>
          )}

          {error && !conflict.hasConflict && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Class & Batch Select */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Class <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.classId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              >
                {availableClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.academicClass})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Batch <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.batchId}
                onChange={(e) => handleBatchChange(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              >
                {filteredBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code}) — {b.studentIds?.length || 0} students
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Topic */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Teaching Topic / Lesson Focus
            </label>
            <input
              type="text"
              value={formData.topic}
              onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
              placeholder="e.g. Quadratic Equations: Completing the Square & Roots"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Date, Start Time & End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                placeholder="09:00 AM"
                className="w-full text-xs font-mono px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                placeholder="10:15 AM"
                className="w-full text-xs font-mono px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Duration Presets Helper */}
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Quick Duration:</span>
            {[45, 60, 75, 90].map((mins) => (
              <button
                type="button"
                key={mins}
                onClick={() => handleDurationPreset(mins)}
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                +{mins}m
              </button>
            ))}
          </div>

          {/* Recurrence Pattern */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-indigo-500" />
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Recurrence Schedule
              </label>
            </div>

            <select
              value={formData.recurrenceType}
              onChange={(e) => setFormData({ ...formData, recurrenceType: e.target.value as RecurrenceType })}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            >
              {RECURRENCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {formData.recurrenceType === 'custom_days' && (
              <div className="pt-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Select Days of Week
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_DAYS.map((day) => {
                    const isSelected = formData.customDays.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => toggleCustomDay(day)}
                        className={`px-2.5 py-1 text-xs rounded-lg border transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Extra Class Section */}
          <div className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-amber-900 dark:text-amber-200">
              <input
                type="checkbox"
                checked={formData.isExtraClass}
                onChange={(e) => setFormData({ ...formData, isExtraClass: e.target.checked })}
                className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
              />
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                This is an Extra Class (Weekend / Pre-exam doubt solving)
              </span>
            </label>

            {formData.isExtraClass && (
              <div className="pt-1">
                <input
                  type="text"
                  value={formData.extraClassReason}
                  onChange={(e) => setFormData({ ...formData, extraClassReason: e.target.value })}
                  placeholder="Reason (e.g. Pre-exam doubt solving, syllabus catch-up)"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden"
                />
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Class Notes / Preparation Checklist
            </label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Bring scientific calculator, distribute Chapter 4 practice worksheet"
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <Button
              id="btn-cancel-schedule-modal"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="btn-submit-schedule-modal"
              type="submit"
              variant="primary"
              size="sm"
              disabled={conflict.hasConflict}
              icon={<Check className="w-3.5 h-3.5" />}
            >
              {isEdit ? 'Save Changes' : 'Schedule Session'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
