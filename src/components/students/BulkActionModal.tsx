/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Layers, X, Check } from 'lucide-react';
import { Batch } from '../../students/types';
import { Button } from '../common/Button';

interface BulkActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  batches: Batch[];
  onApplyClass: (newClass: string) => void;
  onApplyBatch: (newBatchId: string, newBatchName: string) => void;
}

const CLASS_OPTIONS = ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

export const BulkActionModal: React.FC<BulkActionModalProps> = ({
  isOpen,
  onClose,
  selectedCount,
  batches,
  onApplyClass,
  onApplyBatch,
}) => {
  const [actionType, setActionType] = useState<'class' | 'batch'>('class');
  const [selectedClass, setSelectedClass] = useState(CLASS_OPTIONS[2]);
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || '');

  if (!isOpen) return null;

  const handleApply = () => {
    if (actionType === 'class') {
      onApplyClass(selectedClass);
    } else {
      const b = batches.find((item) => item.id === selectedBatchId);
      if (b) {
        onApplyBatch(b.id, b.name);
      }
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-action-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3 id="bulk-action-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            Bulk Modify {selectedCount} Students
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Reassign class or timetable batch in batch for selected records
          </p>
        </div>

        {/* Action Type Selector */}
        <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActionType('class')}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              actionType === 'class'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Change Class / Grade
          </button>
          <button
            type="button"
            onClick={() => setActionType('batch')}
            className={`flex-1 py-1.5 rounded-md transition-colors ${
              actionType === 'batch'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Change Timetable Batch
          </button>
        </div>

        {actionType === 'class' ? (
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Select New Class for {selectedCount} Students
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Select New Batch for {selectedCount} Students
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.className} — {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleApply} icon={<Check className="w-4 h-4" />}>
            Apply Changes
          </Button>
        </div>
      </div>
    </div>
  );
};
