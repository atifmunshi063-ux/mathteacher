/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  BookOpen,
  ChevronDown,
  ChevronUp,
  X,
  Sparkles,
  ArrowRight,
  Pin,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useHomework } from '../homework/useHomework';
import { useNotices } from '../notices/useNotices';
import { useTeaching } from '../teaching/useTeaching';
import { Badge } from '../components/common/Badge';

interface StickyImportantPanelProps {
  onNavigateTab: (tab: string) => void;
}

export const StickyImportantPanel: React.FC<StickyImportantPanelProps> = ({
  onNavigateTab,
}) => {
  const { activeStudent } = useStudentContext();
  const { allAssignments } = useHomework();
  const { notices } = useNotices(activeStudent?.id, activeStudent?.batchId);
  const { schedules } = useTeaching();

  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  if (isDismissed || !activeStudent) return null;

  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Urgent notice
  const urgentNotice = notices.find((n) => n.isUrgent);

  // 2. Today's next class
  const todayClasses = schedules.filter(
    (s) =>
      s.date === todayStr &&
      (s.batchId === activeStudent.batchId || s.className.includes(activeStudent.className)) &&
      s.status !== 'cancelled'
  );
  const nextClass = todayClasses[0] || null;

  // 3. Homework due soon
  const studentHomework = allAssignments.filter((a) => {
    const matchesClass = a.className?.includes(activeStudent.className);
    const matchesBatch = !a.batchId || a.batchId === activeStudent.batchId;
    const sub = a.studentSubmissions?.[activeStudent.id];
    return matchesClass && matchesBatch && (!sub || sub.status !== 'Checked') && a.status !== 'Archived';
  });
  const dueSoonHomework = studentHomework[0] || null;

  const totalAlerts = (urgentNotice ? 1 : 0) + (nextClass ? 1 : 0) + (dueSoonHomework ? 1 : 0);

  if (totalAlerts === 0) return null;

  return (
    <div className="sticky top-16 z-20 transition-all duration-300">
      <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-amber-300/80 dark:border-amber-700/60 shadow-lg p-3 sm:p-4">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500 text-white flex items-center justify-center animate-pulse">
              <Pin className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <span>Important Action Center</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                {totalAlerts} items
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title={isExpanded ? 'Collapse Alert Bar' : 'Expand Alert Bar'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setIsDismissed(true)}
              className="p-1 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
              title="Dismiss For Now"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Content Grid */}
        {isExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            {/* Urgent Announcement Item */}
            {urgentNotice ? (
              <div
                onClick={() => onNavigateTab('notices')}
                className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 hover:border-rose-400 transition-colors cursor-pointer flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-rose-900 dark:text-rose-100 truncate">
                    {urgentNotice.title}
                  </div>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 line-clamp-1 mt-0.5">
                    {urgentNotice.content}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 text-[11px] flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>No pending critical faculty notices.</span>
              </div>
            )}

            {/* Next Class Routine Item */}
            {nextClass ? (
              <div
                onClick={() => onNavigateTab('timetable')}
                className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 hover:border-indigo-400 transition-colors cursor-pointer flex items-start gap-2.5"
              >
                <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-indigo-900 dark:text-indigo-100 truncate">
                    Class: {nextClass.startTime} – {nextClass.endTime}
                  </div>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 line-clamp-1 mt-0.5">
                    {nextClass.batchName} • {nextClass.room || 'Main Hall'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 text-[11px] flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span>No more live lectures today.</span>
              </div>
            )}

            {/* Due Soon Homework Item */}
            {dueSoonHomework ? (
              <div
                onClick={() => onNavigateTab('homework')}
                className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 hover:border-amber-400 transition-colors cursor-pointer flex items-start gap-2.5"
              >
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-amber-900 dark:text-amber-100 truncate">
                    HW: {dueSoonHomework.title}
                  </div>
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 line-clamp-1 mt-0.5">
                    Due: {dueSoonHomework.dueDate} ({dueSoonHomework.expectedMarks} pts)
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-400 text-[11px] flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>All homework sets submitted!</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
