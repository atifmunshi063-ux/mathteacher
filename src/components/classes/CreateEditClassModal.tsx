/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, BookOpen, AlertCircle, Check } from 'lucide-react';
import { ClassItem, AcademicClassLevel, ClassStatusType, BatchItem } from '../../teaching/types';
import { Button } from '../common/Button';

interface CreateEditClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<ClassItem>) => void;
  initialClass?: ClassItem | null;
  availableBatches: BatchItem[];
}

const ACADEMIC_LEVELS: AcademicClassLevel[] = [
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

export const CreateEditClassModal: React.FC<CreateEditClassModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialClass,
  availableBatches,
}) => {
  const isEdit = Boolean(initialClass);

  const [formData, setFormData] = useState({
    name: '',
    academicClass: 'Class 10' as AcademicClassLevel,
    subject: 'Mathematics',
    description: '',
    maxStudents: 35,
    batchIds: [] as string[],
    status: 'active' as ClassStatusType,
  });

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialClass) {
      setFormData({
        name: initialClass.name,
        academicClass: initialClass.academicClass,
        subject: initialClass.subject,
        description: initialClass.description || '',
        maxStudents: initialClass.maxStudents || 35,
        batchIds: initialClass.batchIds || [],
        status: initialClass.status,
      });
    } else {
      setFormData({
        name: '',
        academicClass: 'Class 10',
        subject: 'Mathematics',
        description: '',
        maxStudents: 35,
        batchIds: [],
        status: 'active',
      });
    }
    setError(null);
  }, [initialClass, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Class name is required (e.g. Class 10 Mathematics).');
      return;
    }
    if (!formData.subject.trim()) {
      setError('Subject is required.');
      return;
    }
    if (Number(formData.maxStudents) < 1) {
      setError('Maximum students capacity must be at least 1.');
      return;
    }

    onSave({
      ...formData,
      name: formData.name.trim(),
      subject: formData.subject.trim(),
      description: formData.description.trim(),
      maxStudents: Number(formData.maxStudents),
    });
    onClose();
  };

  const toggleBatch = (batchId: string) => {
    setFormData((prev) => {
      const exists = prev.batchIds.includes(batchId);
      return {
        ...prev,
        batchIds: exists
          ? prev.batchIds.filter((id) => id !== batchId)
          : [...prev.batchIds, batchId],
      };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 id="class-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isEdit ? 'Edit Class' : 'Create Mathematics Class'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure grade level, subject, capacity and linked batches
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

          {/* Class Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Class Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Class 10 Mathematics"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Academic Level & Subject */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Academic Class / Grade <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.academicClass}
                onChange={(e) => setFormData({ ...formData, academicClass: e.target.value as AcademicClassLevel })}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              >
                {ACADEMIC_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                placeholder="Mathematics"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Room & Max Students */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Maximum Students Capacity
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={formData.maxStudents}
                onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Class Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['active', 'inactive', 'archived'] as ClassStatusType[]).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setFormData({ ...formData, status: st })}
                  className={`py-2 px-3 text-xs font-medium rounded-xl border capitalize transition-all ${
                    formData.status === st
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-500 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description / Curriculum Syllabus Focus
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g. Complete secondary board mathematics curriculum covering Algebra, Geometry, and Trigonometry."
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Link Batches */}
          {availableBatches.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Assign Timetable Batches
              </label>
              <div className="max-h-32 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 bg-slate-50/50 dark:bg-slate-800/40">
                {availableBatches.map((batch) => {
                  const isChecked = formData.batchIds.includes(batch.id);
                  return (
                    <label
                      key={batch.id}
                      className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleBatch(batch.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="font-semibold truncate">{batch.name}</span>
                        <span className="text-[11px] text-slate-400 truncate">({batch.className})</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        {batch.studentIds?.length || 0} students
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <Button
              id="btn-cancel-class-modal"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="btn-submit-class-modal"
              type="submit"
              variant="primary"
              size="sm"
              icon={<Check className="w-3.5 h-3.5" />}
            >
              {isEdit ? 'Save Changes' : 'Create Class'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
