/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Award,
  Users,
  Printer,
  Edit,
  Copy,
  Archive,
  Eye,
  EyeOff,
  Paperclip,
  CheckCircle2,
  FileText,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { Assignment, StudentSubmissionRecord } from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';
import { MathMarkdown } from '../common/MathView';
import { StudentProgressTable } from './StudentProgressTable';

interface AssignmentDetailViewProps {
  assignmentId: string;
  onBack: () => void;
  onEdit: (assignment: Assignment) => void;
  onDuplicate: (id: string) => void;
  onPrint: (assignment: Assignment) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
}

export const AssignmentDetailView: React.FC<AssignmentDetailViewProps> = ({
  assignmentId,
  onBack,
  onEdit,
  onDuplicate,
  onPrint,
  onArchive,
  onRestore,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'submissions' | 'questions' | 'solution' | 'attachments'>('submissions');
  const [showSolutionKey, setShowSolutionKey] = useState(false);

  const assignment = AssignmentService.getAssignmentById(assignmentId);

  if (!assignment) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Assignment not found
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          Return to Homework List
        </button>
      </div>
    );
  }

  const handleUpdateSubmission = (
    studentId: string,
    updates: Partial<StudentSubmissionRecord>
  ) => {
    AssignmentService.updateStudentSubmission(assignment.id, studentId, updates);
  };

  const getStatusBadge = () => {
    switch (assignment.status) {
      case 'Overdue':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold">
            <AlertCircle className="w-3.5 h-3.5" />
            Overdue
          </span>
        );
      case 'Due Soon':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            Due Soon
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      case 'Scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            Scheduled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold">
            Active
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Assignments</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(assignment)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Edit className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit Assignment</span>
          </button>

          <button
            type="button"
            onClick={() => onDuplicate(assignment.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-blue-500" />
            <span>Duplicate</span>
          </button>

          <button
            type="button"
            onClick={() => onPrint(assignment)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Sheet</span>
          </button>

          {assignment.status === 'Archived' ? (
            <button
              type="button"
              onClick={() => onRestore(assignment.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Restore</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(assignment.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Title Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {assignment.assignmentCode}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900">
                {assignment.type}
              </span>
              {assignment.priority === 'High' && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                  High Priority
                </span>
              )}
              {getStatusBadge()}
            </div>

            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {assignment.title}
            </h1>

            {assignment.description && (
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                {assignment.description}
              </p>
            )}
          </div>
        </div>

        {/* Academic Details Meta Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Class & Batch
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate">
              {assignment.className}
            </span>
            <span className="text-[11px] text-slate-500 block truncate">
              {assignment.batchName || 'All Batches'}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Chapter & Topic
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate">
              {assignment.chapterName || 'General'}
            </span>
            <span className="text-[11px] text-slate-500 block truncate">
              {assignment.topicName || '—'}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Assigned Date
            </span>
            <span className="font-semibold font-mono text-slate-800 dark:text-slate-200">
              {assignment.assignedDate}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Due Date
            </span>
            <span className="font-semibold font-mono text-slate-800 dark:text-slate-200">
              {assignment.dueDate}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Expected Marks
            </span>
            <span className="font-semibold font-mono text-indigo-600 dark:text-indigo-400 text-sm">
              {assignment.expectedMarks} pts
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
              Est. Time & Difficulty
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
              {assignment.estimatedTime || '—'}
            </span>
            <span className="text-[10px] text-slate-500">{assignment.difficulty}</span>
          </div>
        </div>

        {/* Instructions Banner */}
        {assignment.instructions && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Instructions for Students:
            </span>
            <div className="whitespace-pre-line text-slate-600 dark:text-slate-400 leading-relaxed">
              {assignment.instructions}
            </div>
          </div>
        )}
      </div>

      {/* Tabs: Student Submissions, Questions, Solution Key, Attachments */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('submissions')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'submissions'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Student Submissions & Grading</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('questions')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'questions'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Questions & Problems ({assignment.questions?.length || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('solution')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'solution'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Solution & Answer Key</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('attachments')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeSubTab === 'attachments'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Paperclip className="w-4 h-4" />
          <span>Attachments ({assignment.attachments?.length || 0})</span>
        </button>
      </div>

      {/* Sub-tab: SUBMISSIONS & GRADING */}
      {activeSubTab === 'submissions' && (
        <StudentProgressTable
          assignment={assignment}
          onUpdateSubmission={handleUpdateSubmission}
        />
      )}

      {/* Sub-tab: QUESTIONS */}
      {activeSubTab === 'questions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Total {assignment.questions?.length || 0} questions • Expected Total:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {assignment.expectedMarks} Marks
              </strong>
            </span>
          </div>

          <div className="space-y-3">
            {assignment.questions && assignment.questions.length > 0 ? (
              assignment.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {q.type || 'Problem'}
                      </span>
                      {q.difficulty && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                          {q.difficulty}
                        </span>
                      )}
                    </div>

                    <span className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-1 rounded">
                      {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 leading-relaxed">
                    <MathMarkdown content={q.questionText} />
                  </div>

                  {q.solution && (
                    <div className="p-2.5 rounded bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-[11px] text-emerald-900 dark:text-emerald-200">
                      <span className="font-semibold block mb-0.5">Quick Solution Note:</span>
                      <MathMarkdown content={q.solution} />
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                No questions defined for this assignment.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab: SOLUTION KEY */}
      {activeSubTab === 'solution' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Teacher Solution Key & Grading Reference
              </h3>
              <p className="text-xs text-slate-500">
                Keep hidden while displaying screens in classroom
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowSolutionKey((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {showSolutionKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSolutionKey ? 'Hide Solution Key' : 'Reveal Solution Key'}</span>
            </button>
          </div>

          {showSolutionKey ? (
            <div className="space-y-4 pt-2">
              {assignment.solution?.finalAnswer && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                    Final Answers:
                  </span>
                  <p className="font-mono text-slate-700 dark:text-slate-300">
                    {assignment.solution.finalAnswer}
                  </p>
                </div>
              )}

              {assignment.solution?.detailedSolution && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                    Detailed Step-by-Step Solution:
                  </span>
                  <MathMarkdown content={assignment.solution.detailedSolution} />
                </div>
              )}

              {assignment.solution?.hints && assignment.solution.hints.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs">
                  <span className="font-bold text-amber-900 dark:text-amber-200 block mb-1">
                    Grading Hints & Checkpoints:
                  </span>
                  <ul className="list-disc list-inside text-amber-800 dark:text-amber-300 space-y-0.5">
                    {assignment.solution.hints.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {assignment.solution?.commonMistakes && assignment.solution.commonMistakes.length > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 text-xs">
                  <span className="font-bold text-rose-900 dark:text-rose-200 block mb-1">
                    Common Mistakes to Penalize / Correct:
                  </span>
                  <ul className="list-disc list-inside text-rose-800 dark:text-rose-300 space-y-0.5">
                    {assignment.solution.commonMistakes.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {assignment.teacherNotes && (
                <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-xs">
                  <span className="font-bold text-blue-900 dark:text-blue-200 block mb-1">
                    Teacher Private Notes:
                  </span>
                  <p className="text-blue-800 dark:text-blue-300">{assignment.teacherNotes}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-10 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <EyeOff className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Solution Key is Hidden
              </p>
              <p className="text-[11px] text-slate-400">
                Click &quot;Reveal Solution Key&quot; above to view step-by-step answers and grading criteria.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab: ATTACHMENTS */}
      {activeSubTab === 'attachments' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Attached Reference Material
          </h3>

          {assignment.attachments && assignment.attachments.length > 0 ? (
            <div className="space-y-2">
              {assignment.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Paperclip className="w-4 h-4 text-indigo-500" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {att.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500 uppercase font-mono">
                      {att.type}
                    </span>
                    <span className="text-[11px] text-slate-400">{att.size}</span>
                  </div>

                  <a
                    href={att.url || '#'}
                    onClick={(e) => {
                      if (att.url === '#') e.preventDefault();
                    }}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                  >
                    Download File
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No files attached to this assignment.</p>
          )}
        </div>
      )}
    </div>
  );
};
