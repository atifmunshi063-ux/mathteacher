/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  BarChart2,
  Calendar,
  BookOpen,
  Award,
  ChevronRight,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { useStudentContext } from './StudentContext';
import { useAttendance } from '../attendance/useAttendance';
import { useHomework } from '../homework/useHomework';
import { getStudentReportCard } from '../results/resultService';
import { Badge } from '../components/common/Badge';

interface StudentInteractiveProgressWidgetProps {
  onNavigateTab: (tab: string) => void;
}

export const StudentInteractiveProgressWidget: React.FC<StudentInteractiveProgressWidgetProps> = ({
  onNavigateTab,
}) => {
  const { activeStudent } = useStudentContext();
  const { getStudentSummary } = useAttendance();
  const { allAssignments } = useHomework();

  const [activeChartTab, setActiveChartTab] = useState<'exams' | 'attendance' | 'homework'>('exams');

  const reportCard = useMemo(() => {
    if (!activeStudent?.id) return null;
    return getStudentReportCard(activeStudent.id);
  }, [activeStudent?.id]);

  const attendanceSummary = useMemo(() => {
    if (!activeStudent?.id) return null;
    return getStudentSummary(activeStudent.id);
  }, [activeStudent?.id, getStudentSummary]);

  // Exam Score progression data
  const examProgressionData = useMemo(() => {
    if (!reportCard?.examRecords || reportCard.examRecords.length === 0) return [];
    return reportCard.examRecords.map((r, idx) => ({
      name: r.examTitle.length > 14 ? r.examTitle.slice(0, 12) + '...' : r.examTitle,
      fullName: r.examTitle,
      date: r.examDate,
      score: r.marksObtained,
      maxMarks: r.maxMarks,
      percentage: Math.round(r.percentage),
      grade: r.grade,
      rank: r.rank,
      remarks: r.remarks,
      index: `Test ${idx + 1}`,
    }));
  }, [reportCard]);

  // Attendance monthly simulation or records
  const attendanceMonthlyData = useMemo(() => {
    const rate = attendanceSummary?.attendancePercentage || 85;
    return [
      { month: 'Jun', percentage: Math.max(60, rate - 8) },
      { month: 'Jul', percentage: Math.max(65, rate - 4) },
      { month: 'Aug', percentage: Math.min(100, rate + 2) },
      { month: 'Sep', percentage: rate },
    ];
  }, [attendanceSummary]);

  // Homework breakdown
  const homeworkSummary = useMemo(() => {
    if (!activeStudent) return { done: 0, pending: 0, rate: 0 };
    const relevant = allAssignments.filter((a) => {
      const matchClass = a.className?.includes(activeStudent.className);
      const matchBatch = !a.batchId || a.batchId === activeStudent.batchId;
      return matchClass && matchBatch && a.status !== 'Archived';
    });
    const done = relevant.filter((a) => {
      const sub = a.studentSubmissions?.[activeStudent.id];
      return sub && sub.status === 'Checked';
    }).length;
    const pending = relevant.length - done;
    const rate = relevant.length > 0 ? Math.round((done / relevant.length) * 100) : 0;
    return { done, pending, total: relevant.length, rate };
  }, [allAssignments, activeStudent]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-4">
      {/* Header and Chart Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Interactive Academic Progress Hub
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Hover over chart data points to view granular exam breakdown and trends.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            onClick={() => setActiveChartTab('exams')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeChartTab === 'exams'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Exam Scores
          </button>
          <button
            onClick={() => setActiveChartTab('attendance')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeChartTab === 'attendance'
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Attendance
          </button>
          <button
            onClick={() => setActiveChartTab('homework')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeChartTab === 'homework'
                ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            Homework
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-64 w-full pt-2">
        {/* Exams Area Chart */}
        {activeChartTab === 'exams' && (
          <>
            {examProgressionData.length < 2 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
                <Award className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                <p className="font-semibold text-slate-600 dark:text-slate-300">
                  Multiple examination results needed for progression line
                </p>
                <p className="text-[11px] mt-0.5">
                  Complete your upcoming batch tests to see your percentage curve develop over time.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={examProgressionData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="widgetScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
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
                            <p className="text-slate-300">Date: {data.date}</p>
                            <p className="font-semibold text-emerald-400">
                              Score: {data.score} / {data.maxMarks} ({data.percentage}%)
                            </p>
                            <p className="text-slate-400">Grade: {data.grade}</p>
                            {data.rank && (
                              <p className="text-amber-400 font-bold">Class Rank: #{data.rank}</p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine
                    y={40}
                    stroke="#f43f5e"
                    strokeDasharray="3 3"
                    label={{ value: 'Pass (40%)', fill: '#f43f5e', fontSize: 10 }}
                  />
                  <ReferenceLine
                    y={75}
                    stroke="#10b981"
                    strokeDasharray="3 3"
                    label={{ value: 'Distinction (75%)', fill: '#10b981', fontSize: 10 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#6366f1"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#widgetScoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </>
        )}

        {/* Attendance Bar Chart */}
        {activeChartTab === 'attendance' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={attendanceMonthlyData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
              <XAxis
                dataKey="month"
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
                        <p className="font-bold text-emerald-300">{data.month} Attendance</p>
                        <p className="font-semibold text-white">Rate: {data.percentage}%</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine
                y={75}
                stroke="#10b981"
                strokeDasharray="3 3"
                label={{ value: 'Target (75%)', fill: '#10b981', fontSize: 10 }}
              />
              <Bar dataKey="percentage" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* Homework Stats */}
        {activeChartTab === 'homework' && (
          <div className="h-full flex flex-col justify-center space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {homeworkSummary.done}
                </span>
                <span className="block text-[11px] text-slate-500 font-bold mt-0.5">
                  Checked & Done
                </span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                  {homeworkSummary.pending}
                </span>
                <span className="block text-[11px] text-slate-500 font-bold mt-0.5">
                  Pending Task
                </span>
              </div>

              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                  {homeworkSummary.rate}%
                </span>
                <span className="block text-[11px] text-slate-500 font-bold mt-0.5">
                  Completion Rate
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                Keep your homework completion above 85% for top term marks.
              </span>
              <button
                onClick={() => onNavigateTab('homework')}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer bg-transparent border-0"
              >
                Submit Solutions →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Link */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <span className="text-slate-400 font-mono text-[11px]">
          Overall Academic Average: {reportCard?.overallAverage ? `${reportCard.overallAverage}%` : '—'}
        </span>
        <button
          onClick={() => onNavigateTab('report-card')}
          className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer bg-transparent border-0"
        >
          <span>Open Full Report Card & Remarks</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
