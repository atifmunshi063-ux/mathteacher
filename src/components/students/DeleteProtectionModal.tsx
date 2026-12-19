/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AlertOctagon, Trash2, X } from 'lucide-react';
import { Button } from '../common/Button';

interface DeleteProtectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
  studentName: string;
  studentId: string;
}

export const DeleteProtectionModal: React.FC<DeleteProtectionModalProps> = ({
  isOpen,
  onClose,
  onConfirmDelete,
  studentName,
  studentId,
}) => {
  const [typedConfirmation, setTypedConfirmation] = useState('');
  const requiredPhrase = studentName.trim();

  useEffect(() => {
    if (isOpen) {
      setTypedConfirmation('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isConfirmed =
    typedConfirmation.trim().toLowerCase() === requiredPhrase.toLowerCase() ||
    typedConfirmation.trim().toUpperCase() === 'DELETE';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3
            id="delete-dialog-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 text-rose-600 dark:text-rose-400"
          >
            <span>Permanent Deletion Warning</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
            You are about to permanently delete <strong>{studentName}</strong> (
            <code>{studentId}</code>). This action cannot be undone. All future attendance, marks, and notes history will be permanently wiped.
          </p>
        </div>

        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-900 dark:text-rose-300">
          <p className="font-semibold mb-1">Safety Lock Required</p>
          <p className="text-[11px] opacity-90">
            To confirm permanent deletion, please type{' '}
            <code className="bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded font-mono font-bold select-all">
              {studentName}
            </code>{' '}
            or <code className="bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded font-mono font-bold">DELETE</code> below:
          </p>
        </div>

        <div>
          <input
            type="text"
            placeholder={`Type "${studentName}" or "DELETE"`}
            value={typedConfirmation}
            onChange={(e) => setTypedConfirmation(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={!isConfirmed}
            onClick={() => {
              if (isConfirmed) {
                onConfirmDelete();
                onClose();
              }
            }}
            icon={<Trash2 className="w-4 h-4" />}
          >
            Permanently Delete
          </Button>
        </div>
      </div>
    </div>
  );
};
