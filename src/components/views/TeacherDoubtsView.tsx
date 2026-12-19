/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  HelpCircle,
  CheckCircle2,
  MessageSquare,
  Clock,
  Search,
  Sparkles,
  Bot,
  Key,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Paperclip,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';
import { useDoubts } from '../../doubts/useDoubts';
import { useStudents } from '../../students/useStudents';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { MathMarkdown } from '../common/MathView';

export const TeacherDoubtsView: React.FC = () => {
  const { allDoubts, answerDoubt } = useDoubts();
  const { students } = useStudents();
  const [filter, setFilter] = useState<'All' | 'pending' | 'resolved'>('pending');
  const [search, setSearch] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const filteredDoubts = allDoubts.filter((d) => {
    if (filter !== 'All' && d.status !== filter) return false;
    if (search) {
      const student = students.find((s) => s.id === d.studentId);
      const searchLower = search.toLowerCase();
      if (
        !d.topic.toLowerCase().includes(searchLower) &&
        !d.questionText.toLowerCase().includes(searchLower) &&
        !student?.name.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
    }
    return true;
  });

  const getStudentInfo = (studentId: string) => {
    return students.find((s) => s.id === studentId) || { name: 'Unknown Student', className: 'N/A' };
  };

  const handleReplySubmit = (doubtId: string) => {
    if (!replyText.trim()) return;
    answerDoubt(doubtId, replyText);
    setReplyingTo(null);
    setReplyText('');
  };



  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-indigo-600" />
            <span>Student Doubts & Questions</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Review and resolve conceptual doubts submitted by students from their portal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['pending', 'resolved', 'All'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === f
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {f}
                {f === 'pending' && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-600 text-[10px]">
                    {allDoubts.filter((d) => d.status === 'pending').length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-850/50">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student, topic, or question..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Doubts List */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredDoubts.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <HelpCircle className="w-12 h-12 text-slate-200 dark:text-slate-700 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">No doubts found</h3>
              <p className="text-sm mt-1">There are no {filter.toLowerCase()} doubts at the moment.</p>
            </div>
          ) : (
            filteredDoubts.map((doubt) => {
              const student = getStudentInfo(doubt.studentId);
              const isReplying = replyingTo === doubt.id;
              return (
                <div key={doubt.id} className="p-5 flex flex-col hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                          {student.name}
                        </span>
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 font-mono">
                          {student.className}
                        </span>
                        <span className="text-[10px] text-indigo-600 bg-indigo-50 dark:bg-indigo-900/40 px-2 py-0.5 rounded font-mono font-bold">
                          {doubt.topic}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(doubt.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="text-sm text-slate-700 dark:text-slate-300 font-medium pl-3 border-l-2 border-indigo-400">
                        <MathMarkdown content={doubt.questionText} />
                      </div>

                      {doubt.attachmentUrl && (
                        <div className="pt-2">
                          <a
                            href={doubt.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors shadow-2xs"
                          >
                            <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                            <span>📎 View Attached Problem Photo / Document</span>
                            <ExternalLink className="w-3 h-3 text-indigo-400 ml-1" />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <Badge variant={doubt.status === 'resolved' ? 'emerald' : 'rose'}>
                        {doubt.status === 'resolved' ? (
                          <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> resolved</span>
                        ) : (
                          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> pending</span>
                        )}
                      </Badge>

                      {doubt.status === 'pending' && !isReplying && (
                        <Button size="sm" variant="outline" onClick={() => { setReplyingTo(doubt.id); setReplyText(''); }}>
                          <MessageSquare className="w-3.5 h-3.5 mr-1.5" /> Reply
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Replying Box */}
                  {isReplying && (
                    <div className="mt-4 p-4 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/50 animate-in fade-in zoom-in-95 duration-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                          Your Solution / Explanation
                        </label>
                      </div>

                      <textarea
                        autoFocus
                        rows={5}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your pedagogical explanation here. Use $...$ for LaTeX equations."
                        className="w-full text-xs font-mono p-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                      />

                      {/* Live LaTeX preview if reply text contains math */}
                      {replyText.includes('$') && (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900 text-xs space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live Math Preview:</span>
                          <MathMarkdown content={replyText} />
                        </div>
                      )}

                      <div className="flex justify-end gap-2 pt-1">
                        <Button size="sm" variant="outline" onClick={() => setReplyingTo(null)}>
                          Cancel
                        </Button>
                        <Button size="sm" variant="primary" onClick={() => handleReplySubmit(doubt.id)}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark resolved & Send
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Resolved Reply */}
                  {doubt.status === 'resolved' && doubt.sirReply && (
                    <div className="mt-3 p-4 bg-emerald-50/70 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/50 space-y-1">
                      <div className="flex justify-between items-center mb-1 text-xs">
                        <span className="font-bold text-emerald-900 dark:text-emerald-300">Teacher's Solution</span>
                        <span className="text-[10px] text-slate-500">
                          {doubt.repliedAt ? new Date(doubt.repliedAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200">
                        <MathMarkdown content={doubt.sirReply} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
