/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Clock,
  Award,
  Calendar,
  Lock,
  Download,
  CheckCircle2,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useExams } from '../exams/useExams';
import { QuestionPaperItem } from '../exams/types';
import { SafeExamModal } from './SafeExamModal';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

export const StudentExamCenterView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { papers } = useExams();
  const [selectedExam, setSelectedExam] = useState<QuestionPaperItem | null>(null);

  if (!activeStudent) return null;

  // Filter exams for this student's class and batch
  const relevantExams = papers.filter((exam) => {
    const matchesClass = exam.academicClass.includes(activeStudent.className);
    const matchesBatch =
      !exam.targetBatchId ||
      exam.targetBatchId === 'all' ||
      exam.targetBatchId === activeStudent.batchId;
    return matchesClass || matchesBatch;
  });

  const activeExams = relevantExams.filter((e) => e.status === 'published' || e.status === 'draft');
  const pastExams = relevantExams.filter((e) => e.status === 'completed');

  return (
    <div className="space-y-6 select-none font-sans">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              Secure Exam Centre
            </span>
            <span className="text-xs text-slate-400">Anti-Cheat Examination Hall</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            MEC Examination Centre
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Take scheduled mathematics examinations in Safe Exam Mode and download past papers after Sir publishes them.
          </p>
        </div>
      </div>

      {/* ACTIVE EXAMS SECTION */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <span>Active &amp; Scheduled Examinations ({activeExams.length})</span>
        </h3>

        {activeExams.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
            No examinations are currently active or scheduled for your batch.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeExams.map((exam) => {
              const whitelisted = exam.whitelistedStudentIds || [];
              const isAllowed = whitelisted.includes(activeStudent.id);
              const session = exam.liveSessions?.[activeStudent.id];
              const isLocked = session?.status === 'locked';

              return (
                <div
                  key={exam.id}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-slate-400 block mb-0.5">
                          {exam.paperCode} • {exam.examType}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {exam.title}
                        </h4>
                      </div>
                      <Badge variant={isAllowed ? 'emerald' : 'rose'} size="sm" className="font-bold">
                        {isAllowed ? 'Permitted' : 'Restricted'}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{exam.duration} Minutes</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-500" />
                        <span>{exam.maximumMarks} Full Marks</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.scheduledDate || 'Today'}</span>
                      </div>
                    </div>

                    {exam.instructions && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        {exam.instructions}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    {isAllowed ? (
                      <button
                        type="button"
                        onClick={() => setSelectedExam(exam)}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                          isLocked
                            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>{isLocked ? 'Exam Locked — Tap for Status' : 'Enter Safe Exam Hall'}</span>
                      </button>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs w-full flex items-center gap-2">
                        <Lock className="w-4 h-4 shrink-0 text-rose-600" />
                        <span>
                          Access Restricted: You are not whitelisted for this session. Please ask Sir in class to permit you.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CONCLUDED & PUBLISHED EXAMS */}
      <div className="space-y-4 pt-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Past Papers &amp; Published Question Papers ({pastExams.length})</span>
        </h3>

        {pastExams.length === 0 ? (
          <div className="p-6 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs italic">
            No completed exams archived yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pastExams.map((exam) => (
              <div
                key={exam.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">{exam.title}</h4>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {exam.paperCode} • {exam.scheduledDate || 'Concluded'}
                  </p>
                </div>

                <div>
                  {exam.isQuestionPublished && exam.questionFileUrl ? (
                    <a
                      href={exam.questionFileUrl}
                      download={`MEC_${exam.paperCode}_QuestionPaper`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center gap-1.5 hover:bg-indigo-100 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Paper</span>
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">
                      Paper not published yet
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ACTIVE SAFE EXAM MODAL */}
      {selectedExam && (
        <SafeExamModal
          exam={selectedExam}
          student={activeStudent}
          isOpen={Boolean(selectedExam)}
          onClose={() => setSelectedExam(null)}
        />
      )}
    </div>
  );
};
