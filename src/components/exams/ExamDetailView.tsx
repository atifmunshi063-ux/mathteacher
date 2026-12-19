/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  BookOpen,
  Award,
  CheckCircle2,
  FileText,
  Printer,
  Users,
} from 'lucide-react';
import { QuestionPaperItem } from '../../exams/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface ExamDetailViewProps {
  exam: QuestionPaperItem;
  onBack: () => void;
  onEdit?: () => void;
  onEnterMarks?: () => void;
}

export const ExamDetailView: React.FC<ExamDetailViewProps> = ({
  exam,
  onBack,
  onEdit,
  onEnterMarks,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'emerald';
      case 'draft':
        return 'amber';
      case 'completed':
        return 'indigo';
      case 'cancelled':
        return 'rose';
      default:
        return 'slate';
    }
  };

  const totalQuestions = exam.sections?.reduce(
    (acc, sec) => acc + (sec.questionCount || 0),
    0
  ) || 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Exams
        </button>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-1.5" /> Print Paper
          </Button>
          {onEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              Edit Exam
            </Button>
          )}
          {exam.status === 'completed' && onEnterMarks && (
            <Button variant="primary" size="sm" onClick={onEnterMarks}>
              <Award className="w-4 h-4 mr-1.5" /> Enter Marks
            </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Paper Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant={getStatusColor(exam.status)}>
                  {exam.status.toUpperCase()}
                </Badge>
                <span className="text-xs font-mono text-slate-500">
                  {exam.paperCode}
                </span>
                <span className="text-xs font-medium text-slate-500 ml-auto bg-white dark:bg-slate-950 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                  {exam.examType} • {exam.academicClass}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                {exam.title}
              </h1>
              {exam.description && (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {exam.description}
                </p>
              )}
            </div>

            <div className="p-6">
              {/* Instructions */}
              <div className="mb-8">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-3">
                  General Instructions
                </h3>
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-sm text-amber-900 dark:text-amber-200">
                  <p className="whitespace-pre-wrap">
                    {exam.instructions || 'No specific instructions provided.'}
                  </p>
                </div>
              </div>

              {/* Sections structure */}
              <div className="mb-8">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4">
                  Paper Structure
                </h3>
                {exam.sections && exam.sections.length > 0 ? (
                  <div className="space-y-4">
                    {exam.sections.map((sec, idx) => (
                      <div
                        key={sec.id || idx}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100">
                            {sec.name}
                          </h4>
                          <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                            {sec.marks} Marks
                          </span>
                        </div>
                        {sec.instructions && (
                          <p className="text-xs text-slate-500 italic mb-2">
                            {sec.instructions}
                          </p>
                        )}
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Contains {sec.questionCount} questions.
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">
                    No sections defined.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Details & Meta */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4">
              Exam Details
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-slate-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                    Schedule
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {exam.scheduledDate
                      ? new Date(exam.scheduledDate).toLocaleDateString(
                          'en-IN',
                          {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          }
                        )
                      : 'Not scheduled'}
                  </p>
                  {exam.scheduledTime && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      at {exam.scheduledTime}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-slate-400">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                    Duration
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {exam.duration} Minutes
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-slate-400">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                    Marks
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {exam.maximumMarks} Max • {exam.passingMarks} Passing
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-slate-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                    Total Questions
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {totalQuestions}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Syllabus Coverage */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-400" /> Syllabus Coverage
            </h3>
            {exam.syllabusCoverage && exam.syllabusCoverage.length > 0 ? (
              <div className="space-y-4">
                {exam.syllabusCoverage.map((sc, idx) => (
                  <div key={idx}>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                      {sc.chapterName}
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {sc.topicNames.map((topic, tidx) => (
                        <span
                          key={tidx}
                          className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 italic">
                No specific syllabus coverage mapped.
              </p>
            )}
          </div>

          {/* Target Audience */}
          {(exam.targetBatchId || exam.targetBatchName) && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" /> Target Batch
              </h3>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {exam.targetBatchName || exam.targetBatchId}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
