/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Send,
  CheckCircle2,
  Clock,
  Printer,
  Eye,
  Filter,
  Search,
  MessageCircle,
  FileSpreadsheet,
  AlertCircle,
  TrendingUp,
  Award,
  BookOpen,
  Calendar,
  X,
  Sparkles,
} from 'lucide-react';
import { useStudents } from '../../students/useStudents';
import { useTeaching } from '../../teaching/useTeaching';
import { getAllAttendanceRecords, getAllAttendanceSessions } from '../../attendance/attendanceService';
import { AssignmentService } from '../../homework/assignmentService';
import { getAllResultLedgers } from '../../results/resultService';
import { getStudentFeeProfiles } from '../../fees/feeService';
import { sendMonthlyReportCardWhatsApp } from '../../services/whatsappService';
import { Student } from '../../students/types';
import { Button } from '../common/Button';

// Default remarks suggestions
const PRESET_REMARKS = [
  'অঙ্কে নিয়মিত অনুশীলন ও সার্বিক মনোনিবেশ খুব ভালো। ধারাবাহিকতা বজায় রাখুক।',
  'ধারণা পরিষ্কার হচ্ছে, তবে দ্রুত হিসাব করতে গিয়ে ছোটখাটো ভুলের দিকে নজর দিতে হবে।',
  'ক্লাসে নিয়মিত উপস্থিতি ও সময়মতো হোমওয়ার্ক জমা দেওয়া অত্যন্ত জরুরি।',
  'মক টেস্ট ও চ্যাপ্টার রিভিশনে চমৎকার ফলাফল করছে। পরীক্ষার জন্য দারুণ প্রস্তুতি।',
  'পরিশ্রমী ছাত্র, নিয়মিত ডাউট জিজ্ঞাসা করলে ফলাফলে আরও উল্লেখযোগ্য উন্নতি আসবে।',
];

interface DispatchedRecord {
  sentAt: string;
  recipientPhone: string;
  month: string;
}

export const MonthlyReportCardDispatcher: React.FC = () => {
  const { students } = useStudents();
  const { batches } = useTeaching();

  // Selection states
  const currentMonthName = useMemo(() => {
    return new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
  }, []);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthName);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStudentForPreview, setSelectedStudentForPreview] = useState<Student | null>(null);

  // Remarks state per student: studentId -> remark string
  const [studentRemarks, setStudentRemarks] = useState<Record<string, string>>({});

  // Dispatched state tracking
  const [dispatchedMap, setDispatchedMap] = useState<Record<string, DispatchedRecord>>(() => {
    try {
      const saved = localStorage.getItem('mathteacher_monthly_reports_dispatched_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const saveDispatchRecord = (studentId: string, phone: string) => {
    const key = `${studentId}_${selectedMonth}`;
    const updated = {
      ...dispatchedMap,
      [key]: {
        sentAt: new Date().toISOString(),
        recipientPhone: phone,
        month: selectedMonth,
      },
    };
    setDispatchedMap(updated);
    try {
      localStorage.setItem('mathteacher_monthly_reports_dispatched_v1', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not save dispatch status to localStorage', err);
    }
  };

  // Month list for selection (last 6 months)
  const monthOptions = useMemo(() => {
    const list: string[] = [];
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      list.push(d.toLocaleString('en-US', { month: 'long', year: 'numeric' }));
    }
    return list;
  }, []);

  // Compute month year numbers for matching (e.g. "September 2026" -> 2026-09)
  const monthPrefix = useMemo(() => {
    const [monthName, yearStr] = selectedMonth.split(' ');
    const d = new Date(`${monthName} 1, ${yearStr}`);
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${monthNum}`;
  }, [selectedMonth]);

  // Raw data from stores
  const allAttendanceRecords = useMemo(() => getAllAttendanceRecords(), []);
  const allAssignments = useMemo(() => AssignmentService.getAssignments(), []);
  const allLedgers = useMemo(() => getAllResultLedgers(), []);
  const allFeeProfiles = useMemo(() => getStudentFeeProfiles(selectedMonth), [selectedMonth]);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (s.status !== 'active') return false;
      if (selectedBatchId !== 'all' && s.batchId !== selectedBatchId) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.name.toLowerCase().includes(q);
        const matchRoll = (s.rollNumber || '').toLowerCase().includes(q);
        const matchPhone = (s.parentPhone || s.phone || '').includes(q);
        if (!matchName && !matchRoll && !matchPhone) return false;
      }
      return true;
    });
  }, [students, selectedBatchId, searchQuery]);

  // Compute student summary object for a student in this month
  const getStudentMetrics = (student: Student) => {
    // 1. Attendance
    const studentMonthRecords = allAttendanceRecords.filter(
      (r) => r.studentId === student.id && r.date.startsWith(monthPrefix)
    );
    const totalAttSessions = studentMonthRecords.length;
    const attendedSessions = studentMonthRecords.filter(
      (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused'
    ).length;
    const attendancePercentage =
      totalAttSessions > 0 ? Math.round((attendedSessions / totalAttSessions) * 100) : 100;

    // 2. Homework
    const studentMonthAssignments = allAssignments.filter((a) => {
      const isBatch = !a.batchId || a.batchId === student.batchId;
      const isMonth =
        (a.assignedDate && a.assignedDate.startsWith(monthPrefix)) ||
        (a.dueDate && a.dueDate.startsWith(monthPrefix));
      return isBatch && isMonth;
    });
    const totalHw = studentMonthAssignments.length;
    const submittedHw = studentMonthAssignments.filter((a) => {
      const sub = a.studentSubmissions?.[student.id];
      return sub && (sub.status === 'Submitted' || sub.status === 'Checked');
    }).length;
    const homeworkPercentage =
      totalHw > 0 ? Math.round((submittedHw / totalHw) * 100) : 100;

    // 3. Exams
    const monthLedgers = allLedgers.filter(
      (l) => l.examDate.startsWith(monthPrefix) && l.scores[student.id]
    );
    const examsCount = monthLedgers.length;
    let avgExamScore = 0;
    let bestRank: number | undefined = undefined;
    let grade = 'N/A';
    if (examsCount > 0) {
      let sumPct = 0;
      monthLedgers.forEach((l) => {
        const sc = l.scores[student.id];
        sumPct += sc.percentage;
        if (sc.rank && (!bestRank || sc.rank < bestRank)) {
          bestRank = sc.rank;
        }
      });
      avgExamScore = Math.round((sumPct / examsCount) * 10) / 10;
      if (avgExamScore >= 90) grade = 'A1';
      else if (avgExamScore >= 80) grade = 'A2';
      else if (avgExamScore >= 70) grade = 'B1';
      else if (avgExamScore >= 60) grade = 'B2';
      else if (avgExamScore >= 50) grade = 'C';
      else grade = 'Needs Practice';
    }

    // 4. Fees
    const feeProfile = allFeeProfiles.find((fp) => fp.studentId === student.id);
    const feeStatus = feeProfile?.currentMonthStatus || 'Due';
    const feeDueAmount = feeProfile
      ? Math.max(0, feeProfile.effectiveMonthlyFee - feeProfile.paidAmountThisMonth)
      : 1500;

    // 5. Remark
    const remark =
      studentRemarks[student.id] ||
      (attendancePercentage >= 90 && (examsCount === 0 || avgExamScore >= 75)
        ? PRESET_REMARKS[0]
        : PRESET_REMARKS[1]);

    // 6. Dispatch info
    const dispatchKey = `${student.id}_${selectedMonth}`;
    const dispatchInfo = dispatchedMap[dispatchKey];

    return {
      attendance: {
        total: totalAttSessions,
        attended: attendedSessions,
        percentage: attendancePercentage,
      },
      homework: {
        total: totalHw,
        submitted: submittedHw,
        percentage: homeworkPercentage,
      },
      exam: {
        examsCount,
        avgScore: avgExamScore,
        rank: bestRank,
        grade,
      },
      fee: {
        status: feeStatus,
        amountDue: feeDueAmount,
      },
      remark,
      dispatchInfo,
    };
  };

  // Handle WhatsApp click
  const handleSendWhatsApp = (student: Student) => {
    const metrics = getStudentMetrics(student);
    const targetPhone = student.parentPhone || student.phone || '';

    sendMonthlyReportCardWhatsApp({
      studentName: student.name,
      parentPhone: student.parentPhone,
      phone: student.phone,
      className: student.className,
      batchName: student.batchName,
      month: selectedMonth,
      attendance: metrics.attendance,
      homework: metrics.homework,
      exam: metrics.exam,
      fee: metrics.fee,
      remark: metrics.remark,
      teacherName: 'Mathematics Faculty',
      centerName: 'Mathematics Excellence Center (MEC)',
    });

    saveDispatchRecord(student.id, targetPhone);
  };

  // Overall batch statistics for header
  const batchStats = useMemo(() => {
    let sentCount = 0;
    let totalAtt = 0;
    filteredStudents.forEach((s) => {
      const key = `${s.id}_${selectedMonth}`;
      if (dispatchedMap[key]) sentCount++;
      const metrics = getStudentMetrics(s);
      totalAtt += metrics.attendance.percentage;
    });
    const avgAtt = filteredStudents.length > 0 ? Math.round(totalAtt / filteredStudents.length) : 0;
    return {
      total: filteredStudents.length,
      sentCount,
      pendingCount: Math.max(0, filteredStudents.length - sentCount),
      avgAttendance: avgAtt,
    };
  }, [filteredStudents, dispatchedMap, selectedMonth]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-white backdrop-blur-xs flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Parent Dispatcher
              </span>
              <span className="text-emerald-100 text-xs font-medium">1-Click Direct Delivery</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">অভিভাবকদের মাসিক পারফরম্যান্স রিপোর্ট কার্ড</h2>
            <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
              উপস্থিতি, হোমওয়ার্ক, টেস্টের র‍্যাঙ্ক, ফি স্ট্যাটাস এবং আপনার ব্যক্তিগত মন্তব্য সহ সাজানো রিপোর্ট সরাসরি অভিভাবকের হোয়াটসঅ্যাপে পাঠান।
            </p>
          </div>

          {/* Quick Metrics Counter */}
          <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 self-start md:self-auto">
            <div className="text-center px-3 border-r border-white/20">
              <div className="text-2xl font-black font-mono">{batchStats.total}</div>
              <div className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">ছাত্রছাত্রী</div>
            </div>
            <div className="text-center px-3 border-r border-white/20">
              <div className="text-2xl font-black font-mono text-emerald-300">{batchStats.sentCount}</div>
              <div className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">পাঠানো হয়েছে</div>
            </div>
            <div className="text-center px-3">
              <div className="text-2xl font-black font-mono text-amber-300">{batchStats.pendingCount}</div>
              <div className="text-[10px] text-emerald-100 uppercase tracking-wider font-semibold">বাকি আছে</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center gap-3">
        {/* Month Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full md:w-48 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50 cursor-pointer"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Batch Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full md:w-52 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50 cursor-pointer"
          >
            <option value="all">সব ব্যাচ (All Batches)</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.className})
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="ছাত্রের নাম, রোল নম্বর বা ফোন দিয়ে খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>
      </div>

      {/* Student Report Cards List / Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold">কোনো সক্রিয় ছাত্রছাত্রী পাওয়া যায়নি</p>
            <p className="text-xs text-slate-500 mt-1">অন্য ব্যাচ বা ভিন্ন ফিল্টার নির্বাচন করে চেষ্টা করুন।</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredStudents.map((student) => {
              const metrics = getStudentMetrics(student);
              const isDispatched = !!metrics.dispatchInfo;

              return (
                <div
                  key={student.id}
                  className={`p-4 sm:p-5 transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/30 ${
                    isDispatched ? 'bg-emerald-50/20 dark:bg-emerald-950/10' : ''
                  }`}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Student Basic Info */}
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                          {student.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                              {student.name}
                            </h4>
                            {isDispatched && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                Sent
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            রোল: <span className="font-mono font-semibold">{student.rollNumber || 'N/A'}</span> •{' '}
                            {student.className} • {student.batchName}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                            অভিভাবক: {student.parentPhone || student.phone || 'ফোন নেই'}
                          </p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedStudentForPreview(student)}
                          title="কার্ড প্রিভিউ ও প্রিন্ট"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Preview
                        </Button>

                        <button
                          onClick={() => handleSendWhatsApp(student)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
                            isDispatched
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-emerald-500 hover:bg-emerald-600 text-white hover:shadow-md'
                          }`}
                          title="অভিভাবকের হোয়াটসঅ্যাপে রিপোর্ট পাঠান"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isDispatched ? 'Resend WhatsApp' : 'Send WhatsApp'}
                        </button>
                      </div>
                    </div>

                    {/* Performance Metrics Badges */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full">
                      {/* Attendance */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-400 tracking-wide block whitespace-nowrap">
                          উপস্থিতি
                        </span>
                        <div className="flex items-baseline gap-1.5 mt-1 whitespace-nowrap">
                          <span
                            className={`text-sm font-black font-mono ${
                              metrics.attendance.percentage >= 80
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {metrics.attendance.percentage}%
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            ({metrics.attendance.attended}/{metrics.attendance.total})
                          </span>
                        </div>
                      </div>

                      {/* Homework */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-400 tracking-wide block whitespace-nowrap">
                          হোমওয়ার্ক
                        </span>
                        <div className="flex items-baseline gap-1.5 mt-1 whitespace-nowrap">
                          <span
                            className={`text-sm font-black font-mono ${
                              metrics.homework.percentage >= 75
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {metrics.homework.percentage}%
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            ({metrics.homework.submitted}/{metrics.homework.total})
                          </span>
                        </div>
                      </div>

                      {/* Exam / Test Average */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-400 tracking-wide block whitespace-nowrap">
                          পরীক্ষার গড়
                        </span>
                        <div className="flex items-baseline gap-1.5 mt-1 whitespace-nowrap">
                          {metrics.exam.examsCount > 0 ? (
                            <>
                              <span className="text-sm font-black font-mono text-purple-600 dark:text-purple-400">
                                {metrics.exam.avgScore}%
                              </span>
                              {metrics.exam.rank && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                                  #{metrics.exam.rank}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">পরীক্ষা নেই</span>
                          )}
                        </div>
                      </div>

                      {/* Fee Status */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-400 tracking-wide block whitespace-nowrap">
                          টিউশন ফি
                        </span>
                        <div className="mt-1 whitespace-nowrap">
                          {metrics.fee.status === 'Paid' ? (
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              পরিশোধিত ✓
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                              বকেয়া: ₹{metrics.fee.amountDue}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Teacher Remark Row */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 text-[11px] shrink-0 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                      স্যারের মন্তব্য:
                    </span>
                    <input
                      type="text"
                      value={metrics.remark}
                      onChange={(e) =>
                        setStudentRemarks((prev) => ({
                          ...prev,
                          [student.id]: e.target.value,
                        }))
                      }
                      className="flex-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      placeholder="অভিভাবকের জন্য আপনার মন্তব্য লিখুন..."
                    />
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setStudentRemarks((prev) => ({
                            ...prev,
                            [student.id]: e.target.value,
                          }));
                        }
                      }}
                      defaultValue=""
                      className="text-[11px] px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-500"
                    >
                      <option value="" disabled>
                        মন্তব্য বেছে নিন...
                      </option>
                      {PRESET_REMARKS.map((pr, idx) => (
                        <option key={idx} value={pr}>
                          {pr.slice(0, 35)}...
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Printable Preview Modal */}
      {selectedStudentForPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  মাসিক রিপোর্ট কার্ড প্রিভিউ ({selectedMonth})
                </h3>
              </div>
              <button
                onClick={() => setSelectedStudentForPreview(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Report Card Sheet */}
            <div className="p-6 space-y-5" id="printable-report-card">
              {/* Institution Header */}
              <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  MATHEMATICS EXCELLENCE CENTER (MEC)
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Monthly Student Performance & Progress Card • {selectedMonth}
                </p>
              </div>

              {/* Student Metadata Card */}
              {(() => {
                const metrics = getStudentMetrics(selectedStudentForPreview);
                return (
                  <>
                    <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 font-medium text-[11px] block">ছাত্রের নাম</span>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                          {selectedStudentForPreview.name}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium text-[11px] block">রোল নম্বর</span>
                        <span className="font-bold text-sm font-mono text-slate-900 dark:text-slate-100">
                          {selectedStudentForPreview.rollNumber || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium text-[11px] block">ক্লাস ও ব্যাচ</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {selectedStudentForPreview.className} • {selectedStudentForPreview.batchName}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium text-[11px] block">অভিভাবকের ফোন</span>
                        <span className="font-semibold font-mono text-slate-800 dark:text-slate-200">
                          {selectedStudentForPreview.parentPhone || selectedStudentForPreview.phone || 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Breakdown Matrix */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20">
                        <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                          উপস্থিতি (Attendance)
                        </span>
                        <div className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
                          {metrics.attendance.percentage}%
                        </div>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {metrics.attendance.attended} / {metrics.attendance.total} দিন উপস্থিত
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-indigo-50/40 dark:bg-indigo-950/20">
                        <span className="text-[11px] font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider block">
                          হোমওয়ার্ক (Homework)
                        </span>
                        <div className="text-xl font-black font-mono text-indigo-700 dark:text-indigo-400 mt-1">
                          {metrics.homework.percentage}%
                        </div>
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                          {metrics.homework.submitted} / {metrics.homework.total} টি জমা দিয়েছে
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-purple-50/40 dark:bg-purple-950/20">
                        <span className="text-[11px] font-bold text-purple-800 dark:text-purple-300 uppercase tracking-wider block">
                          পরীক্ষার ফলাফল (Exams)
                        </span>
                        <div className="text-xl font-black font-mono text-purple-700 dark:text-purple-400 mt-1">
                          {metrics.exam.examsCount > 0 ? `${metrics.exam.avgScore}%` : 'N/A'}
                        </div>
                        <p className="text-[11px] text-purple-600 dark:text-purple-400 mt-0.5">
                          {metrics.exam.examsCount > 0
                            ? `গ্রেড: ${metrics.exam.grade} ${
                                metrics.exam.rank ? `• র‍্যাঙ্ক: #${metrics.exam.rank}` : ''
                              }`
                            : 'কোনো পরীক্ষা হয়নি'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-amber-50/40 dark:bg-amber-950/20">
                        <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider block">
                          ফি স্ট্যাটাস (Fees)
                        </span>
                        <div className="text-xl font-black font-mono text-amber-700 dark:text-amber-400 mt-1">
                          {metrics.fee.status === 'Paid' ? 'Paid' : `Due`}
                        </div>
                        <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                          {metrics.fee.status === 'Paid'
                            ? 'পরিশোধিত'
                            : `বকেয়া: ₹${metrics.fee.amountDue}`}
                        </p>
                      </div>
                    </div>

                    {/* Sir's Remark */}
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        স্যারের মন্তব্য (Faculty Remark)
                      </span>
                      <p className="text-xs text-slate-800 dark:text-slate-200 mt-1 italic">
                        "{metrics.remark}"
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-1.5" />
                প্রিন্ট / PDF
              </Button>

              <button
                onClick={() => {
                  handleSendWhatsApp(selectedStudentForPreview);
                  setSelectedStudentForPreview(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp-এ পাঠান
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
