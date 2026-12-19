/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  BookOpen,
  Award,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  MapPin,
  AlertTriangle,
  Flame,
  Target,
  Star,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Sliders,
  BrainCircuit,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useHomework } from '../homework/useHomework';
import { useAttendance } from '../attendance/useAttendance';
import { useTeaching } from '../teaching/useTeaching';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { JoinBatchModal } from './JoinBatchModal';
import { StudentNoticesWidget } from '../components/notices/StudentNoticesWidget';
import { useNotices } from '../notices/useNotices';
import { FocusModeModal } from './FocusModeModal';
import { StudentInteractiveProgressWidget } from './StudentInteractiveProgressWidget';
import { StickyImportantPanel } from './StickyImportantPanel';
import {
  CustomizeDashboardModal,
  DEFAULT_STUDENT_WIDGETS,
  DashboardWidgetConfig,
} from './CustomizeDashboardModal';

interface StudentDashboardViewProps {
  onNavigateTab: (tab: string) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({ onNavigateTab }) => {
  const { activeStudent } = useStudentContext();
  const { allAssignments } = useHomework();
  const { getStudentSummary } = useAttendance();
  const { schedules, batches } = useTeaching();
  const { notices } = useNotices(activeStudent?.id, activeStudent?.batchId);
  const { visualTheme } = useTheme();

  // Modal states
  const [isJoinBatchModalOpen, setIsJoinBatchModalOpen] = useState(false);
  const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);

  // Customizable widgets configuration (persisted)
  const [widgets, setWidgets] = useState<DashboardWidgetConfig[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mathteacher_student_widgets_config');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return DEFAULT_STUDENT_WIDGETS;
  });

  const handleSaveWidgets = (newWidgets: DashboardWidgetConfig[]) => {
    setWidgets(newWidgets);
    localStorage.setItem('mathteacher_student_widgets_config', JSON.stringify(newWidgets));
  };

  const isWidgetVisible = (id: string) => {
    const w = widgets.find((item) => item.id === id);
    return w ? w.visible : true;
  };

  if (!activeStudent) return null;

  const currentBatch = batches.find((b) => b.id === activeStudent.batchId);
  const attendanceSummary = getStudentSummary(activeStudent.id);
  const todayStr = new Date().toISOString().split('T')[0];

  // Student specific classes scheduled for today
  const todayClasses = schedules.filter(
    (s) =>
      s.date === todayStr &&
      (s.batchId === activeStudent.batchId || s.className.includes(activeStudent.className)) &&
      s.status !== 'cancelled'
  );

  // Student active homework assignments
  const studentAssignments = allAssignments.filter((a) => {
    const matchesClass = a.className?.includes(activeStudent.className);
    const matchesBatch = !a.batchId || a.batchId === activeStudent.batchId;
    return matchesClass && matchesBatch && a.status !== 'Archived';
  });

  const pendingAssignments = studentAssignments.filter((a) => {
    const sub = a.studentSubmissions?.[activeStudent.id];
    return !sub || sub.status === 'Not Started' || sub.status === 'In Progress';
  });

  const currentDateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const gradedAssignments = studentAssignments
    .filter((a) => a.studentSubmissions?.[activeStudent.id]?.status === 'Checked')
    .sort((a, b) => new Date(b.assignedDate || '').getTime() - new Date(a.assignedDate || '').getTime());

  const latestGraded = gradedAssignments[0];
  const latestSub = latestGraded?.studentSubmissions?.[activeStudent.id];

  const isNeumorphic = visualTheme === 'neumorphism';

  // Theme-specific banner styling
  const getBannerThemeClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'backdrop-blur-2xl bg-white/70 dark:bg-slate-900/80 border-2 border-white/80 dark:border-white/10 shadow-[0_8px_32px_0_rgba(14,165,233,0.15)] text-slate-900 dark:text-white';
      case 'claymorphism':
        return 'bg-gradient-to-br from-rose-500 via-pink-600 to-rose-700 text-white rounded-3xl border-3 border-white/90 shadow-[0_20px_40px_rgba(244,63,94,0.35),inset_0_-8px_16px_rgba(0,0,0,0.15),inset_0_8px_16px_rgba(255,255,255,0.4)]';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-slate-800 via-zinc-900 to-black text-white border-t-2 border-slate-400 border-b-4 border-black rounded-2xl shadow-[0_10px_25px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.3)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] text-slate-800 dark:text-slate-100 border-none rounded-2xl shadow-[9px_9px_18px_#c2cbe0,-9px_-9px_18px_#ffffff] dark:shadow-[9px_9px_18px_#0b0e14,-9px_-9px_18px_#1f2632]';
      case 'blue-glass':
        return 'bg-gradient-to-br from-sky-950 via-slate-900 to-blue-950 text-white border-sky-400/30 shadow-sky-950/20';
      case 'purple-aurora':
        return 'bg-gradient-to-br from-purple-950 via-indigo-950 to-fuchsia-950 text-white border-purple-400/30 shadow-purple-950/20';
      case 'minimal-green':
        return 'bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-white border-emerald-400/30 shadow-emerald-950/20';
      case 'midnight-academic':
        return 'bg-gradient-to-br from-slate-950 via-indigo-950 to-black text-white border-indigo-400/40 shadow-indigo-950/40';
      case 'playful-education':
        return 'bg-gradient-to-br from-amber-950 via-slate-900 to-rose-950 text-white border-amber-400/30 shadow-amber-950/20';
      default:
        return 'bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white border-indigo-400/30';
    }
  };

  // Card theme helper
  const getCardThemeClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'backdrop-blur-xl bg-white/70 dark:bg-slate-900/70 border border-white/70 dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-xl hover:border-sky-400/50';
      case 'claymorphism':
        return 'bg-white dark:bg-[#182030] rounded-3xl border-3 border-white dark:border-white/10 shadow-[0_16px_32px_rgba(225,29,72,0.08),inset_0_-5px_10px_rgba(0,0,0,0.03),inset_0_5px_12px_rgba(255,255,255,0.95)] hover:scale-[1.015] transition-all';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border-t-2 border-white dark:border-slate-700 border-b-4 border-slate-300 dark:border-black rounded-xl shadow-[0_6px_14px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] border-none rounded-2xl shadow-[7px_7px_14px_#c2cbe0,-7px_-7px_14px_#ffffff] dark:shadow-[7px_7px_16px_#0b0e14,-7px_-7px_16px_#1f2632]';
      case 'blue-glass':
        return 'backdrop-blur-md bg-white/75 dark:bg-slate-900/75 border-sky-200/60 dark:border-sky-800/50 shadow-xs hover:shadow-md hover:border-sky-400';
      case 'purple-aurora':
        return 'bg-white dark:bg-slate-900 border-purple-200/80 dark:border-purple-800/60 shadow-xs hover:shadow-md hover:border-purple-400';
      case 'minimal-green':
        return 'bg-white dark:bg-slate-900 border-emerald-200/80 dark:border-emerald-800/60 shadow-none hover:border-emerald-500';
      case 'midnight-academic':
        return 'bg-white dark:bg-slate-900/90 border-indigo-200/80 dark:border-indigo-900/70 shadow-xs hover:border-indigo-500';
      case 'playful-education':
        return 'bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-800/60 rounded-3xl shadow-xs hover:shadow-md hover:scale-[1.01] transition-transform';
      default:
        return 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 0. Sticky Important Action Center Panel */}
      <StickyImportantPanel onNavigateTab={onNavigateTab} />

      {/* 1. Student Welcome Banner (Theme-Adaptive) */}
      <div
        className={`relative overflow-hidden rounded-3xl ${getBannerThemeClasses()} p-6 sm:p-8 shadow-md border`}
      >
        {/* Math Grid Accent Decoration */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#38bdf8_1px,transparent_1px),linear-gradient(to_bottom,#38bdf8_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-10 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-3">
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                  isNeumorphic
                    ? 'bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    : 'bg-white/10 text-white/90 border-white/15'
                }`}
              >
                {currentDateFormatted}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                  isNeumorphic
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                }`}
              >
                ACTIVE COHORT
              </span>
            </div>

            <h1
              className={`text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2 ${
                isNeumorphic ? 'text-slate-900 dark:text-slate-100' : 'text-white'
              }`}
            >
              <span>👋 Good Morning, {activeStudent.name}!</span>
            </h1>

            <p
              className={`text-xs sm:text-sm mt-2 leading-relaxed font-medium ${
                isNeumorphic ? 'text-slate-600 dark:text-slate-300' : 'text-slate-200'
              }`}
            >
              Welcome to your mathematical workspace. You are currently enrolled in{' '}
              <strong className={isNeumorphic ? 'text-slate-900 dark:text-white font-bold' : 'text-white font-bold'}>
                {currentBatch?.name || 'Class 10 Advanced Math'}
              </strong>
              . Stay consistent with your daily practice and homework sets.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-4">
              {/* 🧠 Launch Focus Mode Trigger */}
              <button
                onClick={() => setIsFocusModeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md hover:scale-105 cursor-pointer ring-2 ring-indigo-400/40"
              >
                <span>🧠</span>
                <span>Launch Focus Mode</span>
              </button>

              <button
                onClick={() => onNavigateTab('timetable')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer ${
                  isNeumorphic
                    ? 'bg-[#e5ebf3] dark:bg-[#151a23] text-slate-800 dark:text-slate-200 shadow-[3px_3px_6px_#c2cbe0,-3px_-3px_6px_#ffffff] dark:shadow-[3px_3px_6px_#0b0e14,-3px_-3px_6px_#1f2632] hover:text-indigo-600'
                    : 'bg-white text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>Today's Routine</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onNavigateTab('doubts')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  isNeumorphic
                    ? 'bg-[#e5ebf3] dark:bg-[#151a23] text-indigo-600 dark:text-indigo-400 shadow-[3px_3px_6px_#c2cbe0,-3px_-3px_6px_#ffffff] dark:shadow-[3px_3px_6px_#0b0e14,-3px_-3px_6px_#1f2632]'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Ask Sir a Doubt</span>
              </button>

              {/* ⚙️ Customize Widgets Button */}
              <button
                onClick={() => setIsCustomizeModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ml-auto ${
                  isNeumorphic
                    ? 'bg-[#e5ebf3] dark:bg-[#151a23] text-slate-700 dark:text-slate-300 shadow-[2px_2px_5px_#c2cbe0,-2px_-2px_5px_#ffffff] dark:shadow-[2px_2px_5px_#0b0e14,-2px_-2px_5px_#1f2632]'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                }`}
                title="Customize which widgets are visible on your dashboard"
              >
                <Sliders className="w-3.5 h-3.5 text-slate-300" />
                <span className="hidden sm:inline">Customize</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <div
              className={`p-4 rounded-2xl min-w-[200px] ${
                isNeumorphic
                  ? 'bg-[#e5ebf3] dark:bg-[#151a23] shadow-[inset_4px_4px_8px_#c2cbe0,inset_-4px_-4px_8px_#ffffff] dark:shadow-[inset_4px_4px_8px_#0b0e14,inset_-4px_-4px_8px_#1f2632] border-none'
                  : 'bg-white/10 backdrop-blur-md border border-white/15'
              }`}
            >
              <div
                className={`flex items-center justify-between text-xs mb-1 ${
                  isNeumorphic ? 'text-slate-600 dark:text-slate-400' : 'text-slate-300'
                }`}
              >
                <span>Roll Number</span>
                <span className="font-mono text-emerald-500 font-bold">Verified</span>
              </div>
              <div
                className={`text-lg font-black font-mono tracking-wider ${
                  isNeumorphic ? 'text-slate-900 dark:text-slate-100' : 'text-white'
                }`}
              >
                {activeStudent.rollNumber || 'ST-1001'}
              </div>
              <div
                className={`text-[11px] mt-1 flex items-center gap-1 ${
                  isNeumorphic ? 'text-slate-500 dark:text-slate-400' : 'text-slate-300'
                }`}
              >
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>{currentBatch?.room || 'Room 201 • Central Campus'}</span>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsJoinBatchModalOpen(true)}
              className={`text-xs font-bold ${
                isNeumorphic
                  ? 'bg-[#e5ebf3] dark:bg-[#151a23] text-slate-800 dark:text-slate-200 border-none shadow-[3px_3px_6px_#c2cbe0,-3px_-3px_6px_#ffffff] dark:shadow-[3px_3px_6px_#0b0e14,-3px_-3px_6px_#1f2632]'
                  : 'text-white border-white/20 hover:bg-white/10'
              }`}
            >
              Request to Join Another Batch
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Key 4 Study-Focused Cards (Student Dashboard Overview) */}
      {isWidgetVisible('metrics') && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* 📚 My Classes */}
          <div
            onClick={() => onNavigateTab('batches')}
            className={`relative overflow-hidden p-4.5 rounded-2xl border transition-all duration-300 cursor-pointer group select-none flex flex-col justify-between ${getCardThemeClasses()}`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  My Classes
                </span>
                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                  <BookOpen className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-slate-100 tracking-tight">
                {batches.filter((b) => b.studentIds?.includes(activeStudent.id) || b.id === activeStudent.batchId).length || 1}
              </div>
            </div>
            <span className="text-[11px] text-sky-600 dark:text-sky-400 mt-2.5 block font-semibold flex items-center gap-1">
              <span>Enrolled Batches</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>

          {/* 📝 Homework */}
          <div
            onClick={() => onNavigateTab('homework')}
            className={`relative overflow-hidden p-4.5 rounded-2xl border transition-all duration-300 cursor-pointer group select-none flex flex-col justify-between ${getCardThemeClasses()}`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Homework
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                  <BookOpen className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-amber-600 dark:text-amber-400 tracking-tight">
                {pendingAssignments.length}
              </div>
            </div>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 mt-2.5 block font-semibold flex items-center gap-1">
              <span>Pending Submissions</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>

          {/* 📊 My Progress */}
          <div
            onClick={() => onNavigateTab('report-card')}
            className={`relative overflow-hidden p-4.5 rounded-2xl border transition-all duration-300 cursor-pointer group select-none flex flex-col justify-between ${getCardThemeClasses()}`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  My Progress
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 tracking-tight">
                {attendanceSummary.attendancePercentage}%
              </div>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2.5 block font-semibold flex items-center gap-1">
              <span>Attendance & Report</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>

          {/* 🧪 Exams */}
          <div
            onClick={() => onNavigateTab('exam-center')}
            className={`relative overflow-hidden p-4.5 rounded-2xl border transition-all duration-300 cursor-pointer group select-none flex flex-col justify-between ${getCardThemeClasses()}`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Exams
                </span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-purple-600 dark:text-purple-400 tracking-tight">
                {latestSub?.marksObtained !== undefined ? `${latestSub.marksObtained} pts` : 'Active'}
              </div>
            </div>
            <span className="text-[11px] text-purple-600 dark:text-purple-400 mt-2.5 block font-semibold flex items-center gap-1">
              <span>Online Exam Centre</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </div>
      )}

      {/* 3. Interactive Academic Progress Hub Widget */}
      {isWidgetVisible('interactive_chart') && (
        <StudentInteractiveProgressWidget onNavigateTab={onNavigateTab} />
      )}

      {/* 4. Core Workspace Columns (Today's Classes & Routine + Achievements) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Today's Classes & Routine */}
          {isWidgetVisible('today_classes') && (
            <div className={`p-6 rounded-2xl border ${getCardThemeClasses()}`}>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Today's Classes ({todayClasses.length} Scheduled)
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {currentDateFormatted}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onNavigateTab('timetable')}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer bg-transparent border-0"
                >
                  <span>Full Timetable</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {todayClasses.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs italic">
                  <Calendar className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                  <p className="font-semibold text-slate-600 dark:text-slate-300">
                    No classes scheduled for today!
                  </p>
                  <p className="text-[11px] mt-0.5">
                    Check your weekly timetable or utilize today for self-study and problem practice.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayClasses.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {item.startTime} – {item.endTime}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200 dark:border-indigo-800">
                              {item.batchName}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                            {item.topic || 'Mathematics Session'}
                          </p>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-1">
                            <MapPin className="w-3 h-3" />
                            <span>{item.room || 'Room 201'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="self-end sm:self-center">
                        <Badge variant="emerald" size="sm">
                          Confirmed
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Student Notices Widget */}
          {isWidgetVisible('notices') && <StudentNoticesWidget />}
        </div>

        {/* Right Column: Achievements & Deadlines (5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* 🏆 Achievements & Streaks Card */}
          {isWidgetVisible('achievements') && (
            <div className={`p-6 rounded-2xl border ${getCardThemeClasses()}`}>
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>🏆 Academic Achievements</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">Level 2 Scholar</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                {/* Star Badge */}
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-1">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-600 flex items-center justify-center mx-auto text-base">
                    ⭐
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {attendanceSummary.attendancePercentage >= 80 ? 'Grade A' : 'Rising'}
                  </div>
                  <div className="text-[9px] text-slate-400 font-mono">Academic Standing</div>
                </div>

                {/* Fire Streak */}
                <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 space-y-1">
                  <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-600 flex items-center justify-center mx-auto text-base">
                    🔥
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {attendanceSummary.presentCount} Days
                  </div>
                  <div className="text-[9px] text-slate-400 font-mono">Attendance Streak</div>
                </div>

                {/* Target */}
                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 space-y-1">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 flex items-center justify-center mx-auto text-base">
                    🎯
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {studentAssignments.length - pendingAssignments.length} Done
                  </div>
                  <div className="text-[9px] text-slate-400 font-mono">Homework Goal</div>
                </div>
              </div>
            </div>
          )}

          {/* Upcoming Homework Deadlines */}
          {isWidgetVisible('homework') && (
            <div className={`p-6 rounded-2xl border ${getCardThemeClasses()}`}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-500" />
                  <span>Upcoming Homework</span>
                </span>
                <button
                  onClick={() => onNavigateTab('homework')}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer bg-transparent border-0"
                >
                  View All
                </button>
              </div>

              {pendingAssignments.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                  <span>All assignments completed! Great job.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingAssignments.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      onClick={() => onNavigateTab('homework')}
                      className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 transition-colors cursor-pointer flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/40"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate block">
                          {a.title}
                        </span>
                        <span className="text-[11px] text-slate-400 block mt-0.5 font-mono">
                          Due: <strong className="text-slate-700 dark:text-slate-300">{a.dueDate}</strong> ({a.expectedMarks} pts)
                        </span>
                      </div>
                      <Badge variant="amber" size="sm">
                        Due Soon
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {isJoinBatchModalOpen && (
        <JoinBatchModal
          isOpen={isJoinBatchModalOpen}
          onClose={() => setIsJoinBatchModalOpen(false)}
        />
      )}

      {isFocusModeOpen && (
        <FocusModeModal
          isOpen={isFocusModeOpen}
          onClose={() => setIsFocusModeOpen(false)}
        />
      )}

      {isCustomizeModalOpen && (
        <CustomizeDashboardModal
          isOpen={isCustomizeModalOpen}
          onClose={() => setIsCustomizeModalOpen(false)}
          widgets={widgets}
          onSave={handleSaveWidgets}
        />
      )}
    </div>
  );
};
