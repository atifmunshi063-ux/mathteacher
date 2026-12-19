/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Printer, CheckSquare, Sparkles, FileText, AlertCircle } from 'lucide-react';
import { Assignment } from '../../homework/types';
import { MathMarkdown } from '../common/MathView';

interface PrintableAssignmentModalProps {
  assignment: Assignment | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableAssignmentModal: React.FC<PrintableAssignmentModalProps> = ({
  assignment,
  isOpen,
  onClose,
}) => {
  const [includeSolutions, setIncludeSolutions] = useState(false);
  const [showWorkspace, setShowWorkspace] = useState(true);

  if (!isOpen || !assignment) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white text-slate-900 border border-slate-300 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Controls Bar (Hidden in Print) */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Print Preview: {assignment.assignmentCode}
              </h3>
              <p className="text-[11px] text-slate-500">
                Optimized layout for paper handout, PDF export or physical worksheet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSolutions}
                onChange={(e) => setIncludeSolutions(e.target.checked)}
                className="rounded text-indigo-600"
              />
              <span>Include Solution Key (Teacher Copy)</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showWorkspace}
                onChange={(e) => setShowWorkspace(e.target.checked)}
                className="rounded text-indigo-600"
              />
              <span>Workspace Lines</span>
            </label>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-2xs"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Document Container */}
        <div className="flex-1 overflow-y-auto p-8 sm:p-12 font-serif text-slate-900 bg-white print:p-0 print:overflow-visible">
          {/* Institution / Teacher Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-6 text-center space-y-1">
            <h1 className="text-xl font-bold tracking-tight uppercase font-sans">
              Mathematics Department • Assignment Sheet
            </h1>
            <p className="text-xs font-sans text-slate-600 tracking-wide uppercase">
              Teacher Command Center • Academic Session 2026-2027
            </p>
          </div>

          {/* Student & Assignment Meta Header */}
          <div className="grid grid-cols-2 gap-4 pb-4 mb-6 border-b border-slate-300 font-sans text-xs">
            <div className="space-y-1.5">
              <div>
                <span className="font-bold">Assignment: </span>
                <span className="font-semibold text-slate-800">{assignment.title}</span>
              </div>
              <div>
                <span className="font-bold">Code: </span>
                <span className="font-mono">{assignment.assignmentCode}</span>
                <span className="mx-2">•</span>
                <span className="font-bold">Type: </span>
                <span>{assignment.type}</span>
              </div>
              <div>
                <span className="font-bold">Class: </span>
                <span>{assignment.className}</span>
                {assignment.batchName && (
                  <>
                    <span className="mx-1">•</span>
                    <span>{assignment.batchName}</span>
                  </>
                )}
              </div>
              {assignment.chapterName && (
                <div>
                  <span className="font-bold">Chapter/Topic: </span>
                  <span>
                    {assignment.chapterName}
                    {assignment.topicName ? ` (${assignment.topicName})` : ''}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 text-right">
              <div>
                <span className="font-bold">Assigned: </span>
                <span>{assignment.assignedDate}</span>
                <span className="mx-2">•</span>
                <span className="font-bold">Due Date: </span>
                <span className="underline font-semibold">{assignment.dueDate}</span>
              </div>
              <div>
                <span className="font-bold">Total Marks: </span>
                <span className="font-mono font-bold">{assignment.expectedMarks} pts</span>
                <span className="mx-2">•</span>
                <span className="font-bold">Est. Time: </span>
                <span>{assignment.estimatedTime || '45 mins'}</span>
              </div>
              {/* Student Name & Roll line */}
              <div className="pt-2">
                <span className="text-slate-500">Student Name: _____________________________________</span>
              </div>
              <div>
                <span className="text-slate-500">Roll No: __________________  Date: __________________</span>
              </div>
            </div>
          </div>

          {/* Instructions Box */}
          {assignment.instructions && (
            <div className="p-3 mb-6 bg-slate-50 border border-slate-200 rounded font-sans text-xs space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] text-slate-600 block">
                General Instructions:
              </span>
              <div className="whitespace-pre-line text-slate-700 leading-relaxed">
                {assignment.instructions}
              </div>
            </div>
          )}

          {/* Questions Section */}
          <div className="space-y-8">
            <h2 className="text-sm font-bold uppercase tracking-wider font-sans border-b border-slate-200 pb-1">
              Problems & Exercises ({assignment.questions?.length || 0})
            </h2>

            {assignment.questions && assignment.questions.length > 0 ? (
              assignment.questions.map((q, idx) => (
                <div key={q.id} className="space-y-3 break-inside-avoid">
                  <div className="flex items-start justify-between gap-4 font-sans">
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-sm">Q{idx + 1}.</span>
                      {q.type && (
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {q.type}
                        </span>
                      )}
                    </div>

                    <span className="font-mono font-bold text-xs shrink-0 text-slate-700">
                      [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                    </span>
                  </div>

                  {/* Math text */}
                  <div className="text-sm leading-relaxed pl-6">
                    <MathMarkdown content={q.questionText} />
                  </div>

                  {/* Workspace lines if worksheet mode */}
                  {showWorkspace && (
                    <div className="pl-6 pt-2 space-y-3 opacity-30">
                      <div className="border-b border-dashed border-slate-400 h-6" />
                      <div className="border-b border-dashed border-slate-400 h-6" />
                      <div className="border-b border-dashed border-slate-400 h-6" />
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">No questions listed on this sheet.</p>
            )}
          </div>

          {/* Optional Teacher Solution Section */}
          {includeSolutions && (
            <div className="mt-12 pt-6 border-t-2 border-slate-900 break-before-page space-y-4 font-sans">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertCircle className="w-5 h-5" />
                <h2 className="text-base font-bold uppercase tracking-wider">
                  Teacher Solution Key & Grading Reference
                </h2>
              </div>
              <p className="text-xs text-slate-500">Confidential • For Evaluator Use Only</p>

              {assignment.solution?.finalAnswer && (
                <div className="p-3 bg-slate-50 rounded border border-slate-200 text-xs">
                  <span className="font-bold block mb-1">Final Answers:</span>
                  <span className="font-mono">{assignment.solution.finalAnswer}</span>
                </div>
              )}

              {assignment.solution?.detailedSolution && (
                <div className="p-3 bg-slate-50 rounded border border-slate-200 text-xs">
                  <span className="font-bold block mb-1">Step-by-Step Mathematical Working:</span>
                  <MathMarkdown content={assignment.solution.detailedSolution} />
                </div>
              )}

              {assignment.solution?.hints && assignment.solution.hints.length > 0 && (
                <div className="text-xs">
                  <span className="font-bold block mb-1">Grading Hints:</span>
                  <ul className="list-disc list-inside text-slate-700">
                    {assignment.solution.hints.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
