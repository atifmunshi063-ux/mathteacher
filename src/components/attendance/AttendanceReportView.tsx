/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  FileText,
  Download,
  Printer,
  AlertTriangle,
  TrendingUp,
  Users,
  CheckCircle2,
  Calendar,
  Filter,
  Search,
  Sliders,
  Award,
} from 'lucide-react';
import { useAttendance } from '../../attendance/useAttendance';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface AttendanceReportViewProps {
  onSelectStudent?: (studentId: string) => void;
  onPrintPreview?: () => void;
}

export const AttendanceReportView: React.FC<AttendanceReportViewProps> = ({
  onSelectStudent,
  onPrintPreview,
}) => {
  const {
    sessions,
    settings,
    updateSettings,
    getLowAttendanceStudents,
    getStudentSummary,
    exportCSV,
  } = useAttendance();
  const { batches, classes } = useTeaching();
  const { students } = useStudents();

  // Filters
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customThreshold, setCustomThreshold] = useState<number>(
    settings.lowAttendanceThreshold || 75
  );

  // Active students
  const activeStudents = useMemo(() => {
    return students.filter((s) => s.status === 'active');
  }, [students]);

  // Per-student attendance calculation
  const studentReports = useMemo(() => {
    return activeStudents.map((std) => {
      const summary = getStudentSummary(std.id);
      const batch = batches.find((b) => b.id === std.batchId);
      return {
        student: std,
        batchName: batch ? batch.name : 'Unknown Batch',
        className: batch ? batch.className : 'Class 10',
        summary,
      };
    });
  }, [activeStudents, getStudentSummary, batches]);

  // Filtered student reports
  const filteredReports = useMemo(() => {
    return studentReports.filter((item) => {
      const matchBatch =
        selectedBatchId === 'all' || item.student.batchId === selectedBatchId;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.student.name.toLowerCase().includes(q) ||
        item.student.rollNumber.toLowerCase().includes(q) ||
        item.student.studentId.toLowerCase().includes(q);

      return matchBatch && matchSearch;
    });
  }, [studentReports, selectedBatchId, searchQuery]);

  // Students below low attendance threshold
  const lowAttendanceList = useMemo(() => {
    return studentReports
      .filter(
        (item) => {
          const batch = batches.find((b) => b.id === item.student.batchId);
          const threshold = batch?.attendanceRules?.enabled 
            ? batch.attendanceRules.minimumPercentage 
            : customThreshold;
          
          return item.summary.totalSessions >= 2 &&
            item.summary.attendancePercentage < threshold;
        }
      )
      .sort((a, b) => a.summary.attendancePercentage - b.summary.attendancePercentage);
  }, [studentReports, customThreshold]);

  // Batch analytics comparison
  const batchAnalytics = useMemo(() => {
    return batches.map((b) => {
      const enrolled = studentReports.filter((item) => item.student.batchId === b.id);
      const withSessions = enrolled.filter((i) => i.summary.totalSessions > 0);
      const avgRate =
        withSessions.length > 0
          ? Math.round(
              (withSessions.reduce(
                (acc, curr) => acc + curr.summary.attendancePercentage,
                0
              ) /
                withSessions.length) *
                10
            ) / 10
          : 0;

      const threshold = b.attendanceRules?.enabled 
        ? b.attendanceRules.minimumPercentage 
        : customThreshold;

      const lowCount = enrolled.filter(
        (i) =>
          i.summary.totalSessions >= 2 &&
          i.summary.attendancePercentage < threshold
      ).length;

      return {
        batch: b,
        enrolledCount: enrolled.length,
        avgRate,
        lowCount,
      };
    });
  }, [batches, studentReports, customThreshold]);

  // Overall statistics
  const overallStats = useMemo(() => {
    const totalSessionsConducted = sessions.length;
    let totalPresent = 0;
    let totalPossible = 0;

    sessions.forEach((s) => {
      totalPossible += s.totalStudents;
      totalPresent += s.presentCount + s.lateCount;
    });

    const averageRate =
      totalPossible > 0 ? Math.round((totalPresent / totalPossible) * 1000) / 10 : 0;

    return {
      totalSessionsConducted,
      averageRate,
      lowAttendanceCount: lowAttendanceList.length,
      totalActiveStudents: activeStudents.length,
    };
  }, [sessions, lowAttendanceList, activeStudents]);

  // Export full detailed report CSV
  const handleExportFullCSV = () => {
    exportCSV(sessions);
  };

  const handlePrint = () => {
    if (onPrintPreview) {
      onPrintPreview();
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Export Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Monthly Attendance Analytics (September 2026)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aggregated attendance reports, student retention compliance, and batch performance metrics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs"
            title="Print Attendance Report"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Report
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportFullCSV}
            className="text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Full CSV
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Classes */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Classes Conducted
          </span>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
            {overallStats.totalSessionsConducted}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">September 2026 Academic Term</p>
        </div>

        {/* Overall Average */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Average Attendance
          </span>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {overallStats.averageRate}%
          </p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Above institutional target (85%)
          </p>
        </div>

        {/* Low Attendance Alert */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-xs bg-rose-50/20 dark:bg-rose-950/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
              Below {customThreshold}% Threshold
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
            {overallStats.lowAttendanceCount} Students
          </p>
          <p className="text-[11px] text-rose-600/80 mt-1">Require academic notice</p>
        </div>

        {/* Active Enrolled Students */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Active Students
          </span>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {overallStats.totalActiveStudents}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Across 6 mathematics cohorts</p>
        </div>
      </div>

      {/* Low Attendance Notice Banner (Requirement 20) */}
      {lowAttendanceList.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/80 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Low Attendance Alert ({lowAttendanceList.length} Students Below {customThreshold}%)
              </h3>
            </div>

            {/* Threshold Adjuster */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-rose-800 dark:text-rose-300 font-medium">
                Threshold:
              </span>
              <input
                type="number"
                min={50}
                max={90}
                value={customThreshold}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) || 75;
                  setCustomThreshold(val);
                  updateSettings({ lowAttendanceThreshold: val });
                }}
                className="w-14 px-2 py-0.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 text-xs font-bold text-center text-rose-900 dark:text-rose-100"
              />
              <span className="text-rose-800 dark:text-rose-300">%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {lowAttendanceList.map((item) => (
              <div
                key={item.student.id}
                onClick={() => onSelectStudent && onSelectStudent(item.student.id)}
                className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/70 hover:shadow-xs cursor-pointer transition-all flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span>{item.student.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      #{item.student.rollNumber}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">{item.batchName}</div>
                  <div className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold mt-0.5">
                    {item.summary.absentCount} absences in {item.summary.totalSessions} sessions
                  </div>
                </div>

                <div className="text-right">
                  <Badge variant="rose" size="sm" className="font-bold text-xs">
                    {item.summary.attendancePercentage}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Batch-by-Batch Overview Cards (Requirement 21) */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Batch-wise Attendance Performance
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {batchAnalytics.map((bItem) => (
            <div
              key={bItem.batch.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">
                    {bItem.batch.className}
                  </h4>
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                    {bItem.batch.name}
                  </p>
                </div>
                <Badge
                  variant={bItem.avgRate >= 85 ? 'emerald' : bItem.avgRate >= 75 ? 'amber' : 'rose'}
                  size="sm"
                  className="font-bold text-xs"
                >
                  {bItem.avgRate}%
                </Badge>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Enrolled: <strong>{bItem.enrolledCount}</strong> students</span>
                {bItem.lowCount > 0 ? (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {bItem.lowCount} below {customThreshold}%
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    All compliant
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Comprehensive Student Breakdown Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-4 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Student Attendance Roster & Percentages
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            {/* Batch Filter Dropdown */}
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.className} — {b.name}
                </option>
              ))}
            </select>

            {/* Student Search */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search student or roll..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto -mx-4">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-y border-slate-100 dark:border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4 w-14 text-center">Roll</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-3 text-center">Classes</th>
                <th className="py-3 px-3 text-center">Present</th>
                <th className="py-3 px-3 text-center">Absent</th>
                <th className="py-3 px-3 text-center">Late</th>
                <th className="py-3 px-3 text-center">Excused</th>
                <th className="py-3 px-4 text-center">Attendance %</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No students found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredReports.map((item) => {
                  const s = item.summary;
                  const batch = batches.find((b) => b.id === item.student.batchId);
                  const threshold = batch?.attendanceRules?.enabled 
                    ? batch.attendanceRules.minimumPercentage 
                    : customThreshold;
                  
                  const isLow = s.totalSessions >= 2 && s.attendancePercentage < threshold;

                  return (
                    <tr
                      key={item.student.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      onClick={() => onSelectStudent && onSelectStudent(item.student.id)}
                    >
                      {/* Roll */}
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-600 dark:text-slate-400">
                        {item.student.rollNumber}
                      </td>

                      {/* Student Info */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {item.student.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {item.student.studentId}
                        </div>
                      </td>

                      {/* Batch */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.className}
                        </div>
                        <div className="text-[11px] text-indigo-600 dark:text-indigo-400">
                          {item.batchName}
                        </div>
                      </td>

                      {/* Total Classes */}
                      <td className="py-3 px-3 text-center font-bold">
                        {s.totalSessions}
                      </td>

                      {/* Present */}
                      <td className="py-3 px-3 text-center font-bold text-emerald-600">
                        {s.presentCount}
                      </td>

                      {/* Absent */}
                      <td className="py-3 px-3 text-center font-bold text-rose-600">
                        {s.absentCount}
                      </td>

                      {/* Late */}
                      <td className="py-3 px-3 text-center font-bold text-amber-600">
                        {s.lateCount}
                      </td>

                      {/* Excused */}
                      <td className="py-3 px-3 text-center font-bold text-blue-600">
                        {s.excusedCount}
                      </td>

                      {/* Percentage */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`font-black text-xs ${
                              isLow
                                ? 'text-rose-600 dark:text-rose-400'
                                : s.attendancePercentage >= 85
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {s.attendancePercentage}%
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-right">
                        {isLow ? (
                          <Badge variant="rose" size="sm" className="font-bold text-[10px]">
                            ⚠️ Low Attendance
                          </Badge>
                        ) : (
                          <Badge variant="emerald" size="sm" className="font-bold text-[10px]">
                            Regular
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
