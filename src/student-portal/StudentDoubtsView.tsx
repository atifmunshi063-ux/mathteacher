/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  HelpCircle,
  Send,
  CheckCircle2,
  Clock,
  MessageSquare,
  Sparkles,
  Search,
  Tag,
  Filter,
  Eye,
  Sigma,
  Paperclip,
  Image as ImageIcon,
  X,
  Loader2,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useAuth } from '../context/AuthContext';
import { getDoubtsForStudent, askSirDoubt, subscribeToDoubtStore } from '../doubts/doubtService';
import { StudentDoubt } from '../doubts/types';
import { MathMarkdown } from '../components/common/MathView';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

const MATH_SHORTCUTS = [
  { label: 'Fraction', latex: '\\frac{a}{b}' },
  { label: 'Power', latex: 'x^{2}' },
  { label: 'Square Root', latex: '\\sqrt{x}' },
  { label: 'Plus/Minus', latex: '\\pm' },
  { label: 'Theta', latex: '\\theta' },
  { label: 'Pi', latex: '\\pi' },
  { label: 'Integral', latex: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Sum', latex: '\\sum_{i=1}^{n}' },
  { label: 'Infinity', latex: '\\infty' },
  { label: 'Leq', latex: '\\le' },
  { label: 'Geq', latex: '\\ge' },
];

const COMMON_TOPICS = [
  'Quadratic Equations',
  'Trigonometry',
  'Coordinate Geometry',
  'Calculus & Limits',
  'Arithmetic Progression',
  'Triangles & Circles',
  'Statistics & Probability',
  'Vectors & 3D',
  'Linear Inequations',
  'Other / Miscellaneous',
];

export const StudentDoubtsView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { user } = useAuth();
  const [doubts, setDoubts] = useState<StudentDoubt[]>([]);
  const [topic, setTopic] = useState('Quadratic Equations');
  const [customTopic, setCustomTopic] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [successMsg, setSuccessMsg] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Attachment state for problem photos / screenshots
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!activeStudent && !user) return;
    const update = () =>
      setDoubts(getDoubtsForStudent(activeStudent?.id, user?.email, user?.id));
    update();
    return subscribeToDoubtStore(update);
  }, [activeStudent, user]);

  if (!activeStudent && !user) return null;

  const insertLatex = (latexSnippet: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setQuestionText((prev) => `${prev} $${latexSnippet}$ `);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = questionText;
    const insertVal = `$${latexSnippet}$`;
    const newText = current.substring(0, start) + insertVal + current.substring(end);
    setQuestionText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertVal.length, start + insertVal.length);
    }, 0);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('File size exceeds 15MB limit.');
      return;
    }
    setUploadError(null);
    setAttachmentFile(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setAttachmentPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setAttachmentPreview(null);
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setAttachmentPreview(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    setIsUploading(true);
    setUploadError(null);

    const currentStudentId =
      activeStudent?.id || user?.student_id || user?.id || `std_${Date.now()}`;
    const currentUserId = user?.id || activeStudent?.id || '';
    const currentEmail = user?.email || activeStudent?.email || '';
    const resolvedTopic =
      topic === 'Other / Miscellaneous' && customTopic.trim()
        ? customTopic.trim()
        : topic;

    let finalAttachmentUrl: string | undefined = undefined;

    try {
      if (attachmentFile) {
        const reader = new FileReader();
        const base64Data = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(attachmentFile);
        });

        // Upload to Google Drive via backend server
        const apiBase = window.location.port === '3000' ? `http://${window.location.hostname}:3001` : '';
        const uploadToken = typeof window !== 'undefined'
          ? localStorage.getItem('mathteacher_auth_token') || localStorage.getItem('auth_token')
          : null;
        const uploadHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (uploadToken) {
          uploadHeaders['Authorization'] = `Bearer ${uploadToken}`;
        }

        try {
          const res = await fetch(`${apiBase}/api/doubts/upload-attachment`, {
            method: 'POST',
            headers: uploadHeaders,
            body: JSON.stringify({
              studentName: activeStudent?.name || user?.name || 'Student',
              className: activeStudent?.className || 'Class 10',
              rollNumber: activeStudent?.rollNumber || '',
              topic: resolvedTopic,
              fileName: attachmentFile.name,
              fileData: base64Data,
              mimeType: attachmentFile.type,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            finalAttachmentUrl = data.url;
          }
        } catch (uErr) {
          console.warn('Backend doubt attachment upload fallback:', uErr);
        }

        if (!finalAttachmentUrl) {
          finalAttachmentUrl = base64Data;
        }
      }

      askSirDoubt({
        studentId: currentStudentId,
        studentUserId: currentUserId,
        studentEmail: currentEmail,
        studentName: activeStudent?.name || user?.name || 'Student',
        rollNumber: activeStudent?.rollNumber,
        className: activeStudent?.className || 'Class 10',
        batchName: activeStudent?.batchName || 'General Batch',
        topic: resolvedTopic,
        questionText: questionText.trim(),
        attachmentUrl: finalAttachmentUrl,
      });

      setQuestionText('');
      setCustomTopic('');
      removeAttachment();
      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 4000);
    } catch (err: any) {
      console.error('Error submitting doubt:', err);
      setUploadError(err.message || 'Failed to submit doubt.');
    } finally {
      setIsUploading(false);
    }
  };

  const filteredDoubts = useMemo(() => {
    return doubts.filter((d) => {
      const matchStatus =
        statusFilter === 'all' || d.status === statusFilter;
      const matchSearch =
        d.questionText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.sirReply && d.sirReply.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStatus && matchSearch;
    });
  }, [doubts, statusFilter, searchQuery]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
              Direct Faculty Desk
            </span>
            <span className="text-xs text-slate-400">Ask Sir</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Mathematical Doubt Clearance
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit questions or problem statements with full LaTeX support and receive step-by-step guidance from Sir.
          </p>
        </div>

        {/* Stats badge */}
        <div className="flex items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {doubts.filter((d) => d.status === 'resolved').length}
            </span>
            <span className="text-slate-400">Answered</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs">
            <Clock className="w-4 h-4 text-amber-500" />
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {doubts.filter((d) => d.status === 'pending').length}
            </span>
            <span className="text-slate-400">Pending</span>
          </div>
        </div>
      </div>

      {/* Ask Question Box */}
      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Submit a New Math Question
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            Surround math with $...$ (e.g. $x^2 + 5x = 0$)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1 space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Math Topic / Chapter
            </label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {COMMON_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {topic === 'Other / Miscellaneous' && (
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="Specify custom topic name..."
                required
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Question Statement / Problem Details
            </label>
            <textarea
              ref={textareaRef}
              rows={4}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="State the problem clearly. Mention exercise number or concept: e.g. 'In proving $\sin^2\theta + \cos^2\theta = 1$, how do we apply the Pythagorean theorem?'"
              className="w-full text-xs p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
            />
          </div>
        </div>

        {/* Quick Math LaTeX Symbols Toolbar */}
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Sigma className="w-3.5 h-3.5 text-indigo-500" />
              Quick LaTeX Insert Toolbar:
            </span>
            <span className="text-[10px] text-slate-400">Click any symbol to insert into question</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MATH_SHORTCUTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => insertLatex(item.latex)}
                className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 transition-colors"
                title={`Insert ${item.label}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live LaTeX Equation Preview */}
        {questionText.trim() && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              <Eye className="w-3.5 h-3.5" />
              <span>Live Math Preview:</span>
            </div>
            <div className="text-xs text-slate-800 dark:text-slate-200 pl-2">
              <MathMarkdown content={questionText} />
            </div>
          </div>
        )}

        {/* Photo / Screenshot Attachment Section */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
              Attach Problem Photo / Screenshot (Optional)
            </span>
            <span className="text-[10px] text-slate-400">Photos, Screenshots, or PDF (Max 15MB)</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileChange}
            className="hidden"
            id="doubt-file-upload"
          />

          {!attachmentFile ? (
            <label
              htmlFor="doubt-file-upload"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 text-slate-600 dark:text-slate-300 hover:text-indigo-600 text-xs font-semibold cursor-pointer transition-colors w-fit"
            >
              <ImageIcon className="w-4 h-4 text-indigo-500" />
              <span>📷 Snap or Upload Photo of Math Problem</span>
            </label>
          ) : (
            <div className="flex items-center gap-3 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 w-fit">
              {attachmentPreview ? (
                <img
                  src={attachmentPreview}
                  alt="Preview"
                  className="w-12 h-12 object-cover rounded-lg border border-indigo-200 shadow-2xs"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600">
                  <Paperclip className="w-6 h-6" />
                </div>
              )}
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-slate-100 max-w-[200px] truncate">
                  {attachmentFile.name}
                </p>
                <p className="text-[10px] text-slate-500">
                  {(attachmentFile.size / 1024).toFixed(0)} KB • Will sync to Google Drive
                </p>
              </div>
              <button
                type="button"
                onClick={removeAttachment}
                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors ml-2 cursor-pointer"
                title="Remove attachment"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {uploadError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{uploadError}</p>
          )}
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Your doubt has been submitted to Sir! Sir will review and respond shortly.</span>
          </div>
        )}

        <div className="flex items-center justify-end pt-2">
          <Button
            size="sm"
            variant="primary"
            type="submit"
            disabled={!questionText.trim() || isUploading}
            className="text-xs font-bold"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Syncing to Drive & Submitting...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 mr-1.5" />
                Submit Question to Sir
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Doubts History & Sir's Replies */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-slate-400" />
            <span>My Questions & Sir's Solutions ({filteredDoubts.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter buttons */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                  statusFilter === 'all'
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('resolved')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                  statusFilter === 'resolved'
                    ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sir Answered
              </button>
              <button
                onClick={() => setStatusFilter('pending')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                  statusFilter === 'pending'
                    ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Pending
              </button>
            </div>
          </div>
        </div>

        {filteredDoubts.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-400 text-xs italic">
            No questions found under this filter. Use the form above whenever you need guidance from Sir!
          </div>
        ) : (
          filteredDoubts.map((d) => (
            <div
              key={d.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {d.topic}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(d.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div>
                  <Badge variant={d.status === 'resolved' ? 'emerald' : 'amber'} size="sm">
                    {d.status === 'resolved' ? 'Sir Answered' : 'Pending Review'}
                  </Badge>
                </div>
              </div>

              {/* Question Statement */}
              <div className="text-xs text-slate-800 dark:text-slate-200 font-medium pl-3 border-l-2 border-indigo-500 bg-slate-50/50 dark:bg-slate-800/40 p-3 rounded-r-xl">
                <MathMarkdown content={d.questionText} />
              </div>

              {/* Problem Photo / Attachment */}
              {d.attachmentUrl && (
                <div className="pt-1">
                  <a
                    href={d.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors shadow-2xs"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                    <span>📎 View Attached Problem Photo / Document</span>
                  </a>
                </div>
              )}

              {/* Sir's Reply */}
              {d.sirReply ? (
                <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Sir's Solution & Explanation:
                    </span>
                    <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                      Mathematics Faculty
                    </span>
                  </div>
                  <div className="text-xs text-slate-800 dark:text-slate-100 pl-1">
                    <MathMarkdown content={d.sirReply} />
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5 pt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Sir will review this doubt and provide the detailed solution soon.</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
