/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, Legend, ReferenceLine,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Users, Trophy, AlertTriangle, Star,
  BookOpen, ChevronDown, Search, BarChart2, Activity, Target, Award,
  Minus, ArrowUp, ArrowDown,
} from 'lucide-react';
import { getAllStudents } from '../../students/service';
import { getAllResultLedgers, getStudentReportCard } from '../../results/resultService';
import { Student } from '../../students/types';
import { ExamResultLedger } from '../../results/types';

/* ─────────────────────────────────────── helpers ─────────────────────────── */

const GRADE_COLORS: Record<string, string> = {
  'A1': '#10b981',
  'A2': '#34d399',
  'B1': '#6366f1',
  'B2': '#818cf8',
  'C1': '#f59e0b',
  'C2': '#fbbf24',
  'D':  '#f97316',
  'E (Needs Improvement)': '#ef4444',
};

const CHART_COLORS = ['#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

function gradeColor(grade: string) {
  return GRADE_COLORS[grade] ?? '#64748b';
}

function pctClass(pct: number) {
  if (pct >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (pct >= 60) return 'text-indigo-600 dark:text-indigo-400';
  if (pct >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-rose-600 dark:text-rose-400';
}

function TrendBadge({ value }: { value: number }) {
  if (value === 0) return <Minus className="w-3 h-3 text-slate-400 inline" />;
  if (value > 0) return (
    <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
      <ArrowUp className="w-3 h-3" /> +{value.toFixed(1)}%
    </span>
  );
  return (
    <span className="inline-flex items-center gap-0.5 text-rose-500 dark:text-rose-400 text-xs font-semibold">
      <ArrowDown className="w-3 h-3" /> {value.toFixed(1)}%
    </span>
  );
}

/* ─────────────────────────── Custom Tooltip ──────────────────────────────── */
const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl px-3 py-2.5 text-xs">
      <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
          <span className="font-bold" style={{ color: p.color }}>{p.value}{p.name?.includes('%') ? '' : ''}</span>
        </div>
      ))}
    </div>
  );
};

/* ─────────────────────── STAT MINI CARD ──────────────────────────────────── */
function MiniStatCard({
  label, value, sub, icon: Icon, color,
}: {
  label: string; value: string | number; sub?: string; icon: React.ElementType; color: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 p-4`}>
      <div className={`absolute top-0 right-0 w-20 h-20 rounded-full opacity-10 -translate-y-4 translate-x-4`}
        style={{ background: color }} />
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</span>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${color}22` }}>
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>}
    </div>
  );
}

/* ──────────────────────── MAIN COMPONENT ─────────────────────────────────── */
export const StudentPerformanceAnalyticsView: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [ledgers, setLedgers] = useState<ExamResultLedger[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('__all__');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [chartMode, setChartMode] = useState<'bar' | 'line' | 'radar'>('bar');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const s = getAllStudents().filter(st => st.status === 'active');
    setStudents(s);
    setLedgers(getAllResultLedgers());
  }, []);

  /* ─── Class list ─── */
  const classList = useMemo(() => {
    const classes = new Set(students.map(s => s.className));
    return ['all', ...Array.from(classes).sort()];
  }, [students]);

  /* ─── Filtered students ─── */
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchClass = selectedClass === 'all' || s.className === selectedClass;
      const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.rollNumber.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClass && matchSearch;
    });
  }, [students, selectedClass, searchQuery]);

  /* ─── Selected student obj ─── */
  const selectedStudent = useMemo(() => {
    if (selectedStudentId === '__all__') return null;
    return students.find(s => s.id === selectedStudentId) ?? null;
  }, [selectedStudentId, students]);

  /* ─── Report card for selected student ─── */
  const reportCard = useMemo(() => {
    if (!selectedStudent) return null;
    return getStudentReportCard(selectedStudent.id);
  }, [selectedStudent]);

  /* ─── Exam-wise progress data for selected student ─── */
  const examProgressData = useMemo(() => {
    if (!reportCard) return [];
    return reportCard.examRecords.map((rec, idx) => ({
      name: rec.examTitle.length > 18 ? rec.examTitle.slice(0, 18) + '…' : rec.examTitle,
      fullName: rec.examTitle,
      date: rec.examDate,
      marks: rec.marksObtained,
      maxMarks: rec.maxMarks,
      pct: rec.percentage,
      grade: rec.grade,
      rank: rec.rank,
      index: idx + 1,
    }));
  }, [reportCard]);

  /* ─── Trend: +/- from previous exam ─── */
  const trendDelta = useMemo(() => {
    if (examProgressData.length < 2) return 0;
    const last = examProgressData[examProgressData.length - 1].pct;
    const prev = examProgressData[examProgressData.length - 2].pct;
    return Math.round((last - prev) * 10) / 10;
  }, [examProgressData]);

  /* ─── Class-wide overview (all ledgers) ─── */
  const classOverview = useMemo(() => {
    const allScores: number[] = [];
    const ledgerStats = ledgers.map(l => {
      const scores = Object.values(l.scores).filter(s => s.attendanceStatus === 'Present');
      const values = scores.map(s => s.percentage);
      allScores.push(...values);
      return {
        exam: l.examTitle.length > 22 ? l.examTitle.slice(0, 22) + '…' : l.examTitle,
        avg: l.classAverage,
        highest: l.highestScore,
        lowest: l.lowestScore,
        passRate: l.passPercentage,
      };
    });

    const overallAvg = allScores.length > 0
      ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length * 10) / 10
      : 0;

    return { ledgerStats, overallAvg };
  }, [ledgers]);

  /* ─── Weak / Strong topic analysis ─── */
  const topicAnalysis = useMemo(() => {
    if (!reportCard || reportCard.examRecords.length === 0) return { weak: [], strong: [] };
    const sorted = [...reportCard.examRecords].sort((a, b) => a.percentage - b.percentage);
    const weak = sorted.slice(0, Math.min(3, Math.ceil(sorted.length / 2)));
    const strong = sorted.slice(-Math.min(3, Math.ceil(sorted.length / 2))).reverse();
    return { weak, strong };
  }, [reportCard]);

  /* ─── Grade distribution radar data ─── */
  const radarData = useMemo(() => {
    if (!reportCard) return [];
    const buckets: Record<string, number> = { 'A1-A2': 0, 'B1-B2': 0, 'C1-C2': 0, 'D': 0, 'Needs Imp.': 0 };
    reportCard.examRecords.forEach(r => {
      if (r.grade === 'A1' || r.grade === 'A2') buckets['A1-A2']++;
      else if (r.grade === 'B1' || r.grade === 'B2') buckets['B1-B2']++;
      else if (r.grade === 'C1' || r.grade === 'C2') buckets['C1-C2']++;
      else if (r.grade === 'D') buckets['D']++;
      else buckets['Needs Imp.']++;
    });
    return Object.entries(buckets).map(([subject, count]) => ({ subject, count, fullMark: reportCard.examRecords.length || 10 }));
  }, [reportCard]);

  /* ─── Grade pie data ─── */
  const gradePieData = useMemo(() => {
    if (selectedStudentId !== '__all__') return [];
    const gradeMap: Record<string, number> = {};
    ledgers.forEach(l => {
      Object.values(l.scores).forEach(sc => {
        gradeMap[sc.grade] = (gradeMap[sc.grade] ?? 0) + 1;
      });
    });
    return Object.entries(gradeMap).map(([grade, count]) => ({ grade, count }));
  }, [ledgers, selectedStudentId]);

  /* ─── Empty state ─── */
  const hasNoData = selectedStudentId !== '__all__' && examProgressData.length === 0;

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/80">
              Performance Analytics
            </span>
            <span className="text-xs text-slate-400">Student-wise deep analysis</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            Student Performance Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exam-wise progress, chapter performance, weak/strong topic identification & trend analysis
          </p>
        </div>

        {/* Chart mode toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 gap-1">
          {([['bar', BarChart2], ['line', TrendingUp], ['radar', Target]] as const).map(([mode, Icon]) => (
            <button
              key={mode}
              onClick={() => setChartMode(mode as any)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                chartMode === mode
                  ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline capitalize">{mode}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Class filter */}
        <select
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          {classList.map(c => (
            <option key={c} value={c}>{c === 'all' ? '📚 All Classes' : c}</option>
          ))}
        </select>

        {/* Student search + select */}
        <div className="relative flex-1 max-w-sm">
          <div
            onClick={() => setIsDropdownOpen(d => !d)}
            className="cursor-pointer flex items-center justify-between px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400" />
              <span>
                {selectedStudentId === '__all__'
                  ? 'Class Overview (All Students)'
                  : selectedStudent?.name ?? 'Select Student'}
              </span>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </div>
          {isDropdownOpen && (
            <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden">
              <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search student…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none flex-1"
                    autoFocus
                  />
                </div>
              </div>
              <div className="max-h-56 overflow-y-auto">
                <button
                  onClick={() => { setSelectedStudentId('__all__'); setIsDropdownOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-violet-50 dark:hover:bg-violet-950/40 flex items-center gap-2 ${selectedStudentId === '__all__' ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 font-semibold' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  Class Overview (All Students)
                </button>
                {filteredStudents.map(s => (
                  <button
                    key={s.id}
                    onClick={() => { setSelectedStudentId(s.id); setIsDropdownOpen(false); }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-violet-50 dark:hover:bg-violet-950/40 ${selectedStudentId === s.id ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 font-semibold' : 'text-slate-700 dark:text-slate-200'}`}
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="ml-2 text-xs text-slate-400">{s.rollNumber} · {s.className}</span>
                  </button>
                ))}
                {filteredStudents.length === 0 && (
                  <p className="px-4 py-3 text-xs text-slate-400 text-center">No students found</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── CLASS OVERVIEW MODE ── */}
      {selectedStudentId === '__all__' && (
        <div className="space-y-6">
          {/* Stats Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MiniStatCard label="Total Exams" value={ledgers.length} sub="Result ledgers" icon={BookOpen} color="#6366f1" />
            <MiniStatCard label="Class Average" value={`${classOverview.overallAvg}%`} sub="Across all exams" icon={TrendingUp} color="#14b8a6" />
            <MiniStatCard label="Active Students" value={students.length} sub="Currently enrolled" icon={Users} color="#f59e0b" />
            <MiniStatCard label="Total Results" value={ledgers.reduce((a, l) => a + Object.keys(l.scores).length, 0)} sub="Score entries" icon={Award} color="#ec4899" />
          </div>

          {/* Class Exam Performance Chart */}
          {classOverview.ledgerStats.length > 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-violet-500" />
                Exam-wise Class Performance
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={classOverview.ledgerStats} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                  <XAxis dataKey="exam" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} unit="%" />
                  <Tooltip content={<CustomBarTooltip />} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="avg" name="Class Avg %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="highest" name="Highest %" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lowest" name="Lowest %" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <ReferenceLine y={33} stroke="#ef4444" strokeDasharray="4 3" label={{ value: 'Pass Line', fontSize: 9, fill: '#ef4444' }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState />
          )}

          {/* Grade Distribution */}
          {gradePieData.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                Overall Grade Distribution
              </h3>
              <div className="flex flex-wrap gap-3">
                {gradePieData.map(({ grade, count }) => (
                  <div key={grade} className="flex items-center gap-2 rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: gradeColor(grade) }} />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{grade}</span>
                    <span className="text-xs text-slate-400">{count} students</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── INDIVIDUAL STUDENT MODE ── */}
      {selectedStudentId !== '__all__' && reportCard && (
        <div className="space-y-6">
          {/* Student Header Card */}
          <div className="rounded-2xl border border-violet-200/60 dark:border-violet-800/40 bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/30 dark:to-indigo-950/30 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg flex-shrink-0">
              {reportCard.studentName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{reportCard.studentName}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: `${gradeColor(reportCard.overallGrade)}22`, color: gradeColor(reportCard.overallGrade) }}>
                  Overall {reportCard.overallGrade}
                </span>
                <TrendBadge value={trendDelta} />
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>Roll: <b className="text-slate-700 dark:text-slate-300">{reportCard.rollNumber}</b></span>
                <span>Class: <b className="text-slate-700 dark:text-slate-300">{reportCard.className}</b></span>
                <span>Batch: <b className="text-slate-700 dark:text-slate-300">{reportCard.batchName}</b></span>
                <span>GPA: <b className="text-slate-700 dark:text-slate-300">{reportCard.gpa}</b></span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className={`text-3xl font-black ${pctClass(reportCard.overallAverage)}`}>
                {reportCard.overallAverage}%
              </div>
              <p className="text-xs text-slate-400">{reportCard.totalExamsAttempted} exams taken</p>
            </div>
          </div>

          {/* Mini Stats */}
          {examProgressData.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MiniStatCard
                label="Overall Average"
                value={`${reportCard.overallAverage}%`}
                sub={`Grade ${reportCard.overallGrade}`}
                icon={TrendingUp}
                color="#6366f1"
              />
              <MiniStatCard
                label="Highest Score"
                value={`${Math.max(...examProgressData.map(d => d.pct))}%`}
                sub={examProgressData.reduce((b, d) => d.pct > b.pct ? d : b, examProgressData[0])?.fullName?.slice(0, 20)}
                icon={Trophy}
                color="#10b981"
              />
              <MiniStatCard
                label="Lowest Score"
                value={`${Math.min(...examProgressData.map(d => d.pct))}%`}
                sub="Needs improvement"
                icon={AlertTriangle}
                color="#f59e0b"
              />
              <MiniStatCard
                label="Total Exams"
                value={reportCard.totalExamsAttempted}
                sub={`GPA: ${reportCard.gpa}`}
                icon={BookOpen}
                color="#ec4899"
              />
            </div>
          )}

          {/* Progress Chart */}
          {examProgressData.length > 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                {chartMode === 'bar' ? <BarChart2 className="w-4 h-4 text-violet-500" /> :
                  chartMode === 'line' ? <TrendingUp className="w-4 h-4 text-violet-500" /> :
                    <Target className="w-4 h-4 text-violet-500" />}
                Exam-wise Performance Progress
              </h3>

              {chartMode === 'bar' && (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={examProgressData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} unit="%" />
                    <Tooltip content={<CustomBarTooltip />} />
                    <ReferenceLine y={reportCard.overallAverage} stroke="#6366f1" strokeDasharray="5 3"
                      label={{ value: 'Avg', fontSize: 9, fill: '#6366f1' }} />
                    <ReferenceLine y={33} stroke="#ef4444" strokeDasharray="4 3"
                      label={{ value: 'Pass', fontSize: 9, fill: '#ef4444' }} />
                    <Bar dataKey="pct" name="Score %" radius={[6, 6, 0, 0]}>
                      {examProgressData.map((entry, i) => (
                        <Cell key={i} fill={gradeColor(entry.grade)} fillOpacity={0.85} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}

              {chartMode === 'line' && (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={examProgressData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} unit="%" />
                    <Tooltip content={<CustomBarTooltip />} />
                    <ReferenceLine y={reportCard.overallAverage} stroke="#6366f1" strokeDasharray="5 3" />
                    <ReferenceLine y={33} stroke="#ef4444" strokeDasharray="4 3" />
                    <Line type="monotone" dataKey="pct" name="Score %" stroke="#6366f1" strokeWidth={2.5}
                      dot={{ fill: '#6366f1', r: 4, strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 6, fill: '#6366f1' }} />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {chartMode === 'radar' && radarData.length > 0 && (
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e2e8f0" className="dark:opacity-20" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                    <Radar name="Count" dataKey="count" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
          ) : null}

          {/* Exam Detail Table */}
          {examProgressData.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Exam Results Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-900/50">
                    <tr>
                      {['#', 'Exam', 'Date', 'Marks', 'Percentage', 'Grade', 'Rank'].map(h => (
                        <th key={h} className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {examProgressData.map((row, i) => {
                      const prev = i > 0 ? examProgressData[i - 1].pct : null;
                      const delta = prev !== null ? row.pct - prev : 0;
                      return (
                        <tr key={i} className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-colors">
                          <td className="px-4 py-3 text-xs text-slate-400">{row.index}</td>
                          <td className="px-4 py-3 max-w-[180px]">
                            <p className="font-medium text-slate-700 dark:text-slate-200 truncate">{row.fullName}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{row.date}</td>
                          <td className="px-4 py-3 text-xs font-mono text-slate-700 dark:text-slate-300">
                            {row.marks}/{row.maxMarks}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${row.pct}%`, background: gradeColor(row.grade) }} />
                              </div>
                              <span className={`text-xs font-bold ${pctClass(row.pct)}`}>{row.pct}%</span>
                              {i > 0 && <TrendBadge value={delta} />}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold"
                              style={{ background: `${gradeColor(row.grade)}20`, color: gradeColor(row.grade) }}>
                              {row.grade}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {row.rank ? `#${row.rank}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Weak / Strong Topics */}
          {(topicAnalysis.weak.length > 0 || topicAnalysis.strong.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-4">
              {/* Weak Topics */}
              <div className="rounded-2xl border border-rose-200/60 dark:border-rose-800/40 bg-rose-50/50 dark:bg-rose-950/20 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-900/50 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-rose-700 dark:text-rose-300">Weak Areas</p>
                    <p className="text-xs text-rose-500/70 dark:text-rose-400/70">Needs focus & revision</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {topicAnalysis.weak.map((rec, i) => (
                    <div key={i} className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg px-3 py-2 shadow-sm">
                      <span className="text-xs text-slate-700 dark:text-slate-300 truncate max-w-[60%]">{rec.examTitle}</span>
                      <span className="text-xs font-bold text-rose-600 dark:text-rose-400">{rec.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strong Topics */}
              <div className="rounded-2xl border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
                    <Star className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Strong Areas</p>
                    <p className="text-xs text-emerald-500/70 dark:text-emerald-400/70">Keep it up!</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {topicAnalysis.strong.map((rec, i) => (
                    <div key={i} className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg px-3 py-2 shadow-sm">
                      <span className="text-xs text-slate-700 dark:text-slate-300 truncate max-w-[60%]">{rec.examTitle}</span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{rec.percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Empty state */}
          {hasNoData && <EmptyState />}
        </div>
      )}

      {/* ── No student selected ── */}
      {selectedStudentId !== '__all__' && !reportCard && !hasNoData && (
        <div className="text-center py-12 text-slate-400 text-sm">
          <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
          Loading student data…
        </div>
      )}
    </div>
  );
};

function EmptyState() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-16 flex flex-col items-center gap-3 text-slate-400">
      <BarChart2 className="w-12 h-12 opacity-30" />
      <p className="text-sm font-semibold">No result data available yet</p>
      <p className="text-xs opacity-70">Enter exam results in the Assignments & Marks section to see analytics here.</p>
    </div>
  );
}
