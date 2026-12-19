/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Users, AlertCircle, Check } from 'lucide-react';
import { BatchItem, ClassItem, DayOfWeek, BatchStatusType, BoardType } from '../../teaching/types';
import { Button } from '../common/Button';

interface CreateEditBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<BatchItem>) => void;
  initialBatch?: BatchItem | null;
  availableClasses: ClassItem[];
}

const ALL_DAYS: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const CreateEditBatchModal: React.FC<CreateEditBatchModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialBatch,
  availableClasses,
}) => {
  const isEdit = Boolean(initialBatch);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    classId: '',
    className: 'General Batch',
    board: '' as BoardType | '',
    capacity: 35,
    days: ['Monday', 'Wednesday', 'Friday'] as DayOfWeek[],
    startTime: '06:00 PM',
    endTime: '07:30 PM',
    status: 'active' as BatchStatusType,
    notes: '',
    attendanceRules: {
      enabled: false,
      minimumPercentage: 75,
    },
  });

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialBatch) {
      setFormData({
        code: initialBatch.code,
        name: initialBatch.name,
        classId: initialBatch.classId,
        className: initialBatch.className,
        board: initialBatch.board,
        capacity: initialBatch.capacity,
        days: initialBatch.days || ['Monday', 'Wednesday', 'Friday'],
        startTime: initialBatch.startTime || '06:00 PM',
        endTime: initialBatch.endTime || '07:30 PM',
        status: initialBatch.status,
        notes: initialBatch.notes || '',
        attendanceRules: initialBatch.attendanceRules || {
          enabled: false,
          minimumPercentage: 75,
        },
      });
    } else {
      const defaultClass = availableClasses[0];
      setFormData({
        code: `B-${Date.now().toString().slice(-4)}`,
        name: '',
        classId: defaultClass?.id || '',
        className: 'General Batch',
        board: '',
        capacity: 35,
        days: ['Monday', 'Wednesday', 'Friday'],
        startTime: '06:00 PM',
        endTime: '07:30 PM',
        status: 'active',
        notes: '',
        attendanceRules: {
          enabled: false,
          minimumPercentage: 75,
        },
      });
    }
    setError(null);
  }, [initialBatch, availableClasses, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (day: DayOfWeek) => {
    setFormData((prev) => {
      const exists = prev.days.includes(day);
      return {
        ...prev,
        days: exists ? prev.days.filter((d) => d !== day) : [...prev.days, day],
      };
    });
  };

  const handleClassChange = (classId: string) => {
    setFormData((prev) => ({
      ...prev,
      classId
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Batch name is required (e.g. Evening Batch A).');
      return;
    }
    if (!formData.board) {
      setError('Please select a Board (e.g. West Bengal Board or CBSE).');
      return;
    }
    if (formData.days.length === 0) {
      setError('Please select at least one schedule day for this batch.');
      return;
    }
    if (Number(formData.capacity) < 1) {
      setError('Capacity must be at least 1 student.');
      return;
    }

    onSave({
      ...formData,
      academicClass: formData.className as any,
      classId: formData.classId || formData.className.toLowerCase().replace(/\s+/g, '_'),
      board: formData.board as BoardType,
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      capacity: Number(formData.capacity),
      notes: formData.notes.trim(),
      attendanceRules: formData.attendanceRules,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 id="batch-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isEdit ? 'Edit Timetable Batch' : 'Create Teaching Batch'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage cohort capacity and schedule timing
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
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Batch Code & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Batch Code / ID
              </label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="e.g. C10-EVE-A"
                className="w-full text-xs font-mono uppercase px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Batch Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Evening Batch A"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Academic Grade & Board */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Academic Grade / Standard <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={formData.className}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({
                    ...formData,
                    className: val,
                    classId: val.toLowerCase().replace(/\s+/g, '_'),
                  });
                }}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
                <option value="General Batch">General Batch</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Board <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={formData.board}
                onChange={(e) => setFormData({ ...formData, board: e.target.value as BoardType | '' })}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">— Select Board —</option>
                <option value="West Bengal Board">West Bengal Board</option>
                <option value="CBSE">CBSE</option>
              </select>
            </div>
          </div>

          {/* Capacity */}
          <div className="grid grid-cols-1 gap-3">

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Maximum Capacity (Seats) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Schedule Days */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Weekly Routine Days <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((day) => {
                const isSelected = formData.days.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-500 font-semibold shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Time, End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Start Time
              </label>
              <input
                type="text"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                placeholder="06:00 PM"
                className="w-full text-xs font-mono px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                End Time
              </label>
              <input
                type="text"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                placeholder="07:30 PM"
                className="w-full text-xs font-mono px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>


          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Internal Batch Notes
            </label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Evening session for self-study students and commuters."
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          {/* Attendance Rules */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700/50 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Custom Attendance Rules
                </label>
                <p className="text-[10px] text-slate-500">
                  Enforce strict minimum attendance criteria for this batch
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={formData.attendanceRules.enabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      attendanceRules: { ...formData.attendanceRules, enabled: e.target.checked },
                    })
                  }
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {formData.attendanceRules.enabled && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Minimum Required Attendance (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={formData.attendanceRules.minimumPercentage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      attendanceRules: {
                        ...formData.attendanceRules,
                        minimumPercentage: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <Button
              id="btn-cancel-batch-modal"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="btn-submit-batch-modal"
              type="submit"
              variant="primary"
              size="sm"
              icon={<Check className="w-3.5 h-3.5" />}
            >
              {isEdit ? 'Save Changes' : 'Create Batch'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
