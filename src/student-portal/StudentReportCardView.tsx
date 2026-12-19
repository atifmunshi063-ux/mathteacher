/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import {
  Award,
  TrendingUp,
  BookOpen,
  Star,
  Printer,
  Calendar,
  CheckCircle2,
  Sparkles,
  BarChart2,
  ArrowUpRight,
  ShieldCheck,
  FileText,
  Activity,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { useStudentContext } from './StudentContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import {
  getStudentReportCard,
  subscribeToResultStore,
  subscribeToStudentPublishedResults,
} from '../results/resultService';
import { StudentReportCard } from '../results/types';

export const StudentReportCardView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const [studentReportCard, setStudentReportCard] = useState<StudentReportCard | null>(null);

  useEffect(() => {
    if (!activeStudent?.id) return;

    const updateFromStore = () => {
      setStudentReportCard(getStudentReportCard(activeStudent.id));
    };

    updateFromStore();
    const unsubStore = subscribeToResultStore(updateFromStore);

    // Live subscription to student's isolated subcollection in Firestore
    const unsubLive = subscribeToStudentPublishedResults(activeStudent.id, (liveDocs) => {
      if (liveDocs && liveDocs.length > 0) {
        setStudentReportCard(getStudentReportCard(activeStudent.id, liveDocs));
      }
    });

    return () => {
      unsubStore();
      unsubLive();
    };
  }, [activeStudent?.id]);

  // Chart data for score progression over time
  const chartData = useMemo(() => {
    if (!studentReportCard?.examRecords) return [];
    return studentReportCard.examRecords.map((r, idx) => ({
      name: r.examTitle.length > 16 ? r.examTitle.slice(0, 14) + '...' : r.examTitle,
      fullName: r.examTitle,
      date: r.examDate,
      score: r.marksObtained,
      max: r.maxMarks,
      percentage: Math.round(r.percentage),
      grade: r.grade,
      testNum: `Test ${idx + 1}`,
    }));
  }, [studentReportCard]);

  // Score progression trajectory (e.g. 38 → 42 → 45)
  const progressionTrajectory = useMemo(() => {
    if (!studentReportCard?.examRecords || studentReportCard.examRecords.length === 0) return '';
    return studentReportCard.examRecords.map((r) => `${r.marksObtained}`).join(' → ');
  }, [studentReportCard]);

  // Best exam score
  const bestExam = useMemo(() => {
    if (!studentReportCard?.examRecords || studentReportCard.examRecords.length === 0) return null;
    return [...studentReportCard.examRecords].sort((a, b) => b.percentage - a.percentage)[0];
  }, [studentReportCard]);

  const handlePrint = () => {
    window.print();
  };

  if (!activeStudent) return null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 print:p-0 print:max-w-none">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:border-none print:shadow-none">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
              Academic Assessment
            </span>
            <span className="text-xs text-slate-400">Class {activeStudent.className}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            My Academic Report Card
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified performance records, examination marks, grade evaluations, and trend analysis.
          </p>
        </div>

        <div className="flex items-center gap-3 print:hidden">
          <Button
            size="sm"
            variant="outline"
            onClick={handlePrint}
            className="text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-indigo-600 dark:text-indigo-400" />
            Print Report Card
          </Button>
        </div>
      </div>

      {!studentReportCard || studentReportCard.examRecords.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <Award className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Published Examination Results Yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your teacher has not published the marks for your recent tests. Once released, your term grades and graphical progress report will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Printable Student Header (Visible in print) */}
          <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">MATH EDUCATION CENTER</h1>
                <p className="text-sm text-slate-600">Official Student Academic Progress Card</p>
              </div>
              <div className="text-right text-xs">
                <p><strong>Student Name:</strong> {studentReportCard.studentName}</p>
                <p><strong>Roll No:</strong> {studentReportCard.rollNumber || 'N/A'}</p>
                <p><strong>Class & Batch:</strong> {studentReportCard.className} • {studentReportCard.batchName}</p>
              </div>
            </div>
          </div>

          {/* Overall Summary Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-950 rounded-2xl shadow-md p-6 sm:p-8 text-white relative overflow-hidden border border-indigo-700/60 print:bg-none print:border-slate-300 print:text-slate-900">
            <div className="absolute top-0 right-0 p-8 opacity-10 print:hidden">
              <Award className="w-36 h-36" />
            </div>

            <div className="relative z-10 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-indigo-200 print:text-slate-500 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Verified Academic Standing
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black">
                    {studentReportCard.studentName}
                  </h3>
                  <div className="text-xs text-indigo-300 print:text-slate-600 mt-0.5">
                    Roll: {studentReportCard.rollNumber || '—'} • {studentReportCard.className} • {studentReportCard.batchName}
                  </div>
                </div>

                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-[10px] uppercase font-mono text-indigo-300 print:text-slate-500">
                    Grading Scale
                  </span>
                  <span className="text-xs font-bold text-white print:text-slate-800">
                    WBBSE / CBSE Standard
                  </span>
                </div>
              </div>

              {/* 5 Key Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 pt-2">
                <div className="bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20 print:border-slate-300 print:bg-slate-50">
                  <div className="text-indigo-200 print:text-slate-600 text-xs font-bold mb-1 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-300" /> Overall Grade
                  </div>
                  <div className="text-3xl font-black">{studentReportCard.overallGrade}</div>
                </div>

                <div className="bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20 print:border-slate-300 print:bg-slate-50">
                  <div className="text-indigo-200 print:text-slate-600 text-xs font-bold mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-300" /> Overall Average
                  </div>
                  <div className="text-3xl font-black">{studentReportCard.overallAverage}%</div>
                </div>

                <div className="bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20 print:border-slate-300 print:bg-slate-50">
                  <div className="text-indigo-200 print:text-slate-600 text-xs font-bold mb-1 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-purple-300" /> Term GPA
                  </div>
                  <div className="text-3xl font-black font-mono">{studentReportCard.gpa ?? '—'}</div>
                </div>

                <div className="bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20 print:border-slate-300 print:bg-slate-50">
                  <div className="text-indigo-200 print:text-slate-600 text-xs font-bold mb-1 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-300" /> Exams Taken
                  </div>
                  <div className="text-3xl font-black">{studentReportCard.totalExamsAttempted}</div>
                </div>

                <div className="bg-white/10 dark:bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20 print:border-slate-300 print:bg-slate-50">
                  <div className="text-indigo-200 print:text-slate-600 text-xs font-bold mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Best Score
                  </div>
                  <div className="text-3xl font-black">
                    {bestExam ? `${Math.round(bestExam.percentage)}%` : '—'}
                  </div>
                </div>
              </div>

              {/* Trajectory / Previous Scores Ribbon */}
              {progressionTrajectory && (
                <div className="p-3 bg-white/10 rounded-xl border border-white/15 flex items-center justify-between text-xs print:bg-slate-100 print:border-slate-300 print:text-slate-800">
                  <span className="font-semibold text-indigo-200 print:text-slate-600 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-300" />
                    Score Progression Trajectory:
                  </span>
                  <span className="font-mono font-bold tracking-wider text-amber-200 print:text-indigo-900">
                    {progressionTrajectory}
                  </span>
                </div>
              )}

              {/* Faculty Remark Box */}
              <div className="bg-indigo-950/60 p-4 rounded-xl backdrop-blur-sm border border-indigo-500/30 print:bg-slate-100 print:border-slate-300 print:text-slate-800">
                <div className="text-xs font-bold text-indigo-200 print:text-slate-700 mb-0.5">
                  Faculty Evaluation &amp; Mentor Remarks:
                </div>
                <div className="text-xs italic text-indigo-100 print:text-slate-800">
                  {studentReportCard.overallAverage >= 85
                    ? '"Exceptional conceptual problem-solving skills and rigorous calculation accuracy. Maintain this momentum for upcoming board examinations."'
                    : studentReportCard.overallAverage >= 65
                    ? '"Good understanding of core theorems and algebraic equations. Recommended to practice more multi-step geometric proofs and timed mock sets."'
                    : '"Foundational concepts require daily scheduled revision. Please attend remedial clearing sessions and submit all assigned homework."'}
                </div>
              </div>
            </div>
          </div>

          {/* Individual Assessment Cards Grid (User Recommended Design) */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Published Assessment Report Cards</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studentReportCard.examRecords.map((record, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs p-5 flex flex-col justify-between space-y-4 hover:border-indigo-300 dark:hover:border-indigo-800 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Report Card #{idx + 1}</span>
                      </div>
                      <Badge variant="emerald" size="sm">
                        Published • {record.examDate}
                      </Badge>
                    </div>

                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {record.examTitle}
                    </h4>

                    {/* Big Score Display */}
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                          Score Achieved
                        </span>
                        <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
                          {record.marksObtained}{' '}
                          <span className="text-sm font-normal text-slate-400">/ {record.maxMarks}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            record.percentage >= 75
                              ? 'emerald'
                              : record.percentage >= 50
                              ? 'amber'
                              : 'rose'
                          }
                          size="md"
                          className="text-sm font-black font-mono px-3 py-1"
                        >
                          Grade {record.grade}
                        </Badge>
                      </div>
                    </div>

                    {/* Visual Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span>Accuracy &amp; Completion</span>
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">
                          {Math.round(record.percentage)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            record.percentage >= 75
                              ? 'bg-emerald-500'
                              : record.percentage >= 50
                              ? 'bg-indigo-600'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, record.percentage))}%` }}
                        />
                      </div>
                    </div>

                    {/* Detailed Metric Rows */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div className="p-2 rounded-lg bg-slate-50/50 dark:bg-slate-850">
                        <span className="text-slate-400 block text-[10px]">Marks Obtained</span>
                        <strong className="font-mono text-slate-800 dark:text-slate-200">
                          {record.marksObtained}
                        </strong>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50/50 dark:bg-slate-850">
                        <span className="text-slate-400 block text-[10px]">Maximum Marks</span>
                        <strong className="font-mono text-slate-800 dark:text-slate-200">
                          {record.maxMarks}
                        </strong>
                      </div>
                    </div>

                    {/* Rank, Percentile & Remark */}
                    <div className="text-xs space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {record.rank && (
                          <div className="font-bold text-indigo-600 dark:text-indigo-400">
                            🏆 Batch Rank: #{record.rank}
                          </div>
                        )}
                        {typeof record.percentile === 'number' && (
                          <div className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono text-[11px] font-bold border border-purple-200 dark:border-purple-800">
                            📊 {record.percentile} Percentile
                          </div>
                        )}
                        {typeof record.gradePoint === 'number' && (
                          <div className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-mono text-[11px] font-bold border border-amber-200 dark:border-amber-800">
                            GP: {record.gradePoint}/10
                          </div>
                        )}
                      </div>
                      {record.remarks && (
                        <p className="text-[11px] text-slate-500 italic">
                          "{record.remarks}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handlePrint}
                      className="text-xs"
                    >
                      <Printer className="w-3 h-3 mr-1" /> View / Print Card
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Trend Graph (Recharts) */}
          {chartData.length > 1 && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 print:hidden">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Examination Score Progression (%)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tracking your test marks percentage across chronological assessments
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
                    My Score (%)
                  </span>
                </div>
              </div>

              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="p-3 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
                              <p className="font-bold text-indigo-300">{data.fullName}</p>
                              <p className="text-slate-300">
                                Date: {data.date}
                              </p>
                              <p className="font-semibold text-emerald-400">
                                Marks: {data.score} / {data.max} ({data.percentage}%)
                              </p>
                              <p className="text-slate-400">
                                Grade: {data.grade}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <ReferenceLine y={40} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'Pass (40%)', fill: '#f43f5e', fontSize: 10 }} />
                    <ReferenceLine y={75} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Distinction (75%)', fill: '#10b981', fontSize: 10 }} />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      stroke="#4f46e5"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#scoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Printable Signature Section */}
          <div className="hidden print:grid grid-cols-2 gap-12 pt-16 mt-12 border-t border-slate-300">
            <div className="text-center">
              <div className="border-t border-slate-400 w-48 mx-auto mb-2"></div>
              <p className="text-xs font-bold text-slate-800">Faculty Signature</p>
              <p className="text-[10px] text-slate-500">Mathematics Education Center</p>
            </div>
            <div className="text-center">
              <div className="border-t border-slate-400 w-48 mx-auto mb-2"></div>
              <p className="text-xs font-bold text-slate-800">Parent / Guardian Signature</p>
              <p className="text-[10px] text-slate-500">Date: ____________________</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
