/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Award,
  Send,
  Eye,
  Check,
  ChevronRight,
  Filter,
  Upload,
  Paperclip,
  ExternalLink,
  Loader2,
  X,
  FileCheck,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useHomework } from '../homework/useHomework';
import { Assignment } from '../homework/types';
import { MathMarkdown } from '../components/common/MathView';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { uploadHomeworkSubmission } from '../homework/submissionUploadService';

export const StudentHomeworkView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { allAssignments, updateStudentStatus } = useHomework();
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'submitted' | 'graded'>('all');
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissionFeedbackMsg, setSubmissionFeedbackMsg] = useState<string | null>(null);

  // File upload state for modal
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [studentNote, setStudentNote] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!activeStudent) return null;

  // Filter assignments applicable to active student
  const studentAssignments = useMemo(() => {
    return allAssignments.filter((a) => {
      const matchClass = a.className?.includes(activeStudent.className);
      const matchBatch = !a.batchId || a.batchId === activeStudent.batchId;
      const isArchived = a.status === 'Archived';
      return matchClass && matchBatch && !isArchived;
    });
  }, [allAssignments, activeStudent]);

  // Tab filtered assignments
  const filteredAssignments = useMemo(() => {
    return studentAssignments.filter((a) => {
      const sub = a.studentSubmissions?.[activeStudent.id];
      const status = sub?.status || 'Not Started';
      if (filterStatus === 'pending') {
        return status === 'Not Started' || status === 'In Progress';
      }
      if (filterStatus === 'submitted') {
        return status === 'Submitted';
      }
      if (filterStatus === 'graded') {
        return status === 'Checked';
      }
      return true;
    });
  }, [studentAssignments, filterStatus, activeStudent]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      if (f.size > 30 * 1024 * 1024) {
        setUploadError('File size exceeds 30MB limit. Please choose a smaller file.');
        return;
      }
      setSelectedFile(f);
      setUploadError(null);
    }
  };

  const handleUploadAndSubmit = async (assignment: Assignment) => {
    setIsUploading(true);
    setUploadError(null);
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      let attachmentUrl: string | undefined = undefined;
      let uploadedFileName: string | undefined = undefined;

      if (selectedFile) {
        const uploadResult = await uploadHomeworkSubmission({
          assignmentId: assignment.id,
          assignmentCode: assignment.assignmentCode,
          assignmentTitle: assignment.title,
          studentId: activeStudent.id,
          studentName: activeStudent.name || 'Student',
          rollNumber: activeStudent.rollNumber || '',
          file: selectedFile,
        });
        attachmentUrl = uploadResult.url;
        uploadedFileName = uploadResult.fileName;
      }

      updateStudentStatus(assignment.id, activeStudent.id, {
        studentId: activeStudent.id,
        studentName: activeStudent.name || 'Student',
        rollNumber: activeStudent.rollNumber || '',
        status: 'Submitted',
        submittedDate: todayStr,
        attachmentUrl: attachmentUrl || assignment.studentSubmissions?.[activeStudent.id]?.attachmentUrl,
        fileName: uploadedFileName || assignment.studentSubmissions?.[activeStudent.id]?.fileName,
        notes: studentNote.trim() || undefined,
      });

      setSubmissionFeedbackMsg('Homework & answer sheet submitted successfully to Sir for review!');
      setSelectedFile(null);
      setStudentNote('');
      setSelectedAssignment(null);
      setTimeout(() => setSubmissionFeedbackMsg(null), 4000);
    } catch (err: any) {
      console.error('Submission error:', err);
      setUploadError(err.message || 'Failed to submit homework. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>My Homework & Problem Sets</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Solve assigned problems, upload your notebook photos or PDF, and receive Sir's remarks.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold self-start sm:self-auto">
          {(['all', 'pending', 'submitted', 'graded'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${
                filterStatus === st
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                  : 'text-slate-500 hover:text-slate-850 dark:hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {submissionFeedbackMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-semibold animate-in slide-in-from-top duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{submissionFeedbackMsg}</span>
        </div>
      )}

      {/* Assignment Cards List */}
      {filteredAssignments.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Assignments Found</h3>
          <p className="text-xs text-slate-400 mt-1">You have no tasks matching this filter status.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((a) => {
            const sub = a.studentSubmissions?.[activeStudent.id];
            const isSubmitted = sub?.status === 'Submitted';
            const isGraded = sub?.status === 'Checked';
            return (
              <div
                key={a.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between space-y-4 hover:border-emerald-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">
                      {a.assignmentCode}
                    </span>
                    <Badge
                      variant={isGraded ? 'emerald' : isSubmitted ? 'blue' : 'amber'}
                      size="sm"
                    >
                      {isGraded ? 'Graded' : isSubmitted ? 'Submitted' : 'Pending'}
                    </Badge>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                    {a.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {a.chapterName} • {a.topicName || a.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-500">
                    <span>Due: <strong className="text-slate-800 dark:text-slate-200">{a.dueDate}</strong></span>
                    <span className="text-right font-mono">{a.expectedMarks} pts</span>
                  </div>

                  {/* Submission Attachment Status Pill */}
                  {sub?.attachmentUrl && (
                    <div className="pt-1">
                      <a
                        href={sub.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                      >
                        <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="truncate max-w-[140px]">{sub.fileName || 'Solution Attached'}</span>
                        <ExternalLink className="w-3 h-3 text-emerald-500" />
                      </a>
                    </div>
                  )}

                  {isGraded && sub?.marksObtained !== undefined && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-900 dark:text-emerald-200">
                      <span className="font-bold block">Marks Awarded: {sub.marksObtained} / {a.expectedMarks}</span>
                      {sub.feedback && <p className="text-[11px] italic mt-0.5">"{sub.feedback}"</p>}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedAssignment(a);
                      setSelectedFile(null);
                      setStudentNote(sub?.notes || '');
                      setUploadError(null);
                    }}
                    className="text-xs flex-1"
                  >
                    View & Solve ({a.questions?.length || 0})
                  </Button>

                  {!isSubmitted && !isGraded ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setSelectedAssignment(a);
                        setSelectedFile(null);
                        setStudentNote('');
                        setUploadError(null);
                      }}
                      className="text-xs font-semibold"
                    >
                      <Upload className="w-3 h-3 mr-1" /> Submit
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Question Viewing & Submission Upload Modal */}
      {selectedAssignment && (() => {
        const sub = selectedAssignment.studentSubmissions?.[activeStudent.id];
        const isDone = sub?.status === 'Submitted' || sub?.status === 'Checked';

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-600 font-bold uppercase block">
                    {selectedAssignment.assignmentCode} • {selectedAssignment.className}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedAssignment.title}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setSelectedAssignment(null);
                    setSelectedFile(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                {selectedAssignment.instructions && (
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-xl text-xs text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800">
                    <strong className="block mb-1 text-slate-800 dark:text-slate-200">Teacher Instructions:</strong>
                    {selectedAssignment.instructions}
                  </div>
                )}

                {/* Questions List */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Problem Statements ({selectedAssignment.questions?.length || 0})
                  </h4>
                  {selectedAssignment.questions?.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          Question #{idx + 1}
                        </span>
                        <span className="font-mono font-bold text-indigo-600">
                          {q.marks} Marks
                        </span>
                      </div>
                      <div className="text-xs text-slate-800 dark:text-slate-200">
                        <MathMarkdown content={q.questionText} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Answer Upload Section */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-indigo-600" />
                      <span>Upload Your Answer Sheet / Khata</span>
                    </h4>
                    {isDone && sub?.attachmentUrl && (
                      <a
                        href={sub.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" /> View Existing Submission
                      </a>
                    )}
                  </div>

                  {!isDone ? (
                    <div className="space-y-3">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="p-4 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 text-center cursor-pointer transition-colors space-y-1.5"
                      >
                        <Paperclip className="w-6 h-6 text-slate-400 mx-auto" />
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Click to select notebook photos or PDF answer sheet
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Supports JPG, PNG, WEBP images or PDF documents (Max 30MB)
                        </p>
                      </div>

                      {selectedFile && (
                        <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 text-xs flex items-center justify-between">
                          <div className="flex items-center gap-2 truncate">
                            <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="font-semibold text-indigo-900 dark:text-indigo-200 truncate">
                              {selectedFile.name}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono shrink-0">
                              ({Math.round(selectedFile.size / 1024)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedFile(null)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Optional Student Note */}
                      <div>
                        <input
                          type="text"
                          placeholder="Add notes for Sir (e.g. Solved on Page 12-14, Question 3 has 2 methods)..."
                          value={studentNote}
                          onChange={(e) => setStudentNote(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      {uploadError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>{uploadError}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        Status: {sub.status}
                      </span>
                      <p className="text-slate-500">
                        Submitted on: {sub.submittedDate || '—'}
                      </p>
                      {sub.fileName && (
                        <p className="text-slate-600 dark:text-slate-300 font-mono">
                          File: {sub.fileName}
                        </p>
                      )}
                      {sub.notes && (
                        <p className="text-slate-500 italic mt-1">
                          Student Note: "{sub.notes}"
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  {!isDone ? (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={isUploading}
                      onClick={() => handleUploadAndSubmit(selectedAssignment)}
                      className="text-xs font-semibold"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Uploading & Submitting...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 mr-1.5" />
                          Submit Solution
                        </>
                      )}
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Already Submitted
                    </span>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={isUploading}
                  onClick={() => {
                    setSelectedAssignment(null);
                    setSelectedFile(null);
                  }}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
