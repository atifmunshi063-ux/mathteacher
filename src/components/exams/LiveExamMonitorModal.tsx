/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  Clock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  UserX,
  Share2,
  FileText,
  ExternalLink,
  Plus,
  RotateCcw,
  CheckSquare,
} from 'lucide-react';
import { QuestionPaperItem, StudentExamSession } from '../../exams/types';
import {
  unlockStudentExam,
  unlockAllStudents,
  addStudentExtraTime,
  addBatchExtraTime,
  forceCompleteStudentExam,
  toggleStudentWhitelist,
  publishExamQuestionPaper,
  subscribeToLiveExam,
} from '../../exams/examService';
import { getAllStudents } from '../../students/service';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface LiveExamMonitorModalProps {
  exam: QuestionPaperItem;
  isOpen: boolean;
  onClose: () => void;
  onUpdateExam: (updated: QuestionPaperItem) => void;
}

export const LiveExamMonitorModal: React.FC<LiveExamMonitorModalProps> = ({
  exam: initialExam,
  isOpen,
  onClose,
  onUpdateExam,
}) => {
  const [activeTab, setActiveTab] = useState<'monitoring' | 'whitelist' | 'paper'>('monitoring');
  const [exam, setExam] = useState<QuestionPaperItem>(initialExam);

  useEffect(() => {
    setExam(initialExam);
  }, [initialExam]);

  // Real-time direct Firestore subscription for low-latency live monitoring
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToLiveExam(initialExam.id, (current) => {
      setExam(current);
      onUpdateExam(current);
    });
    return () => unsub();
  }, [isOpen, initialExam.id, onUpdateExam]);

  if (!isOpen) return null;

  const allBatchStudents = getAllStudents().filter((s) => {
    if (!exam.targetBatchId || exam.targetBatchId === 'all') {
      return s.className.includes(exam.academicClass);
    }
    return s.batchId === exam.targetBatchId || s.className.includes(exam.academicClass);
  });

  const whitelistedSet = new Set(exam.whitelistedStudentIds || []);
  const sessions = exam.liveSessions || {};

  const handleUnlock = (studentId: string) => {
    unlockStudentExam(exam.id, studentId);
  };

  const handleUnlockAll = () => {
    unlockAllStudents(exam.id);
  };

  const handleAddExtraTime = (studentId: string, mins: number) => {
    addStudentExtraTime(exam.id, studentId, mins);
  };

  const handleAddBatchExtraTime = (mins: number) => {
    addBatchExtraTime(exam.id, mins);
  };

  const handleForceComplete = (studentId: string, studentName: string) => {
    if (window.confirm(`Are you sure you want to end ${studentName}'s exam session and collect their sheet?`)) {
      forceCompleteStudentExam(exam.id, studentId);
    }
  };

  const handleToggleWhitelist = (studentId: string, allow: boolean) => {
    toggleStudentWhitelist(exam.id, studentId, allow);
  };

  const handleAllowAll = () => {
    allBatchStudents.forEach((s) => {
      toggleStudentWhitelist(exam.id, s.id, true);
    });
  };

  const handleTogglePublish = () => {
    const next = !exam.isQuestionPublished;
    const updated = publishExamQuestionPaper(exam.id, next);
    if (updated) onUpdateExam(updated);
  };

  const formatTimer = (sec?: number) => {
    if (sec === undefined || sec === null) return '--:--';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const lockedCount = Object.values(sessions).filter((s) => s.status === 'locked').length;
  const inExamCount = Object.values(sessions).filter((s) => s.status === 'in_exam').length;
  const completedCount = Object.values(sessions).filter((s) => s.status === 'completed').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto font-sans">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base tracking-tight">{exam.title}</h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {exam.paperCode}
                </span>
                {lockedCount > 0 && (
                  <span className="animate-pulse text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {lockedCount} Locked
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {exam.academicClass} • {exam.targetBatchName || 'General'} • Full Marks: {exam.maximumMarks} • Duration: {exam.duration}m
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Quick Action Bar & Real-time Remote Controls */}
        <div className="px-6 py-3 bg-indigo-50/60 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                In Exam: <strong className="font-mono">{inExamCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                Locked: <strong className="font-mono">{lockedCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Completed: <strong className="font-mono">{completedCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">
                Permitted: <strong className="font-mono">{whitelistedSet.size}</strong>/{allBatchStudents.length}
              </span>
            </div>

            {/* Batch Time Controls */}
            {inExamCount > 0 && (
              <div className="flex items-center gap-1.5 border-l border-indigo-200 dark:border-indigo-800 pl-3">
                <span className="text-[11px] text-slate-500 font-semibold">Batch Time:</span>
                <button
                  type="button"
                  onClick={() => handleAddBatchExtraTime(5)}
                  className="px-2 py-0.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[11px] transition-colors cursor-pointer"
                  title="Add 5 minutes to all active candidates"
                >
                  +5m All
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBatchExtraTime(10)}
                  className="px-2 py-0.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[11px] transition-colors cursor-pointer"
                  title="Add 10 minutes to all active candidates"
                >
                  +10m All
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Unlock All Button when any student is locked */}
            {lockedCount > 0 && (
              <Button
                size="sm"
                variant="primary"
                onClick={handleUnlockAll}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-1.5 px-3 rounded-xl flex items-center gap-1.5 shadow-sm animate-pulse cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock All Locked ({lockedCount})</span>
              </Button>
            )}

            {/* Post-Exam Question Paper Publish Button */}
            <button
              type="button"
              onClick={handleTogglePublish}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                exam.isQuestionPublished
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50'
              }`}
              title={
                exam.isQuestionPublished
                  ? 'Question paper is currently downloadable for all students'
                  : 'Publish question paper so students can download it for practice'
              }
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>
                {exam.isQuestionPublished ? 'Paper Live (Click to Unpublish)' : 'Publish Question Paper'}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('monitoring')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'monitoring'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Live Student Sessions ({whitelistedSet.size})
          </button>
          <button
            onClick={() => setActiveTab('whitelist')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'whitelist'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Student Whitelist &amp; Access ({whitelistedSet.size}/{allBatchStudents.length})
          </button>
          <button
            onClick={() => setActiveTab('paper')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'paper'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Uploaded Question Paper Preview
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* TAB 1: Live Monitoring & Unlock Control */}
          {activeTab === 'monitoring' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>
                  Real-time status of whitelisted candidates. If a candidate leaves the window for &gt; 5s, they are automatically locked.
                </span>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Live Sync Active
                </span>
              </div>

              {allBatchStudents.filter((s) => whitelistedSet.has(s.id)).length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  No students have been permitted yet for this exam session. Go to the <strong>&quot;Student Whitelist&quot;</strong> tab to allow students.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allBatchStudents
                    .filter((s) => whitelistedSet.has(s.id))
                    .map((std) => {
                      const session: StudentExamSession | undefined = sessions[std.id];
                      const status = session?.status || 'not_started';
                      const isLocked = status === 'locked';
                      const isInExam = status === 'in_exam';
                      const isCompleted = status === 'completed';

                      return (
                        <div
                          key={std.id}
                          className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                            isLocked
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 shadow-md ring-2 ring-rose-500/50'
                              : isInExam
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/80 shadow-2xs'
                              : isCompleted
                              ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/80'
                              : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-750'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 truncate">
                                <span className="font-bold text-sm truncate">{std.name}</span>
                                <span className="font-mono text-[10px] text-slate-500">#{std.rollNumber}</span>
                              </div>

                              {/* Time Pill */}
                              {session && (isInExam || isLocked) && (
                                <span
                                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 ${
                                    isLocked
                                      ? 'bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                                      : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                                  }`}
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>{formatTimer(session.remainingSeconds)}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {isLocked ? (
                                <span className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>Locked: {session?.lockReason || 'Left App > 5s'}</span>
                                </span>
                              ) : isInExam ? (
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                  <span>Actively Writing</span>
                                </span>
                              ) : isCompleted ? (
                                <span className="font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Paper Submitted / Concluded</span>
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium">Not started yet</span>
                              )}

                              {session && session.violationCount > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold">
                                  {session.violationCount} {session.violationCount === 1 ? 'Strike' : 'Strikes'}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Candidate Actions */}
                          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {isInExam && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleAddExtraTime(std.id, 5)}
                                    className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                                    title="Add 5 minutes for this candidate"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>5m</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleForceComplete(std.id, std.name)}
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-750 text-slate-700 dark:text-slate-300 text-[10px] font-semibold transition-colors cursor-pointer"
                                    title="Finish and collect physical sheet"
                                  >
                                    Collect Sheet
                                  </button>
                                </>
                              )}
                            </div>

                            <div>
                              {isLocked ? (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleUnlock(std.id)}
                                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-1.5 px-3 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                  <span>Unlock Candidate</span>
                                </Button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleWhitelist(std.id, false)}
                                  className="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                                  title="Revoke exam access"
                                >
                                  Exclude
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Whitelist Management */}
          {activeTab === 'whitelist' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Exam Attendance &amp; Access Whitelist
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select students who are present in class to take this exam. Unchecked students cannot view or leak the paper.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={handleAllowAll} className="text-xs font-bold cursor-pointer">
                    <UserCheck className="w-3.5 h-3.5 mr-1" /> Permit All Present ({allBatchStudents.length})
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {allBatchStudents.map((std) => {
                  const isPermitted = whitelistedSet.has(std.id);
                  return (
                    <div
                      key={std.id}
                      onClick={() => handleToggleWhitelist(std.id, !isPermitted)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${
                        isPermitted
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 shadow-2xs font-semibold'
                          : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs truncate">{std.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Roll #{std.rollNumber}</p>
                      </div>
                      <div className="shrink-0">
                        {isPermitted ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-700" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Question Paper Preview */}
          {activeTab === 'paper' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold">Question Paper Document</h4>
                  <p className="text-xs text-slate-500">
                    Status: {exam.isQuestionPublished ? 'Published (Downloadable)' : 'Secured (Exam Mode Only)'}
                  </p>
                </div>
                {exam.questionFileUrl && (
                  <a
                    href={exam.questionFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <span>Open in Full Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {exam.questionFileUrl ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950 p-2 min-h-[400px] flex items-center justify-center">
                  {exam.questionFileType === 'image' || exam.questionFileUrl.startsWith('data:image') ? (
                    <img
                      src={exam.questionFileUrl}
                      alt="Question Paper"
                      className="max-h-[600px] w-auto rounded-lg shadow-md object-contain mx-auto"
                    />
                  ) : (
                    <iframe
                      src={exam.questionFileUrl}
                      title="Question Paper Preview"
                      className="w-full h-[550px] rounded-lg border-none"
                    />
                  )}
                </div>
              ) : (
                <div className="p-12 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  No question paper file uploaded yet. Click &quot;Edit Exam&quot; to upload a PDF or image file.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
