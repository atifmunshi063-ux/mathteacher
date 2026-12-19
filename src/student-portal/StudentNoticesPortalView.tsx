/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Bell,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Share2,
  Calendar,
  Sparkles,
  Users,
  CheckCheck,
} from 'lucide-react';
import { useNotices, Notice } from '../notices/useNotices';
import { useStudentContext } from './StudentContext';
import { useTeaching } from '../teaching/useTeaching';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

export const StudentNoticesPortalView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { notices, loading, markNoticeAsRead } = useNotices(
    activeStudent?.id,
    activeStudent?.batchId
  );
  const { batches } = useTeaching();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'urgent'>('all');
  const [copiedNoticeId, setCopiedNoticeId] = useState<string | null>(null);

  const studentId = activeStudent?.id;

  // Unread count
  const unreadCount = useMemo(() => {
    if (!studentId) return 0;
    return notices.filter((n) => !n.readBy?.includes(studentId)).length;
  }, [notices, studentId]);

  const urgentCount = useMemo(() => {
    return notices.filter((n) => n.isUrgent).length;
  }, [notices]);

  // Mark all unread notices as read
  const handleMarkAllRead = async () => {
    if (!studentId) return;
    for (const notice of notices) {
      if (!notice.readBy?.includes(studentId)) {
        await markNoticeAsRead(notice.id, studentId);
      }
    }
  };

  // Filtered notices
  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices.filter((n) => {
      const isRead = studentId ? n.readBy?.includes(studentId) : true;
      if (activeFilter === 'unread' && isRead) return false;
      if (activeFilter === 'urgent' && !n.isUrgent) return false;

      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        (n.content && n.content.toLowerCase().includes(q)) ||
        (n.message && n.message.toLowerCase().includes(q))
      );
    });
  }, [notices, searchQuery, activeFilter, studentId]);

  // Copy notice text to clipboard
  const handleCopyNotice = (notice: Notice) => {
    const text = `📢 *${notice.title}*\n\n${notice.content || notice.message}\n\n— MEC Mathematics Department`;
    navigator.clipboard.writeText(text);
    setCopiedNoticeId(notice.id);
    setTimeout(() => setCopiedNoticeId(null), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute right-0 top-0 -mt-6 -mr-6 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3 border border-white/25">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Official Academic Notice Board</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Announcements & Circulars
            </h1>
            <p className="mt-1 text-amber-100 text-xs sm:text-sm max-w-xl">
              Stay up to date with batch schedules, exam dates, syllabus updates, and urgent broadcasts from sir.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleMarkAllRead}
                className="bg-white/90 hover:bg-white text-slate-800 border-0 shadow-md font-semibold text-xs"
                icon={<CheckCheck className="w-4 h-4 text-emerald-600" />}
              >
                Mark all as read
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Metrics & Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total Circulars</div>
            <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{notices.length}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Unread Announcements</div>
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400">{unreadCount}</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Urgent Broadcasts</div>
            <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{urgentCount}</div>
          </div>
        </div>
      </div>

      {/* Search and Tab Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search circulars..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'all'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All ({notices.length})
          </button>
          <button
            onClick={() => setActiveFilter('unread')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'unread'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setActiveFilter('urgent')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === 'urgent'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Urgent ({urgentCount})
          </button>
        </div>
      </div>

      {/* Notices Feed */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-slate-400">
            <Bell className="w-6 h-6 opacity-40" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            No notices match your criteria
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery ? 'Try clearing your search query.' : 'You have no new notices in this view.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotices.map((notice) => {
            const isRead = studentId ? notice.readBy?.includes(studentId) : true;
            const targetBatchNames = (notice.targetBatches || notice.audienceIds || [])
              .map((bId) => batches.find((b) => b.id === bId)?.name)
              .filter(Boolean);

            return (
              <div
                key={notice.id}
                className={`group relative rounded-2xl p-5 sm:p-6 transition-all duration-200 border ${
                  notice.isUrgent
                    ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-300 dark:border-rose-900/60 shadow-xs'
                    : !isRead
                    ? 'bg-amber-50/30 dark:bg-amber-950/20 border-amber-300 dark:border-amber-900/60 shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-slate-300'
                }`}
              >
                {/* Top Row: Urgent Tag, Category, Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {notice.isUrgent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white shadow-2xs animate-pulse">
                        <AlertCircle className="w-3 h-3" />
                        <span>URGENT</span>
                      </span>
                    )}

                    <Badge
                      size="sm"
                      variant={notice.audienceType === 'global' ? 'indigo' : 'emerald'}
                    >
                      {notice.audienceType === 'global'
                        ? 'All Batches (Global)'
                        : targetBatchNames.length > 0
                        ? targetBatchNames.join(', ')
                        : 'Batch Specific'}
                    </Badge>

                    {notice.category && (
                      <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {notice.category}
                      </span>
                    )}

                    {!isRead && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-950/40 px-2 py-0.5 rounded-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                        New
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500 font-mono">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {notice.createdAt
                        ? new Date(notice.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'Recent'}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mb-2 leading-snug">
                  {notice.title}
                </h2>

                {/* Content */}
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed mb-4">
                  {notice.content || notice.message}
                </p>

                {/* Footer Controls: Author, Read Status, Copy Button */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">
                      Issued by {notice.createdBy || 'Mathematics Faculty'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyNotice(notice)}
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      icon={<Share2 className="w-3.5 h-3.5" />}
                    >
                      {copiedNoticeId === notice.id ? 'Copied!' : 'Copy Notice'}
                    </Button>

                    {studentId && !isRead ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => markNoticeAsRead(notice.id, studentId)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Acknowledge Read
                      </Button>
                    ) : (
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Read</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
