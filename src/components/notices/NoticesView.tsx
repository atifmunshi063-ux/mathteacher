/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Bell,
  Megaphone,
  Trash2,
  Users,
  AlertCircle,
  Plus,
  Search,
  MessageSquare,
  Share2,
  Eye,
  CheckCircle2,
  Radio,
  Send,
  Calendar,
  Layers,
  Sparkles,
  Phone,
} from 'lucide-react';
import { useNotices, Notice } from '../../notices/useNotices';
import { useAuth } from '../../context/AuthContext';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { getBatchName } from '../../teaching/teachingService';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { sendNoticeBroadcastWhatsApp } from '../../services/whatsappService';
import { ReadReceiptsModal } from './ReadReceiptsModal';

export const NoticesView: React.FC = () => {
  const { user } = useAuth();
  const { notices, loading, addNotice, deleteNotice } = useNotices();
  const { batches } = useTeaching();
  const { students } = useStudents();

  const [showCreate, setShowCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAudience, setFilterAudience] = useState<'all' | 'urgent' | 'global' | 'batch' | 'student'>('all');
  const [selectedNoticeForReceipts, setSelectedNoticeForReceipts] = useState<Notice | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    audienceType: 'global' as 'global' | 'batch' | 'student',
    audienceIds: [] as string[],
    isUrgent: false,
    openWhatsAppOnSend: false,
  });

  const [studentSearch, setStudentSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Active students
  const activeStudents = useMemo(() => {
    return students.filter((s) => s.status === 'active');
  }, [students]);

  // Statistics
  const stats = useMemo(() => {
    const total = notices.length;
    const urgent = notices.filter((n) => n.isUrgent).length;
    const globalCount = notices.filter((n) => n.audienceType === 'global').length;
    const batchCount = notices.filter((n) => n.audienceType === 'batch').length;
    return { total, urgent, globalCount, batchCount };
  }, [notices]);

  // Filtered notices
  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices.filter((n) => {
      if (filterAudience === 'urgent' && !n.isUrgent) return false;
      if (filterAudience === 'global' && n.audienceType !== 'global') return false;
      if (filterAudience === 'batch' && n.audienceType !== 'batch') return false;
      if (filterAudience === 'student' && n.audienceType !== 'student') return false;

      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        (n.content && n.content.toLowerCase().includes(q))
      );
    });
  }, [notices, searchQuery, filterAudience]);

  // Handle Create Notice Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) return;

    setSubmitting(true);
    try {
      const res = await addNotice({
        title: formData.title.trim(),
        content: formData.content.trim(),
        audienceType: formData.audienceType,
        audienceIds: formData.audienceType === 'global' ? [] : formData.audienceIds,
        isUrgent: formData.isUrgent,
        createdBy: user?.name || 'Mathematics Faculty',
      });

      // If teacher checked "Open WhatsApp Broadcast"
      if (formData.openWhatsAppOnSend) {
        let audText = 'All Students (Global)';
        if (formData.audienceType === 'batch') {
          audText = formData.audienceIds.map((id) => getBatchName(id)).filter(Boolean).join(', ');
        } else if (formData.audienceType === 'student') {
          audText = `${formData.audienceIds.length} Students`;
        }

        sendNoticeBroadcastWhatsApp({
          title: formData.title.trim(),
          content: formData.content.trim(),
          isUrgent: formData.isUrgent,
          audienceText: audText,
        });
      }

      setShowCreate(false);
      setFormData({
        title: '',
        content: '',
        audienceType: 'global',
        audienceIds: [],
        isUrgent: false,
        openWhatsAppOnSend: false,
      });
    } catch (err) {
      console.error('Error creating notice:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAudienceTypeChange = (type: 'global' | 'batch' | 'student') => {
    setFormData((prev) => ({ ...prev, audienceType: type, audienceIds: [] }));
  };

  const handleToggleBatch = (batchId: string) => {
    setFormData((prev) => ({
      ...prev,
      audienceIds: prev.audienceIds.includes(batchId)
        ? prev.audienceIds.filter((id) => id !== batchId)
        : [...prev.audienceIds, batchId],
    }));
  };

  const handleToggleStudent = (studentId: string) => {
    setFormData((prev) => ({
      ...prev,
      audienceIds: prev.audienceIds.includes(studentId)
        ? prev.audienceIds.filter((id) => id !== studentId)
        : [...prev.audienceIds, studentId],
    }));
  };

  const handleShareOnWhatsApp = (notice: Notice) => {
    let audText = 'All Students';
    if (notice.audienceType === 'batch') {
      audText = notice.audienceIds.map((id) => getBatchName(id)).filter(Boolean).join(', ');
    } else if (notice.audienceType === 'student') {
      audText = `${notice.audienceIds.length} Selected Students`;
    }

    sendNoticeBroadcastWhatsApp({
      title: notice.title,
      content: notice.content,
      date: notice.createdAt?.toDate ? notice.createdAt.toDate().toLocaleDateString() : 'Today',
      isUrgent: notice.isUrgent,
      audienceText: audText,
    });
  };

  const getRecipientSummary = (notice: Notice) => {
    if (notice.audienceType === 'global') {
      return `All Students (${activeStudents.length})`;
    }
    if (notice.audienceType === 'batch') {
      const names = notice.audienceIds.map((id) => getBatchName(id)).filter(Boolean);
      return names.length > 0 ? names.join(', ') : 'Batches';
    }
    return `${notice.audienceIds.length} Selected Student(s)`;
  };

  const getTargetStudentCount = (notice: Notice) => {
    if (notice.audienceType === 'global') return activeStudents.length;
    if (notice.audienceType === 'batch') {
      return activeStudents.filter((s) => s.batchId && notice.audienceIds?.includes(s.batchId)).length;
    }
    return notice.audienceIds?.length || 0;
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
              Broadcast System
            </span>
            <span className="text-xs text-slate-400">Notices, Alerts & Announcements</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Notice Board & Announcements</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Broadcast class reschedules, exam circulars, and instant WhatsApp alerts with read receipts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            id="btn-create-notice-top"
            variant="primary"
            size="sm"
            onClick={() => setShowCreate(!showCreate)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {showCreate ? 'Close Form' : 'New Notice'}
          </Button>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Total Notices</span>
            <Bell className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.total}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            All-time published broadcasts
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Urgent Broadcasts</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {stats.urgent}
          </div>
          <div className="text-[11px] text-rose-600/80 dark:text-rose-400/80 font-medium mt-1">
            High-priority alerts
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Global Notices</span>
            <Radio className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.globalCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Reaches entire student body
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Batch Circulars</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.batchCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Targeted cohort announcements
          </div>
        </div>
      </div>

      {/* Create New Notice Expandable Card */}
      {showCreate && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Publish New Notice
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compose your announcement, select target audience, and broadcast live.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowCreate(false)}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Notice Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden"
                  placeholder="e.g. Class 10 Mock Exam Schedule Postponed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Audience *
                </label>
                <select
                  value={formData.audienceType}
                  onChange={(e) => handleAudienceTypeChange(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden"
                >
                  <option value="global">Global Broadcast (All Students)</option>
                  <option value="batch">Specific Batch(es)</option>
                  <option value="student">Specific Student(s)</option>
                </select>
              </div>
            </div>

            {/* Batch Selector */}
            {formData.audienceType === 'batch' && (
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Select Batches to Broadcast *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {batches.map((batch) => {
                    const isSelected = formData.audienceIds.includes(batch.id);
                    const count = activeStudents.filter((s) => s.batchId === batch.id).length;
                    return (
                      <label
                        key={batch.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleBatch(batch.id)}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="font-semibold truncate">{batch.name}</span>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                          {count} std
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Student Specific Selector */}
            {formData.audienceType === 'student' && (
              <div className="p-4 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Select Specific Students ({formData.audienceIds.length} selected) *
                  </label>
                  <div className="relative w-56">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search name/roll..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="w-full pl-8 pr-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 p-1">
                  {activeStudents
                    .filter((s) => {
                      if (!studentSearch.trim()) return true;
                      const q = studentSearch.toLowerCase();
                      return (
                        s.name.toLowerCase().includes(q) ||
                        (s.rollNumber && s.rollNumber.toLowerCase().includes(q))
                      );
                    })
                    .slice(0, 60)
                    .map((student) => {
                      const isSelected = formData.audienceIds.includes(student.id);
                      return (
                        <label
                          key={student.id}
                          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleStudent(student.id)}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <div className="truncate">
                            <span className="font-semibold truncate">{student.name}</span>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              Roll #{student.rollNumber} • {student.className}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Message Body */}
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Announcement Message *
              </label>
              <textarea
                required
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden resize-none font-sans leading-relaxed"
                placeholder="Write the full announcement text, timings, or instructions here..."
              />
            </div>

            {/* Toggles: Urgent & WhatsApp */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.isUrgent}
                  onChange={(e) => setFormData({ ...formData, isUrgent: e.target.checked })}
                  className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
                />
                <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  <span>Flag as Urgent Notice (High Priority Banner)</span>
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.openWhatsAppOnSend}
                  onChange={(e) => setFormData({ ...formData, openWhatsAppOnSend: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  <span>Also open WhatsApp to broadcast immediately</span>
                </span>
              </label>
            </div>

            {/* Submit Toolbar */}
            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="ghost" size="sm" type="button" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={
                  submitting ||
                  (formData.audienceType !== 'global' && formData.audienceIds.length === 0)
                }
                icon={<Send className="w-3.5 h-3.5" />}
              >
                {submitting ? 'Publishing...' : 'Publish Announcement'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search announcements by title or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden"
            />
          </div>

          {/* Quick Filter Buttons */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 overflow-x-auto text-xs shrink-0 scrollbar-none">
            <button
              onClick={() => setFilterAudience('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                filterAudience === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({notices.length})
            </button>
            <button
              onClick={() => setFilterAudience('urgent')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                filterAudience === 'urgent'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              🚨 Urgent ({stats.urgent})
            </button>
            <button
              onClick={() => setFilterAudience('global')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                filterAudience === 'global'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              🌐 Global ({stats.globalCount})
            </button>
            <button
              onClick={() => setFilterAudience('batch')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                filterAudience === 'batch'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              👥 Batch-wise ({stats.batchCount})
            </button>
          </div>
        </div>
      </div>

      {/* Main Notice Feed Cards */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            Loading notice broadcasts...
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
            <Bell className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
              No notices found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              {searchQuery
                ? `No announcements match "${searchQuery}".`
                : 'Publish an announcement or timetable circular to notify all students.'}
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowCreate(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Create First Notice
            </Button>
          </div>
        ) : (
          filteredNotices.map((notice) => {
            const targetCount = getTargetStudentCount(notice);
            const readList = notice.readBy || [];
            const readCount = readList.length;
            const percentage =
              targetCount > 0 ? Math.min(100, Math.round((readCount / targetCount) * 100)) : 0;

            const audienceLabel = getRecipientSummary(notice);
            const dateStr = notice.createdAt?.toDate
              ? notice.createdAt.toDate().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recently published';

            return (
              <div
                key={notice.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 shadow-2xs p-5 space-y-4 ${
                  notice.isUrgent
                    ? 'border-rose-300/80 dark:border-rose-900/60 bg-gradient-to-r from-rose-50/30 to-transparent dark:from-rose-950/20'
                    : 'border-slate-200/90 dark:border-slate-800'
                }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`text-base font-bold ${
                          notice.isUrgent
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {notice.title}
                      </h3>

                      {notice.isUrgent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 animate-pulse flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          <span>URGENT</span>
                        </span>
                      )}

                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {notice.audienceType.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>Audience: <strong>{audienceLabel}</strong></span>
                      <span>•</span>
                      <span>Published: {dateStr}</span>
                      <span>•</span>
                      <span>By: {notice.createdBy || 'Teacher'}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (window.confirm(`Delete notice "${notice.title}"?`)) {
                        deleteNotice(notice.id);
                      }
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                    title="Delete Announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Content body */}
                <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-slate-50/60 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 font-sans">
                  {notice.content}
                </div>

                {/* Footer Toolbar: Read Receipts & WhatsApp Share */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  {/* Read Receipts Tracker */}
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                      Read by <strong>{readCount}</strong> of <strong>{targetCount}</strong> ({percentage}%)
                    </span>
                    <button
                      onClick={() => setSelectedNoticeForReceipts(notice)}
                      className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer bg-transparent border-0"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View Receipts</span>
                    </button>
                  </div>

                  {/* WhatsApp Broadcast Shortcut */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleShareOnWhatsApp(notice)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer shadow-2xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Share on WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Read Receipts Modal */}
      {selectedNoticeForReceipts && (
        <ReadReceiptsModal
          isOpen={Boolean(selectedNoticeForReceipts)}
          onClose={() => setSelectedNoticeForReceipts(null)}
          notice={selectedNoticeForReceipts}
        />
      )}
    </div>
  );
};
