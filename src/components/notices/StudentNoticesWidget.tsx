/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Bell, AlertCircle, Calendar, CheckCircle2, ChevronRight, Eye } from 'lucide-react';
import { useNotices } from '../../notices/useNotices';
import { useStudentContext } from '../../student-portal/StudentContext';

export const StudentNoticesWidget: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { notices, loading, markNoticeAsRead } = useNotices(
    activeStudent?.id,
    activeStudent?.batchId
  );

  const studentId = activeStudent?.id;

  // Count unread notices
  const unreadCount = notices.filter(
    (n) => studentId && !n.readBy?.includes(studentId)
  ).length;

  // Auto-mark top unread notice as read when viewed
  useEffect(() => {
    if (studentId && notices.length > 0) {
      notices.forEach((n) => {
        if (!n.readBy?.includes(studentId)) {
          markNoticeAsRead(n.id, studentId);
        }
      });
    }
  }, [studentId, notices, markNoticeAsRead]);

  // Sort notices: urgent first, then by date
  const sortedNotices = [...notices].sort((a, b) => {
    if (a.isUrgent && !b.isUrgent) return -1;
    if (!a.isUrgent && b.isUrgent) return 1;
    return 0;
  });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-500" />
          <span>Announcements & Circulars</span>
        </h3>
        {unreadCount > 0 ? (
          <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-full animate-pulse border border-amber-200 dark:border-amber-800">
            {unreadCount} New
          </span>
        ) : notices.length > 0 ? (
          <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span>All Read</span>
          </span>
        ) : null}
      </div>

      <div className="p-4">
        {loading ? (
          <div className="text-center py-6 text-xs text-slate-400">Loading notices...</div>
        ) : notices.length === 0 ? (
          <div className="text-center py-6 text-slate-400">
            <div className="w-10 h-10 mx-auto bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-2">
              <Bell className="w-5 h-5 opacity-40 text-slate-400" />
            </div>
            <p className="text-xs font-medium">No announcements published</p>
            <p className="text-[11px] text-slate-400 mt-0.5">You are up to date with all circulars.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {sortedNotices.map((notice) => {
              const isRead = studentId ? notice.readBy?.includes(studentId) : true;

              return (
                <div
                  key={notice.id}
                  onClick={() => {
                    if (studentId && !isRead) {
                      markNoticeAsRead(notice.id, studentId);
                    }
                  }}
                  className={`p-3.5 rounded-xl border transition-all ${
                    notice.isUrgent
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 shadow-2xs'
                      : !isRead
                      ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/60'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4
                        className={`text-xs font-bold ${
                          notice.isUrgent
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {notice.title}
                      </h4>
                      {notice.isUrgent && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-200/80 dark:bg-rose-900 text-rose-800 dark:text-rose-200 font-mono">
                          URGENT
                        </span>
                      )}
                      {!isRead && !notice.isUrgent && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-mono">
                          NEW
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 mb-2 whitespace-pre-wrap leading-relaxed">
                    {notice.content}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-200/60 dark:border-slate-800">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {notice.createdAt?.toDate
                        ? notice.createdAt.toDate().toLocaleDateString()
                        : 'Today'}
                    </span>
                    <span>By {notice.createdBy || 'Teacher'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
