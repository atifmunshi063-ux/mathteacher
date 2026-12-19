/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Copy,
  Archive,
  Printer,
  ChevronRight,
  MoreVertical,
  HelpCircle,
  Award,
  Users,
} from 'lucide-react';
import { Assignment } from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';

interface AssignmentCardProps {
  assignment: Assignment;
  onView: (id: string) => void;
  onEdit: (assignment: Assignment) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore?: (id: string) => void;
  onPrint: (assignment: Assignment) => void;
}

export const AssignmentCard: React.FC<AssignmentCardProps> = ({
  assignment,
  onView,
  onEdit,
  onDuplicate,
  onArchive,
  onRestore,
  onPrint,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const progress = AssignmentService.getAssignmentProgress(assignment.id);

  // Status visual variants
  const getStatusBadge = () => {
    switch (assignment.status) {
      case 'Overdue':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 text-xs font-semibold">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            Overdue
          </span>
        );
      case 'Due Soon':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Due Soon
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Completed
          </span>
        );
      case 'Scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/80 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Scheduled
          </span>
        );
      case 'Draft':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium">
            Draft
          </span>
        );
      case 'Archived':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium">
            Archived
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 text-xs font-semibold">
            Active
          </span>
        );
    }
  };

  // Due date calculation
  const getDueLabel = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (assignment.dueDate === todayStr) {
      return <span className="font-semibold text-amber-600 dark:text-amber-400">Due Today</span>;
    }
    if (assignment.dueDate < todayStr) {
      const diff = Math.ceil(
        (new Date(todayStr).getTime() - new Date(assignment.dueDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      return <span className="font-semibold text-rose-600 dark:text-rose-400">Overdue by {diff}d</span>;
    }
    return <span>Due {assignment.dueDate}</span>;
  };

  const completionPercent =
    progress.totalAssigned > 0
      ? Math.round((progress.checked / progress.totalAssigned) * 100)
      : 0;

  const submissionPercent =
    progress.totalAssigned > 0
      ? Math.round((progress.submitted / progress.totalAssigned) * 100)
      : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-2xs hover:shadow-xs hover:border-indigo-400/80 dark:hover:border-indigo-600/70 transition-all duration-200 flex flex-col justify-between group relative">
      <div>
        {/* Top Header: Code, Type, Priority, Status */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {assignment.assignmentCode}
            </span>
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50">
              {assignment.type}
            </span>
            {assignment.priority === 'High' && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                High Priority
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {getStatusBadge()}

            {/* Overflow Action Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Assignment actions"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-7 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-30 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onView(assignment.id);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-500" />
                      View Details & Grading
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(assignment);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      Edit Assignment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDuplicate(assignment.id);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Copy className="w-3.5 h-3.5 text-blue-500" />
                      Duplicate Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onPrint(assignment);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" />
                      Print Assignment Sheet
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    {assignment.status === 'Archived' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onRestore?.(assignment.id);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center gap-2"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Restore to Active
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onArchive(assignment.id);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center gap-2"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Archive Assignment
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Title and description */}
        <h3
          onClick={() => onView(assignment.id)}
          className="text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors line-clamp-1 mb-1"
        >
          {assignment.title}
        </h3>

        {assignment.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
            {assignment.description}
          </p>
        )}

        {/* Class & Cohort Target */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mb-3.5">
          <div className="flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
            <Users className="w-3.5 h-3.5 text-indigo-500" />
            <span>{assignment.className}</span>
          </div>
          {assignment.batchName && (
            <>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="truncate max-w-[150px]">{assignment.batchName}</span>
            </>
          )}
          {assignment.targetType === 'students' && (
            <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-mono text-[10px]">
              Individual ({assignment.studentIds.length})
            </span>
          )}
        </div>

        {/* Academic Specs Bar */}
        <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800/80 text-xs mb-3.5">
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Questions</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {assignment.questions?.length || 0}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Marks</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {assignment.expectedMarks || 0} pts
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Est. Time</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
              {assignment.estimatedTime || '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Completion & Submission Progress */}
      <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Checked {progress.checked}/{progress.totalAssigned}</span>
            </span>
            <span className="text-slate-600 dark:text-slate-300 font-mono font-semibold">
              {progress.submitted} submitted ({submissionPercent}%)
            </span>
          </div>

          {/* Dual Segment Progress Bar */}
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
            <div
              className="bg-emerald-500 transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
              title={`Checked: ${progress.checked}`}
            />
            <div
              className="bg-amber-400 transition-all duration-300"
              style={{
                width: `${Math.max(0, submissionPercent - completionPercent)}%`,
              }}
              title={`Submitted awaiting check: ${progress.submitted - progress.checked}`}
            />
          </div>
        </div>

        {/* Footer info: dates and view action */}
        <div className="flex items-center justify-between text-xs pt-1">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {getDueLabel()}
          </div>

          <button
            type="button"
            onClick={() => onView(assignment.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
          >
            <span>Review</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
