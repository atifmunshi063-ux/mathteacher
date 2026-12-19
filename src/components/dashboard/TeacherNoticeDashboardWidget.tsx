/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Bell,
  Megaphone,
  Plus,
  ChevronRight,
  AlertCircle,
  Users,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { useNotices } from '../../notices/useNotices';
import { SendNoticeModal } from '../../notices/SendNoticeModal';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface TeacherNoticeDashboardWidgetProps {
  onNavigateToNotices: () => void;
}

export const TeacherNoticeDashboardWidget: React.FC<TeacherNoticeDashboardWidgetProps> = ({
  onNavigateToNotices,
}) => {
  const { notices, loading } = useNotices();
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);

  // Take the 3 most recent notices
  const recentNotices = notices.slice(0, 3);
  const urgentCount = notices.filter((n) => n.isUrgent).length;

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Notice Board & Broadcasts</span>
                {urgentCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                    {urgentCount} Urgent
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                {notices.length} active announcements published
              </p>
            </div>
          </div>

          <Button
            id="btn-quick-broadcast"
            variant="primary"
            size="sm"
            onClick={() => setIsSendModalOpen(true)}
            className="text-xs bg-amber-500 hover:bg-amber-600 text-white shadow-2xs font-semibold py-1 px-2.5 h-auto"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Broadcast
          </Button>
        </div>

        {/* Content list */}
        <div className="p-3 space-y-2.5">
          {loading ? (
            <div className="py-6 text-center text-xs text-slate-400">Loading notices...</div>
          ) : recentNotices.length === 0 ? (
            <div className="py-8 text-center">
              <Bell className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                No active announcements
              </p>
              <button
                onClick={() => setIsSendModalOpen(true)}
                className="mt-2 text-xs text-amber-600 dark:text-amber-400 hover:underline font-semibold cursor-pointer"
              >
                Send your first circular
              </button>
            </div>
          ) : (
            recentNotices.map((notice) => (
              <div
                key={notice.id}
                onClick={onNavigateToNotices}
                className={`p-3 rounded-xl border transition-all cursor-pointer group ${
                  notice.isUrgent
                    ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60 hover:border-rose-300'
                    : 'bg-slate-50/60 dark:bg-slate-850/40 border-slate-200/70 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {notice.isUrgent && (
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                        <AlertCircle className="w-3 h-3" />
                        <span>URGENT</span>
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1">
                      {notice.title}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {notice.createdAt
                      ? new Date(notice.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Recently'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {notice.content || notice.message}
                </p>

                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    <span>
                      {notice.audienceType === 'global'
                        ? 'All Batches'
                        : `${(notice.audienceIds || []).length} Recipient(s)`}
                    </span>
                  </span>

                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{(notice.readBy || []).length} read</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Link */}
        <div className="p-2.5 bg-slate-50/50 dark:bg-slate-850/30 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
          <span className="text-[11px] text-slate-400 pl-1.5">
            Full management & WhatsApp broadcast
          </span>
          <button
            onClick={onNavigateToNotices}
            className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 cursor-pointer"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isSendModalOpen && (
        <SendNoticeModal
          isOpen={isSendModalOpen}
          onClose={() => setIsSendModalOpen(false)}
        />
      )}
    </>
  );
};
