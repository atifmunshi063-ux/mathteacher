/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import { Button } from '../common/Button';

interface AddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveNote: (noteText: string) => void;
  studentName: string;
}

export const AddNoteModal: React.FC<AddNoteModalProps> = ({
  isOpen,
  onClose,
  onSaveNote,
  studentName,
}) => {
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNoteText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onSaveNote(noteText.trim());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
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
            id="note-dialog-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Add Mathematics Teacher Note
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Log pedagogical observation or remediation focus for <strong>{studentName}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            required
            rows={4}
            placeholder="e.g. Excellent progress in polynomial factorizations. Recommend attending advanced session for coordinate geometry."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 leading-relaxed"
          />

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!noteText.trim()}
            >
              Save Note
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
