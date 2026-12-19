/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Printer, 
  Download, 
  Calendar,
  Filter,
  TrendingUp,
  Users,
  BarChart as BarChartIcon,
  BookOpen,
  Receipt,
  MessageCircle,
  Sparkles,
  Activity
} from 'lucide-react';
import { StudentPerformanceAnalyticsView } from './StudentPerformanceAnalyticsView';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { Button } from '../common/Button';
import { 
  getRevenueData, 
  getAttendanceTrendData, 
  getPerformanceData 
} from '../../analytics/analyticsService';
import { useStudents } from '../../students/useStudents';
import { useTeaching } from '../../teaching/useTeaching';
import { MonthlyReportCardDispatcher } from './MonthlyReportCardDispatcher';

export const ReportsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dispatcher' | 'analytics' | 'printable' | 'student-analytics'>('dispatcher');
  const [reportType, setReportType] = useState<'attendance' | 'performance' | 'fees'>('attendance');
  const [dateRange, setDateRange] = useState('month');

  const { students } = useStudents();
  const { batches } = useTeaching();
  const activeStudentsCount = useMemo(() => students.filter((s) => s.status === 'active').length, [students]);

  const revenueData = useMemo(() => getRevenueData(), []);
  const attendanceData = useMemo(() => getAttendanceTrendData(), []);
  const performanceData = useMemo(() => getPerformanceData(), []);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
              Parent Communication & Analytics
            </span>
            <span className="text-xs text-slate-400">Reports Hub</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Reports & Parent Dispatcher
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ১-ক্লিকে হোয়াটসঅ্যাপে অভিভাবকদের মাসিক রিপোর্ট কার্ড প্রেরণ, উপস্থিতি গ্রাফ ও প্রাতিষ্ঠানিক পরিসংখ্যান।
          </p>
        </div>

        {activeTab !== 'dispatcher' && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Print Report
            </Button>
            <Button variant="primary" onClick={handlePrint}>
              <Download className="w-4 h-4 mr-2" />
              Export Summary
            </Button>
          </div>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="print:hidden flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl w-fit border border-slate-200/80 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('dispatcher')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'dispatcher'
              ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-emerald-600" />
          WhatsApp Report Cards (অভিভাবক)
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          Analytics & Trends
        </button>

        <button
          onClick={() => setActiveTab('printable')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'printable'
              ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Printer className="w-4 h-4 text-slate-600" />
          Printable Sheets
        </button>

        <button
          onClick={() => setActiveTab('student-analytics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'student-analytics'
              ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Activity className="w-4 h-4 text-violet-600" />
          Student Analytics
        </button>
      </div>

      {/* Tab 1: Monthly WhatsApp Dispatcher */}
      {activeTab === 'dispatcher' && <MonthlyReportCardDispatcher />}

      {/* Tab: Student Performance Analytics */}
      {activeTab === 'student-analytics' && <StudentPerformanceAnalyticsView />}

      {/* Tab 2: Analytics & Visual Charts */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* 1. Core Actionable KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 dark:text-emerald-400">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Fees Collected</p>
                <h3 className="text-xl font-black font-mono text-slate-900 dark:text-slate-100">₹0</h3>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Enrolled Students</p>
                <h3 className="text-xl font-black font-mono text-slate-900 dark:text-slate-100">{activeStudentsCount} Active</h3>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 dark:text-amber-400">
                <BarChartIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg Attendance</p>
                <h3 className="text-xl font-black font-mono text-slate-900 dark:text-slate-100">0%</h3>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg Test Score</p>
                <h3 className="text-xl font-black font-mono text-slate-900 dark:text-slate-100">0%</h3>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Batch Attendance Trend */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Batch Attendance Rates
              </h3>
              <p className="text-[11px] text-slate-400 mb-4">Weekly compliance percentages</p>
              <div className="h-52 flex items-center justify-center">
                {attendanceData.length === 0 ? (
                  <div className="text-center p-4 text-slate-400">
                    <BarChartIcon className="w-6 h-6 mx-auto mb-1 text-slate-400" />
                    <p className="text-xs font-medium">No attendance records</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={attendanceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[60, 100]} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '11px' }} />
                      <Line type="monotone" dataKey="attendance" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Test Score Distributions */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                Test Score Distributions
              </h3>
              <p className="text-[11px] text-slate-400 mb-4">Average test scores by curriculum chapter</p>
              <div className="h-52 flex items-center justify-center">
                {performanceData.length === 0 ? (
                  <div className="text-center p-4 text-slate-400">
                    <BookOpen className="w-6 h-6 mx-auto mb-1 text-slate-400" />
                    <p className="text-xs font-medium">No score distributions</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="subject" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '11px' }} />
                      <Bar dataKey="averageScore" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Fee Collection Summary */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Fee Collection Summary
              </h3>
              <p className="text-[11px] text-slate-400 mb-4">6-Month revenue collections (₹)</p>
              <div className="h-52 flex items-center justify-center">
                {revenueData.length === 0 ? (
                  <div className="text-center p-4 text-slate-400">
                    <Receipt className="w-6 h-6 mx-auto mb-1 text-slate-400" />
                    <p className="text-xs font-medium">No fee collection data</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `₹${v/1000}k`} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '11px' }} formatter={(v) => [`₹${v}`, 'Collected']} />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Printable Report Generator Section */}
      {activeTab === 'printable' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="print:hidden bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2 flex-1">
              <Filter className="w-4 h-4 text-slate-400" />
              <select 
                value={reportType}
                onChange={(e) => setReportType(e.target.value as any)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="attendance">Monthly Batch Attendance Report</option>
                <option value="performance">Class Test Performance Report</option>
                <option value="fees">Fee Collection & Clearance Report</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="month">Current Month</option>
                <option value="quarter">This Academic Term</option>
                <option value="year">Full Academic Year</option>
              </select>
            </div>
          </div>

          {/* Printable Sheet */}
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-6 sm:p-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm print:shadow-none print:border-none print:p-0">
            <div className="border-b-2 border-slate-800 dark:border-slate-200 pb-5 mb-6 text-center print:text-left print:flex print:items-center print:justify-between">
              <div>
                <h2 className="text-2xl font-black tracking-tight uppercase">MEC Command Center</h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Faculty Academic & Administrative Report</p>
              </div>
              <div className="mt-3 print:mt-0 print:text-right text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                <p><strong>Report:</strong> {reportType === 'attendance' ? 'Batch Attendance' : reportType === 'performance' ? 'Assessment Results' : 'Fee Records'}</p>
                <p><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
                <p><strong>Period:</strong> {dateRange.toUpperCase()}</p>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              {reportType === 'attendance' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="py-2.5 px-3">Batch Name</th>
                      <th className="py-2.5 px-3">Class</th>
                      <th className="py-2.5 px-3">Enrolled</th>
                      <th className="py-2.5 px-3">Total Sessions</th>
                      <th className="py-2.5 px-3">Attendance Rate</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    {batches.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No batches created yet. Create a batch to generate attendance reports.
                        </td>
                      </tr>
                    ) : (
                      batches.map((b) => (
                        <tr key={b.id}>
                          <td className="py-2.5 px-3">{b.name}</td>
                          <td className="py-2.5 px-3">{b.className}</td>
                          <td className="py-2.5 px-3">{b.studentIds?.length || 0}</td>
                          <td className="py-2.5 px-3">0</td>
                          <td className="py-2.5 px-3 text-slate-400 font-bold">0%</td>
                          <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[10px]">Active</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}

              {reportType === 'performance' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="py-2.5 px-3">Assessment Title</th>
                      <th className="py-2.5 px-3">Batch</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Highest Score</th>
                      <th className="py-2.5 px-3">Average Score</th>
                      <th className="py-2.5 px-3">Pass Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No assessment results recorded yet. Evaluate exams to generate performance reports.
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}

              {reportType === 'fees' && (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                      <th className="py-2.5 px-3">Month</th>
                      <th className="py-2.5 px-3">Expected Total</th>
                      <th className="py-2.5 px-3">Collected Amount</th>
                      <th className="py-2.5 px-3">Outstanding Dues</th>
                      <th className="py-2.5 px-3">Collection Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No fee records found for this period.
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
