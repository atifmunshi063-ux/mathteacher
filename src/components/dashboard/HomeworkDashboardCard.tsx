/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Clock, AlertTriangle, CheckCircle2, ChevronRight, Plus } from 'lucide-react';
import { useHomework } from '../../homework/useHomework';

interface HomeworkDashboardCardProps {
  onNavigateToHomework: () => void;
}

export const HomeworkDashboardCard: React.FC<HomeworkDashboardCardProps> = ({
  onNavigateToHomework,
}) => {
  const { allAssignments, stats } = useHomework();

  // Get next 3 active or due soon assignments
  const activeAssignments = allAssignments
    .filter((a) => a.status === 'Active' || a.status === 'Due Soon' || a.status === 'Overdue')
    .slice(0, 3);

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Active Homework & Deadlines
            </h3>
            <p className="text-xs text-slate-500">
              {stats.dueSoon > 0
                ? `${stats.dueSoon} assignments due soon`
                : `${stats.active} active assignments`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateToHomework}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
        >
          <span>View All</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick stats mini-row */}
      <div className="grid grid-cols-3 gap-2 py-1 border-y border-slate-100 dark:border-slate-800 text-center">
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Active</span>
          <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
            {stats.active}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-400 block">Due Soon</span>
          <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
            {stats.dueSoon}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-semibold text-slate-400 block">
            To Review
          </span>
          <span className="text-sm font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {stats.totalSubmissionsToReview}
          </span>
        </div>
      </div>

      {/* List of upcoming homework assignments */}
      <div className="space-y-2">
        {activeAssignments.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-2">No active assignments pending.</p>
        ) : (
          activeAssignments.map((a) => (
            <div
              key={a.id}
              onClick={onNavigateToHomework}
              className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-between"
            >
              <div className="space-y-0.5 min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    {a.assignmentCode}
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {a.title}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <span>{a.className}</span>
                  <span>•</span>
                  <span>Due: {a.dueDate}</span>
                </div>
              </div>

              {a.status === 'Overdue' ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 shrink-0">
                  Overdue
                </span>
              ) : a.status === 'Due Soon' ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 shrink-0">
                  Due Soon
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
                  {a.expectedMarks} pts
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
