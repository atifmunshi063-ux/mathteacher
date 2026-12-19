import { generateSafeId } from "../../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Zap, Calendar, BookOpen, FolderKanban } from 'lucide-react';
import { Assignment, AssignmentQuestion, AssignmentType, AssignmentPriority } from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';
import { QuestionBankSelectorModal } from './QuestionBankSelectorModal';
import { getAllStudents } from '../../students/service';

interface QuickCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (assignment: Assignment) => void;
}

export const QuickCreateModal: React.FC<QuickCreateModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [className, setClassName] = useState('Class 10 Mathematics');
  const [batchName, setBatchName] = useState('Morning Batch (07:30 AM)');
  const [type, setType] = useState<AssignmentType>('Homework');
  const [priority, setPriority] = useState<AssignmentPriority>('Normal');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [quickQuestionText, setQuickQuestionText] = useState('');
  const [quickQuestionMarks, setQuickQuestionMarks] = useState(5);
  const [isQBOpen, setIsQBOpen] = useState(false);
  const [selectedQuestions, setSelectedQuestions] = useState<AssignmentQuestion[]>([]);

  if (!isOpen) return null;

  const handleSelectFromQB = (qbItem: any) => {
    setSelectedQuestions((prev) => [
      ...prev,
      {
        id: generateSafeId("q-quick"),
        questionNumber: prev.length + 1,
        questionId: qbItem.id,
        questionText: qbItem.questionText,
        marks: qbItem.marks,
        type: qbItem.type,
        difficulty: qbItem.difficulty,
        solution: qbItem.solution,
      },
    ]);
  };

  const handleSave = () => {
    if (!title.trim()) return;

    let finalQuestions: AssignmentQuestion[] = [...selectedQuestions];
    if (quickQuestionText.trim()) {
      finalQuestions.push({
        id: `q-quick-manual-${Date.now()}`,
        questionNumber: finalQuestions.length + 1,
        questionText: quickQuestionText.trim(),
        marks: quickQuestionMarks,
        type: 'Short',
        difficulty: 'Medium',
      });
    }

    const totalMarks =
      finalQuestions.length > 0
        ? finalQuestions.reduce((acc, q) => acc + (q.marks || 0), 0)
        : 10;

    const todayStr = new Date().toISOString().split('T')[0];

    // Target enrolled students
    const allStudents = getAllStudents();
    const targetedStudents = allStudents.filter(
      (s) => s.className.toLowerCase().includes(className.toLowerCase()) || s.batchName === batchName
    );
    const assignedStudents = targetedStudents.length > 0 ? targetedStudents : allStudents;

    const subs: Record<string, any> = {};
    assignedStudents.forEach((s) => {
      subs[s.id] = {
        studentId: s.id,
        studentName: s.name,
        rollNumber: s.rollNumber || '',
        status: 'Not Started',
      };
    });

    const newAssignment = AssignmentService.createAssignment({
      title: title.trim(),
      description: 'Quick homework assigned during class session.',
      type,
      classId: className.toLowerCase().replace(/\s+/g, '_'),
      className,
      batchName,
      targetType: 'batch',
      studentIds: assignedStudents.map((s) => s.id),
      difficulty: 'Medium',
      questions: finalQuestions,
      attachments: [],
      instructions: 'Complete by due date in homework notebook. Show all working steps clearly.',
      assignedDate: todayStr,
      dueDate,
      expectedMarks: totalMarks,
      estimatedTime: '30 minutes',
      priority,
      status: 'Active',
      solution: {},
      studentSubmissions: subs,
    });

    onCreated(newAssignment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Quick Create Homework
              </h3>
              <p className="text-xs text-slate-500">Fast 30-second assignment setup</p>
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

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Exercise 4.2 Quadratic Factoring Practice"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Class
              </label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="Class 10 Mathematics">Class 10</option>
                <option value="Class 11 Mathematics">Class 11</option>
                <option value="Class 12 Mathematics">Class 12</option>
                <option value="Class 9 Mathematics">Class 9</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Quick Question Text (Optional)
              </label>
              <button
                type="button"
                onClick={() => setIsQBOpen(true)}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <FolderKanban className="w-3 h-3" />
                <span>+ From Question Bank ({selectedQuestions.length})</span>
              </button>
            </div>
            <textarea
              rows={3}
              placeholder="e.g. Solve $x^2 - 7x + 10 = 0$ using factoring method..."
              value={quickQuestionText}
              onChange={(e) => setQuickQuestionText(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!title.trim()}
            onClick={handleSave}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-40"
          >
            Assign Now
          </button>
        </div>
      </div>

      <QuestionBankSelectorModal
        isOpen={isQBOpen}
        onClose={() => setIsQBOpen(false)}
        onSelectQuestion={handleSelectFromQB}
        currentClassLevel={className}
      />
    </div>
  );
};
