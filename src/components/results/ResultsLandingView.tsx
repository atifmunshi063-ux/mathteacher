/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { Award, Users, TrendingUp, Search, Eye, Edit3, Printer, Share2 } from 'lucide-react';
import { useResults } from '../../results/useResults';
import { useExams } from '../../exams/useExams';
import { MarksEntryModal } from './MarksEntryModal';
import { PrintableReportCardModal } from './PrintableReportCardModal';
import { QuestionPaperItem } from '../../exams/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export const ResultsLandingView: React.FC = () => {
  const { ledgers, stats, togglePublish, getStudentReportCard } = useResults();
  const { papers } = useExams();

  const [activeEntryPaper, setActiveEntryPaper] = useState<QuestionPaperItem | null>(null);
  const [activeReportStudentId, setActiveReportStudentId] = useState<string | null>(null);

  const reportCard = activeReportStudentId ? getStudentReportCard(activeReportStudentId) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Gradebook
            </span>
            <span className="text-xs text-slate-400">Teacher Gradebook, Term Marks & Report Cards</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Marks & Results Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Score entry ledger, automated grade distribution, and instant student report card publishing.
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Class Average</span>
          <span className="text-2xl font-black font-mono text-emerald-600">
            {stats.totalScoresRecorded > 0 ? `${stats.overallClassAverage}%` : '—'}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Across all assessments</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Recorded Marks</span>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {stats.totalScoresRecorded}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Student scores logged</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Published Ledgers</span>
          <span className="text-2xl font-black font-mono text-indigo-600">
            {stats.publishedCount} / {stats.totalLedgers}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Live on Student Portal</span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Exam Papers</span>
          <span className="text-2xl font-black font-mono text-purple-600">
            {papers.length}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">Available for evaluation</span>
        </div>
      </div>

      {/* Exam Result Ledgers */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Active Assessment Ledgers
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {papers.map((paper) => {
            const ledger = ledgers.find((l) => l.examId === paper.id);
            const isRecorded = Boolean(ledger && Object.keys(ledger.scores).length > 0);

            return (
              <div
                key={paper.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">
                      {paper.paperCode}
                    </span>
                    <Badge variant={ledger?.publishedToStudents ? 'emerald' : 'amber'} size="sm">
                      {ledger?.publishedToStudents ? 'Published to Students' : 'Internal Draft'}
                    </Badge>
                  </div>

                  <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {paper.title}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono">
                    Class: {paper.academicClass} • Max Marks: {paper.maximumMarks} pts
                  </p>

                  {isRecorded && ledger && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-850 text-xs font-mono">
                      <div>
                        <span className="text-[10px] text-slate-400 block">👥 Students</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {Object.keys(ledger.scores).length}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">📊 Average</span>
                        <strong className="text-emerald-600">{ledger.classAverage}m</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">🏆 Highest</span>
                        <strong className="text-indigo-600">{ledger.highestScore}m</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">📈 Pass</span>
                        <strong className="text-emerald-600">
                          {Object.values(ledger.scores).filter((s) => s.percentage >= 40).length} ({ledger.passPercentage}%)
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">⚠️ Needs Attention</span>
                        <strong className="text-rose-600">
                          {Object.values(ledger.scores).filter((s) => s.percentage < 40).length}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <Button
                    size="sm"
                    variant={isRecorded ? 'outline' : 'primary'}
                    onClick={() => setActiveEntryPaper(paper)}
                    className="text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" />
                    {isRecorded ? 'Edit Marks Ledger' : 'Enter Marks Now'}
                  </Button>

                  {isRecorded && ledger && (
                    <Button
                      size="sm"
                      variant={ledger.publishedToStudents ? 'outline' : 'primary'}
                      onClick={() => togglePublish(ledger.id)}
                      className={`text-xs font-semibold ${
                        ledger.publishedToStudents
                          ? 'text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {ledger.publishedToStudents ? 'Unpublish' : 'Publish Results Live'}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Marks Entry Modal */}
      {activeEntryPaper && (
        <MarksEntryModal
          isOpen={Boolean(activeEntryPaper)}
          onClose={() => setActiveEntryPaper(null)}
          paper={activeEntryPaper}
        />
      )}

      {/* Report Card Modal */}
      {reportCard && (
        <PrintableReportCardModal
          reportCard={reportCard}
          isOpen={Boolean(reportCard)}
          onClose={() => setActiveReportStudentId(null)}
        />
      )}
    </div>
  );
};
