import React from 'react';
import { motion } from 'framer-motion';
import { useStudentContext } from '../student-portal/StudentContext';
import { useAttendance } from '../attendance/useAttendance';
import { Activity, Clock, FileText, LayoutDashboard, CreditCard, Star, FileBarChart, ArrowRight, ShieldCheck, User } from 'lucide-react';
import { useHomework } from '../homework/useHomework';

export function ParentDashboardView({ onNavigateTab }: { onNavigateTab: (tab: string) => void }) {
  const { activeStudent } = useStudentContext();
  const { getRecordsByStudent } = useAttendance();
  const { allAssignments } = useHomework();

  if (!activeStudent) return null;

  // Simple stats for parent
  const studentRecords = getRecordsByStudent(activeStudent.id);
  const presentCount = studentRecords.filter((r) => r.status === 'present').length;
  const attendanceRate = studentRecords.length > 0 
    ? Math.round((presentCount / studentRecords.length) * 100) 
    : 0;
    
  const studentSubmissions = allAssignments
    .map((a) => a.studentSubmissions?.[activeStudent.id])
    .filter(Boolean);
  const gradedSubmissions = studentSubmissions.filter((s) => s?.status === 'Checked' || s?.marksObtained !== undefined);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-600 to-orange-500 p-8 text-white shadow-lg shadow-amber-500/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-40 h-40 bg-orange-600/30 rounded-full blur-2xl mb-10 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0">
             <User className="w-10 h-10 text-amber-100" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Welcome to the Parent Portal
            </h2>
            <p className="text-amber-100 max-w-lg">
              Here is the academic overview for <span className="font-bold text-white">{activeStudent.name}</span>. Track attendance, monitor results, and stay updated with fees and notices.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance Stat */}
        <div 
          onClick={() => onNavigateTab('attendance')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-amber-500 transition-colors" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{attendanceRate}%</div>
            <div className="text-sm font-medium text-slate-500">Attendance Rate</div>
          </div>
        </div>

        {/* Results Stat */}
        <div 
           onClick={() => onNavigateTab('report-card')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <FileBarChart className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-amber-500 transition-colors" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">Reports</div>
            <div className="text-sm font-medium text-slate-500">View Exam Results</div>
          </div>
        </div>
        
        {/* Homework Stat */}
        <div 
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{gradedSubmissions.length}</div>
            <div className="text-sm font-medium text-slate-500">Graded Homeworks</div>
          </div>
        </div>

        {/* Fees Stat */}
        <div 
           onClick={() => onNavigateTab('fees')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <CreditCard className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-amber-500 transition-colors" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">Fees</div>
            <div className="text-sm font-medium text-slate-500">Manage Payments</div>
          </div>
        </div>
      </div>

    </motion.div>
  );
}
