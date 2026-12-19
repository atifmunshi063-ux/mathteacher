/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { X, Search, Users, AlertCircle, Check, UserPlus } from 'lucide-react';
import { BatchItem } from '../../teaching/types';
import { getAllStudents } from '../../students/service';
import { Student } from '../../students/types';
import { Button } from '../common/Button';

interface AddStudentsToBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: BatchItem;
  onAddStudents: (studentIds: string[]) => void;
}

export const AddStudentsToBatchModal: React.FC<AddStudentsToBatchModalProps> = ({
  isOpen,
  onClose,
  batch,
  onAddStudents,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Get all active students from Step 3
  const allStudents = useMemo(() => {
    return getAllStudents().filter((s) => s.status === 'active');
  }, [isOpen]);

  // Exclude students who are ALREADY enrolled in this specific batch
  const currentBatchStudentIds = batch.studentIds || [];
  const availableStudents = useMemo(() => {
    return allStudents.filter((s) => !currentBatchStudentIds.includes(s.id));
  }, [allStudents, currentBatchStudentIds]);

  // Filter based on search query and matching class level
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return availableStudents.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q);

      return matchSearch;
    });
  }, [availableStudents, searchQuery]);

  const remainingSpots = Math.max(0, batch.capacity - currentBatchStudentIds.length);

  const toggleSelect = (id: string) => {
    setError(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= remainingSpots) {
        setError(`Cannot select more than ${remainingSpots} student(s). Capacity limit reached.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSelectAllFiltered = () => {
    setError(null);
    const candidateIds = filteredStudents.map((s) => s.id);
    const combined = Array.from(new Set([...selectedIds, ...candidateIds]));
    if (combined.length > remainingSpots) {
      setSelectedIds(combined.slice(0, remainingSpots));
      setError(`Selected maximum allowed ${remainingSpots} students according to batch capacity.`);
    } else {
      setSelectedIds(combined);
    }
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
    setError(null);
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0) {
      setError('Please select at least one student to add.');
      return;
    }
    if (selectedIds.length > remainingSpots) {
      setError(`Cannot add ${selectedIds.length} students. Only ${remainingSpots} spot(s) remaining.`);
      return;
    }

    onAddStudents(selectedIds);
    setSelectedIds([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-students-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 id="add-students-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                Enroll Students in {batch.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selecting existing verified student records from Mathematics Roster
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

        {/* Capacity Overview Bar */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-850/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Batch Capacity: {currentBatchStudentIds.length} / {batch.capacity} Students
            </span>
          </div>

          <span className={`font-semibold px-2.5 py-1 rounded-md text-[11px] font-mono ${
            remainingSpots > 0
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60'
          }`}>
            {remainingSpots} spot{remainingSpots === 1 ? '' : 's'} remaining
          </span>
        </div>

        {/* Search & Actions Bar */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students by name, roll number, or student ID..."
                className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {filteredStudents.length > 0 && remainingSpots > 0 && (
              <Button
                id="btn-select-all-filtered"
                variant="outline"
                size="sm"
                onClick={handleSelectAllFiltered}
              >
                Select All
              </Button>
            )}

            {selectedIds.length > 0 && (
              <Button
                id="btn-clear-selection"
                variant="ghost"
                size="sm"
                onClick={handleClearSelection}
              >
                Clear
              </Button>
            )}
          </div>

          {/* Student Selection Roster */}
          <div className="max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500">
                {searchQuery
                  ? 'No students matched your search criteria.'
                  : 'All students are already enrolled in this batch, or no students match.'}
              </div>
            ) : (
              filteredStudents.map((student) => {
                const isSelected = selectedIds.includes(student.id);
                return (
                  <div
                    key={student.id}
                    onClick={() => toggleSelect(student.id)}
                    className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // Handled by container click
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />

                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                        {student.name.charAt(0)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {student.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            ({student.studentId})
                          </span>
                          <span className="text-[11px] px-1.5 py-0.2 rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                            {student.className}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <span>Roll: #{student.rollNumber}</span>
                          <span>•</span>
                          <span>Current: {student.batchName || 'Unassigned'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {isSelected ? (
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Selected
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Click to add</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {selectedIds.length}
            </strong>{' '}
            student{selectedIds.length === 1 ? '' : 's'} selected
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              id="btn-cancel-add-students"
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              id="btn-confirm-add-students"
              type="button"
              variant="primary"
              size="sm"
              disabled={selectedIds.length === 0 || remainingSpots === 0}
              onClick={handleConfirm}
              icon={<Check className="w-3.5 h-3.5" />}
            >
              Add Selected ({selectedIds.length})
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
