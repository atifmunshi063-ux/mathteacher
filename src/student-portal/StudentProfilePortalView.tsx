/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Shield,
  Calendar,
  Award,
  FileText,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  Star,
  Flame,
  Clock,
  Activity,
  Layers,
  QrCode,
  Palette,
  Sparkles,
  Check,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useAttendance } from '../attendance/useAttendance';
import { useHomework } from '../homework/useHomework';
import { getStudentReportCard } from '../results/resultService';
import { Badge } from '../components/common/Badge';
import { StudentIDCardModal } from './StudentIDCardModal';
import { useTheme, VISUAL_THEMES } from '../context/ThemeContext';

export const StudentProfilePortalView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { visualTheme, setVisualTheme } = useTheme();
  const { getStudentSummary } = useAttendance();
  const { allAssignments } = useHomework();
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);

  const attendanceSummary = useMemo(() => {
    if (!activeStudent?.id) return null;
    return getStudentSummary(activeStudent.id);
  }, [activeStudent?.id, getStudentSummary]);

  const reportCard = useMemo(() => {
    if (!activeStudent?.id) return null;
    return getStudentReportCard(activeStudent.id);
  }, [activeStudent?.id]);

  // Homework stats
  const homeworkStats = useMemo(() => {
    if (!activeStudent) return { done: 0, total: 0 };
    const relevant = allAssignments.filter((a) => {
      const matchClass = a.className?.includes(activeStudent.className);
      const matchBatch = !a.batchId || a.batchId === activeStudent.batchId;
      return matchClass && matchBatch && a.status !== 'Archived';
    });
    const done = relevant.filter((a) => {
      const sub = a.studentSubmissions?.[activeStudent.id];
      return sub && sub.status === 'Checked';
    }).length;
    return { done, total: relevant.length };
  }, [allAssignments, activeStudent]);

  if (!activeStudent) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
          Student Profile Not Linked
        </h3>
        <p className="text-sm text-slate-500">
          Your student account is registered. Please contact your teacher to link your email address with a batch and class roster.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Student 360 Header Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white border border-indigo-800/40 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold text-3xl shadow-lg ring-4 ring-white/10">
              {activeStudent.name?.charAt(0) || 'S'}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-black text-white">
                  {activeStudent.name || 'Student'}
                </h1>
                <Badge variant="emerald" size="sm">
                  Active Scholar
                </Badge>
              </div>
              <p className="text-xs text-indigo-200 font-mono">
                Student ID: <strong className="text-white">{activeStudent.studentId || activeStudent.id}</strong> • Roll #{activeStudent.rollNumber || 'ST-1001'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Enrolled in: <strong className="text-slate-200">{activeStudent.className}</strong> • {activeStudent.batchName || 'Advanced Mathematics'}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0 flex flex-col items-end">
            <div className="text-[10px] font-mono text-indigo-300 uppercase tracking-wider mb-1">
              Curriculum Board
            </div>
            <div className="text-sm font-bold text-white">
              WBBSE / CBSE Secondary Math
            </div>
            <div className="text-xs text-slate-400 mt-0.5 mb-3">
              Academic Session 2026–27
            </div>
            
            <button
              onClick={() => setIsIdCardOpen(true)}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 backdrop-blur-md border border-white/10"
            >
              <QrCode className="w-4 h-4" />
              View ID Card
            </button>
          </div>
        </div>
      </div>

      {/* 4 Academic Standing Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-bold">Attendance</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {attendanceSummary?.attendancePercentage || 0}%
          </div>
          <span className="text-[10px] text-slate-400 font-medium block mt-1">
            {attendanceSummary?.presentCount || 0} classes attended
          </span>
        </div>

        <div className="p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-bold">Term Grade</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {reportCard?.overallGrade || 'A1'}
          </div>
          <span className="text-[10px] text-slate-400 font-medium block mt-1">
            Avg: {reportCard?.overallAverage || 85}%
          </span>
        </div>

        <div className="p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-bold">Homework Done</span>
            <BookOpen className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {homeworkStats.done} / {homeworkStats.total}
          </div>
          <span className="text-[10px] text-slate-400 font-medium block mt-1">
            Assignments graded
          </span>
        </div>

        <div className="p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-bold">Exams Attempted</span>
            <Award className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {reportCard?.totalExamsAttempted || 0}
          </div>
          <span className="text-[10px] text-slate-400 font-medium block mt-1">
            Official batch tests
          </span>
        </div>
      </div>

      {/* 2 Column Details: Contact & Guardian + Activity Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact & Guardian */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-600" />
            <span>Personal & Guardian Profile</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-[11px] uppercase tracking-wider">
                Student Contact
              </span>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                <span>{activeStudent.phone || 'Phone not registered'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                <span>{activeStudent.email || 'Email not registered'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>{activeStudent.address || 'Kolkata, West Bengal'}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-[11px] uppercase tracking-wider">
                Parent / Guardian Contact
              </span>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {activeStudent.parentName
                    ? `${activeStudent.parentName} (${activeStudent.parentRelationship || 'Guardian'})`
                    : 'Guardian information recorded'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Phone className="w-3.5 h-3.5 text-emerald-500" />
                <span>{activeStudent.parentPhone || activeStudent.phone || 'Available with Admin'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                <span>Admission Date: {activeStudent.admissionDate || 'Current Session'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Milestones & Teacher Feedback */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Mentor Guidance & Remarks</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">Faculty Desk</span>
          </div>

          {activeStudent.notesList && activeStudent.notesList.length > 0 ? (
            <div className="space-y-3">
              {activeStudent.notesList.map((n) => (
                <div
                  key={n.id}
                  className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                      {n.author || 'Mathematics Faculty'}
                    </span>
                    <span>{n.date}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                    "{n.text}"
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-xs text-slate-600 dark:text-slate-300 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-xl leading-relaxed">
              "{activeStudent.notes || 'Student maintains active participation in algebraic proofs and scheduled problem sets. Consistent revision recommended for upcoming term examinations.'}"
            </div>
          )}

          {/* Quick Study Action Pills */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 block mb-2">
              Quick Verified Badges:
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Identity Verified
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-semibold flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Portal Authenticated
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Active Streak
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Student Personal Theme & UI Paradigm Selection */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Personalize Your Learning Theme</span>
                <Badge variant="indigo" size="sm" className="font-mono text-[9px]">
                  Custom UI
                </Badge>
              </h3>
              <p className="text-xs text-slate-400">
                Choose a tactile UI architecture or vibrant study palette that matches your focus style.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
            Active: {VISUAL_THEMES.find((t) => t.id === visualTheme)?.name}
          </span>
        </div>

        {/* 4 Tactile Styles */}
        <div>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            4 Core Tactile UI Styles
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {VISUAL_THEMES.filter((t) =>
              ['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
            ).map((t) => {
              const isSelected = visualTheme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setVisualTheme(t.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 shadow-xs ring-2 ring-indigo-500/30'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-lg">{t.emoji}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {t.name}
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate mt-0.5">
                      {t.studentFocus}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Color themes */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Study Atmosphere Palettes
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {VISUAL_THEMES.filter(
              (t) => !['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
            ).map((t) => {
              const isSelected = visualTheme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setVisualTheme(t.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-500 shadow-2xs ring-1 ring-indigo-500/40'
                      : 'bg-slate-50/50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300'
                  }`}
                >
                  <span className="text-sm shrink-0">{t.emoji}</span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      
      <AnimatePresence>
        {activeStudent && isIdCardOpen && (
          <StudentIDCardModal 
            isOpen={isIdCardOpen}
            onClose={() => setIsIdCardOpen(false)}
            student={activeStudent}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
