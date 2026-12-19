/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Search,
  Filter,
  Users,
  Award,
  CheckCheck,
  Edit3,
  FileText,
  ExternalLink,
  Eye,
} from 'lucide-react';
import { Assignment, StudentHomeworkStatus, StudentSubmissionRecord } from '../../homework/types';
import { AssignmentService } from '../../homework/assignmentService';

interface StudentProgressTableProps {
  assignment: Assignment;
  onUpdateSubmission: (studentId: string, updates: Partial<StudentSubmissionRecord>) => void;
}

const STATUS_COLORS: Record<StudentHomeworkStatus, { bg: string; text: string; border: string }> = {
  Checked: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  Submitted: {
    bg: 'bg-blue-50 dark:bg-blue-950/60',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-800',
  },
  'In Progress': {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800',
  },
  'Not Started': {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
  },
  'Not Submitted': {
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-200 dark:border-rose-800',
  },
  Excused: {
    bg: 'bg-purple-50 dark:bg-purple-950/60',
    text: 'text-purple-700 dark:text-purple-300',
    border: 'border-purple-200 dark:border-purple-800',
  },
};

const FEEDBACK_PRESETS = [
  'Excellent presentation & step rigor.',
  'Good effort. Show more intermediate steps.',
  'Watch for algebraic calculation slips.',
  'Verify discriminant before finding roots.',
  'Worksheet partially complete.',
];

export const StudentProgressTable: React.FC<StudentProgressTableProps> = ({
  assignment,
  onUpdateSubmission,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  const progress = useMemo(() => {
    return AssignmentService.getAssignmentProgress(assignment.id);
  }, [assignment]);

  const submissionsList = useMemo(() => {
    const subs = Object.values(assignment.studentSubmissions || {});
    return subs.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) {
        return false;
      }
      if (search.trim() !== '') {
        const q = search.toLowerCase().trim();
        const matches =
          s.studentName.toLowerCase().includes(q) ||
          (s.rollNumber && s.rollNumber.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [assignment.studentSubmissions, statusFilter, search]);

  const handleExportCSV = () => {
    AssignmentService.exportAssignmentProgressCSV(assignment);
  };

  const handleMarkAllChecked = () => {
    AssignmentService.markAllSubmittedAsChecked(assignment.id);
  };

  return (
    <div className="space-y-4">
      {/* Top Metric Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            Total Assigned
          </span>
          <span className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {progress.totalAssigned}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            Submitted
          </span>
          <span className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
            {progress.submitted}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            Checked / Graded
          </span>
          <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {progress.checked}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            Pending Checks
          </span>
          <span className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {progress.pending}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            Avg. Score
          </span>
          <span className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {progress.averageMarks !== undefined
              ? `${progress.averageMarks} / ${assignment.expectedMarks}`
              : '—'}
          </span>
        </div>
      </div>

      {/* Control Bar: Search, Status Filter & Bulk Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student or roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses ({Object.keys(assignment.studentSubmissions || {}).length})</option>
            <option value="Submitted">Submitted (Waiting Review)</option>
            <option value="Checked">Checked</option>
            <option value="In Progress">In Progress</option>
            <option value="Not Started">Not Started</option>
            <option value="Not Submitted">Not Submitted</option>
            <option value="Excused">Excused</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllChecked}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
            title="Mark all submitted assignments as checked with full marks"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark Submitted as Checked</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Submissions Roster Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
              <th className="py-3 px-4 w-16">Roll</th>
              <th className="py-3 px-4">Student Name</th>
              <th className="py-3 px-4 w-36">Submission Status</th>
              <th className="py-3 px-4 w-40">Attached Solution</th>
              <th className="py-3 px-4 w-28">Submitted Date</th>
              <th className="py-3 px-4 w-32">Marks ({assignment.expectedMarks} pts)</th>
              <th className="py-3 px-4">Teacher Feedback / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {submissionsList.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400 italic">
                  No student records match the current filter.
                </td>
              </tr>
            ) : (
              submissionsList.map((sub) => {
                const colors = STATUS_COLORS[sub.status] || STATUS_COLORS['Not Started'];
                return (
                  <tr
                    key={sub.studentId}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Roll No */}
                    <td className="py-3 px-4 font-mono font-medium text-slate-500">
                      {sub.rollNumber || '—'}
                    </td>

                    {/* Student Name */}
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {sub.studentName}
                    </td>

                    {/* Status Dropdown */}
                    <td className="py-3 px-4">
                      <select
                        value={sub.status}
                        onChange={(e) => {
                          const newStatus = e.target.value as StudentHomeworkStatus;
                          const updates: Partial<StudentSubmissionRecord> = { status: newStatus };
                          if (newStatus === 'Submitted' && !sub.submittedDate) {
                            updates.submittedDate = new Date().toISOString().split('T')[0];
                          }
                          if (newStatus === 'Checked' && !sub.checkedDate) {
                            updates.checkedDate = new Date().toISOString().split('T')[0];
                          }
                          onUpdateSubmission(sub.studentId, updates);
                        }}
                        className={`px-2 py-1 rounded-md text-xs font-semibold border ${colors.bg} ${colors.text} ${colors.border}`}
                      >
                        <option value="Not Started">Not Started</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Submitted">Submitted</option>
                        <option value="Checked">Checked</option>
                        <option value="Not Submitted">Not Submitted</option>
                        <option value="Excused">Excused</option>
                      </select>
                    </td>

                    {/* Attached Solution */}
                    <td className="py-3 px-4">
                      {sub.attachmentUrl ? (
                        <a
                          href={sub.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors font-semibold text-xs"
                          title="Open student solution file / PDF"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span className="truncate max-w-[100px]">{sub.fileName || 'View File'}</span>
                          <ExternalLink className="w-3 h-3 text-indigo-400" />
                        </a>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">No file attached</span>
                      )}
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {sub.submittedDate || '—'}
                    </td>

                    {/* Marks Input */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={assignment.expectedMarks}
                          placeholder="—"
                          value={sub.marksObtained !== undefined ? sub.marksObtained : ''}
                          onChange={(e) => {
                            const val =
                              e.target.value === ''
                                ? undefined
                                : Math.max(
                                    0,
                                    Math.min(assignment.expectedMarks, parseFloat(e.target.value) || 0)
                                  );
                            onUpdateSubmission(sub.studentId, {
                              marksObtained: val,
                              status: val !== undefined ? 'Checked' : sub.status,
                              checkedDate:
                                val !== undefined
                                  ? new Date().toISOString().split('T')[0]
                                  : sub.checkedDate,
                            });
                          }}
                          className="w-14 px-2 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <span className="text-slate-400 font-mono text-[11px]">
                          / {assignment.expectedMarks}
                        </span>
                      </div>
                    </td>

                    {/* Teacher Feedback with Quick Preset Buttons */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <input
                          type="text"
                          placeholder="Enter feedback for student..."
                          value={sub.feedback || ''}
                          onChange={(e) =>
                            onUpdateSubmission(sub.studentId, { feedback: e.target.value })
                          }
                          className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />

                        {/* Quick feedback snippet pills */}
                        <div className="flex flex-wrap gap-1">
                          {FEEDBACK_PRESETS.slice(0, 3).map((snippet, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                onUpdateSubmission(sub.studentId, {
                                  feedback: sub.feedback
                                    ? `${sub.feedback} ${snippet}`
                                    : snippet,
                                })
                              }
                              className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-500 hover:text-indigo-600 transition-colors"
                            >
                              + {snippet.split(' ')[0]}...
                            </button>
                          ))}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
