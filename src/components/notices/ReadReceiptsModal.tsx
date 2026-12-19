/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { X, CheckCircle2, Clock, Users, Search, MessageSquare, Phone } from 'lucide-react';
import { Notice } from '../../notices/noticeService';
import { useStudents } from '../../students/useStudents';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { sendNoticeBroadcastWhatsApp } from '../../services/whatsappService';

interface ReadReceiptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notice: Notice;
}

export const ReadReceiptsModal: React.FC<ReadReceiptsModalProps> = ({
  isOpen,
  onClose,
  notice,
}) => {
  const { students } = useStudents();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'read' | 'unread'>('all');

  // Determine target student list based on audienceType
  const targetStudents = useMemo(() => {
    if (notice.audienceType === 'global') {
      return students.filter((s) => s.status === 'active');
    }
    if (notice.audienceType === 'batch') {
      return students.filter(
        (s) => s.batchId && notice.audienceIds?.includes(s.batchId) && s.status === 'active'
      );
    }
    if (notice.audienceType === 'student') {
      return students.filter((s) => notice.audienceIds?.includes(s.id));
    }
    return students;
  }, [notice, students]);

  const readSet = useMemo(() => {
    return new Set(notice.readBy || []);
  }, [notice.readBy]);

  const readCount = useMemo(() => {
    return targetStudents.filter((s) => readSet.has(s.id)).length;
  }, [targetStudents, readSet]);

  const totalCount = targetStudents.length;
  const percentage = totalCount > 0 ? Math.round((readCount / totalCount) * 100) : 0;

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return targetStudents.filter((s) => {
      const isRead = readSet.has(s.id);
      if (filter === 'read' && !isRead) return false;
      if (filter === 'unread' && isRead) return false;

      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(q)) ||
        (s.className && s.className.toLowerCase().includes(q))
      );
    });
  }, [targetStudents, readSet, filter, search]);

  if (!isOpen) return null;

  const handlePingStudent = (s: any) => {
    sendNoticeBroadcastWhatsApp({
      title: notice.title,
      content: notice.content,
      date: notice.createdAt?.toDate ? notice.createdAt.toDate().toLocaleDateString() : 'Today',
      isUrgent: notice.isUrgent,
      audienceText: s.name,
      phone: s.phone || s.parentPhone,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40">
          <div className="min-w-0 pr-3">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                Notice Read Receipts
              </h3>
              {notice.isUrgent && (
                <Badge variant="rose" size="xs">
                  Urgent
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
              "{notice.title}"
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Read Ratio Summary Card */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/30">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Read by <strong>{readCount}</strong> of <strong>{totalCount}</strong> target students
            </span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {percentage}%
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search student by name or roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            />
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 text-xs shrink-0">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({targetStudents.length})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                filter === 'read'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Read ({readCount})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Unread ({totalCount - readCount})
            </button>
          </div>
        </div>

        {/* Students List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2">
          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No students found matching current filter.
            </div>
          ) : (
            filteredStudents.map((s) => {
              const isRead = readSet.has(s.id);
              return (
                <div
                  key={s.id}
                  className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                        isRead
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        Roll #{s.rollNumber || 'N/A'} • {s.className} • {s.batchName || 'General'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isRead ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Seen</span>
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 font-mono">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Unread</span>
                        </span>
                        {(s.phone || s.parentPhone) && (
                          <button
                            onClick={() => handlePingStudent(s)}
                            className="p-1.5 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                            title="Ping on WhatsApp"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-end">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
