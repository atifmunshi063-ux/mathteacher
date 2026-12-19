/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Sparkles, Plus, Trash2, BookOpen, Clock, Award } from 'lucide-react';
import { AssignmentTemplate } from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';

interface AssignmentTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseTemplate: (template: AssignmentTemplate) => void;
}

export const AssignmentTemplateModal: React.FC<AssignmentTemplateModalProps> = ({
  isOpen,
  onClose,
  onUseTemplate,
}) => {
  const [templates, setTemplates] = useState<AssignmentTemplate[]>(() =>
    AssignmentService.getTemplates()
  );
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [classLevel, setClassLevel] = useState('Class 10');
  const [estimatedTime, setEstimatedTime] = useState('45 minutes');
  const [defaultMarks, setDefaultMarks] = useState(20);
  const [instructions, setInstructions] = useState('');

  if (!isOpen) return null;

  const handleDelete = (id: string) => {
    AssignmentService.deleteTemplate(id);
    setTemplates(AssignmentService.getTemplates());
  };

  const handleCreate = () => {
    if (!name.trim()) return;
    const newT = AssignmentService.createTemplate({
      name: name.trim(),
      type: 'Homework',
      classLevel,
      subject: 'Mathematics',
      instructions:
        instructions ||
        '1. Complete in homework notebook.\n2. Show all formula derivations and steps.',
      estimatedTime,
      defaultMarks,
      difficulty: 'Medium',
    });
    setTemplates(AssignmentService.getTemplates());
    setName('');
    setInstructions('');
    setShowCreate(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Homework & Assignment Templates
              </h3>
              <p className="text-xs text-slate-500">
                Predefined structures for routine homework and practice sheets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Available Templates ({templates.length})
            </span>
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreate ? 'Cancel New Template' : 'Create Custom Template'}</span>
            </button>
          </div>

          {showCreate && (
            <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
              <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                New Assignment Template
              </h4>
              <div className="space-y-1">
                <input
                  type="text"
                  placeholder="Template Name (e.g. Class 10 Board Revision Drill)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  <option value="Class 9">Class 9</option>
                  <option value="Class 10">Class 10</option>
                  <option value="Class 11">Class 11</option>
                  <option value="Class 12">Class 12</option>
                </select>

                <input
                  type="text"
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(e.target.value)}
                  placeholder="Time (e.g. 45 mins)"
                  className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                />

                <input
                  type="number"
                  value={defaultMarks}
                  onChange={(e) => setDefaultMarks(parseInt(e.target.value, 10) || 10)}
                  placeholder="Marks (e.g. 20)"
                  className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Default student instructions..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={!name.trim()}
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40"
                >
                  Save Template
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {templates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                        {tmpl.classLevel}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">{tmpl.type}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {tmpl.name}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUseTemplate(tmpl);
                        onClose();
                      }}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
                    >
                      Use Template
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tmpl.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      title="Delete Template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-500 whitespace-pre-line line-clamp-2">
                  {tmpl.instructions}
                </p>

                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {tmpl.estimatedTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    {tmpl.defaultMarks} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
