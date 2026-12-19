/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  FileText,
  Search,
  Filter,
  Plus,
  Clock,
  Calendar as CalendarIcon,
  BookOpen,
  Award,
  ShieldAlert,
  Share2,
} from 'lucide-react';
import { useExams } from '../../exams/useExams';
import { QuestionPaperItem } from '../../exams/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { CreateEditExamModal } from './CreateEditExamModal';
import { ExamDetailView } from './ExamDetailView';
import { LiveExamMonitorModal } from './LiveExamMonitorModal';
import { publishExamQuestionPaper } from '../../exams/examService';

export const ExamsLandingView: React.FC = () => {
  const { papers, stats, createExam, updateExam, deleteExam, publishExam } = useExams();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<QuestionPaperItem | null>(null);
  const [viewingExam, setViewingExam] = useState<QuestionPaperItem | null>(null);
  const [monitoringExam, setMonitoringExam] = useState<QuestionPaperItem | null>(null);

  const filteredPapers = useMemo(() => {
    let result = [...papers];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.paperCode.toLowerCase().includes(q)
      );
    }
    if (classFilter !== 'all') {
      result = result.filter((p) => p.academicClass === classFilter);
    }
    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }
    return result;
  }, [papers, search, classFilter, statusFilter]);

  const handleCreate = (
    data: Omit<QuestionPaperItem, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    createExam(data);
  };

  const handleUpdate = (
    id: string,
    data: Partial<Omit<QuestionPaperItem, 'id' | 'createdAt'>>
  ) => {
    updateExam(id, data);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge variant="emerald">PUBLISHED</Badge>;
      case 'draft':
        return <Badge variant="amber">DRAFT</Badge>;
      case 'completed':
        return <Badge variant="indigo">COMPLETED</Badge>;
      case 'cancelled':
        return <Badge variant="rose">CANCELLED</Badge>;
      default:
        return <Badge variant="slate">{status.toUpperCase()}</Badge>;
    }
  };

  if (viewingExam) {
    return (
      <ExamDetailView
        exam={viewingExam}
        onBack={() => setViewingExam(null)}
        onEdit={() => {
          setEditingExam(viewingExam);
          setIsCreateModalOpen(true);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Module I • Step 1
            </span>
            <span className="text-xs text-slate-400">Exams & Assessment</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Exam Paper Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create question papers, define syllabus coverage, and schedule exams.
          </p>
        </div>
        <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Exam Paper
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Total Exams</span>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {stats.total}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Active / Published</span>
          <span className="text-2xl font-black font-mono text-emerald-600">
            {stats.published}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Upcoming</span>
          <span className="text-2xl font-black font-mono text-indigo-600">
            {stats.upcoming}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Drafts</span>
          <span className="text-2xl font-black font-mono text-amber-600">
            {stats.drafts}
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search exams by title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Classes</option>
            <option value="Class 8">Class 8</option>
            <option value="Class 9">Class 9</option>
            <option value="Class 10">Class 10</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12">Class 12</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Exam Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPapers.length > 0 ? (
          filteredPapers.map((paper) => (
            <div
              key={paper.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xs hover:shadow-md transition-shadow group cursor-pointer flex flex-col h-full"
              onClick={() => setViewingExam(paper)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 block leading-none mb-1">
                      {paper.paperCode}
                    </span>
                    <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {paper.examType}
                    </span>
                  </div>
                </div>
                {getStatusBadge(paper.status)}
              </div>

              <h3 className="font-bold text-slate-900 dark:text-slate-100 line-clamp-2 mb-3">
                {paper.title}
              </h3>

              <div className="mt-auto space-y-2">
                <div className="flex items-center text-xs text-slate-500 gap-4">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400" /> {paper.academicClass}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-slate-400" /> {paper.maximumMarks} Marks
                  </span>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center text-xs text-slate-500">
                    <CalendarIcon className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                    {paper.scheduledDate
                      ? new Date(paper.scheduledDate).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Unscheduled'}
                  </div>
                  <div className="flex items-center text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    {paper.duration}m
                  </div>
                </div>

                {/* Safe Exam Live Monitor & Publishing Bar */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setMonitoringExam(paper)}
                    className="flex-1 py-1.5 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 border border-rose-200 dark:border-rose-900/60 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    <span>Live Monitor</span>
                    {Object.values(paper.liveSessions || {}).filter((s) => s.status === 'locked').length > 0 && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !paper.isQuestionPublished;
                      publishExamQuestionPaper(paper.id, next);
                    }}
                    className={`py-1.5 px-2.5 rounded-xl font-bold text-xs flex items-center gap-1 border transition-colors cursor-pointer ${
                      paper.isQuestionPublished
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                    title={paper.isQuestionPublished ? 'Published (Click to Unpublish)' : 'Publish to Students'}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{paper.isQuestionPublished ? 'Published' : 'Publish'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No exams found matching your criteria.</p>
          </div>
        )}
      </div>

      <CreateEditExamModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingExam(null);
        }}
        onSave={handleCreate}
        onUpdate={handleUpdate}
        editingExam={editingExam}
      />

      {monitoringExam && (
        <LiveExamMonitorModal
          exam={monitoringExam}
          isOpen={Boolean(monitoringExam)}
          onClose={() => setMonitoringExam(null)}
          onUpdateExam={(updated) => setMonitoringExam(updated)}
        />
      )}
    </div>
  );
};
