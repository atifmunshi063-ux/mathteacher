/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  User,
  Edit2,
  Archive,
  RotateCcw,
  FileText,
  Phone,
  Mail,
  Calendar,
  MapPin,
  Shield,
  GraduationCap,
  Clock,
  Hash,
  Sparkles,
  CheckCircle2,
  BookOpen,
  BarChart3,
  Plus,
  Send,
  Trash2,
  Clock3,
  AlertTriangle,
  Check,
  XCircle,
} from 'lucide-react';
import { Student, Batch } from '../../students/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { getStudentAttendanceSummary } from '../../attendance/attendanceService';
import { getSchedules } from '../../teaching/teachingService';

interface StudentProfileViewProps {
  student: Student;
  batches: Batch[];
  onBack: () => void;
  onEdit: (student: Student) => void;
  onArchive: (student: Student) => void;
  onRestore: (student: Student) => void;
  onDeleteRequest: (student: Student) => void;
  onAddNote: (studentId: string, noteText: string) => void;
  onSuspend?: (student: Student) => void;
  onUnsuspend?: (student: Student) => void;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  student,
  batches,
  onBack,
  onEdit,
  onArchive,
  onRestore,
  onDeleteRequest,
  onAddNote,
  onSuspend,
  onUnsuspend,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'parent' | 'academic' | 'notes'>('overview');
  const [newNoteText, setNewNoteText] = useState('');

  const attendanceSummary = useMemo(() => {
    return getStudentAttendanceSummary(student.id);
  }, [student.id]);

  const schedulesMap = useMemo(() => {
    const list = getSchedules();
    return new Map(list.map((s) => [s.id, s]));
  }, []);

  const initials = student.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    onAddNote(student.id, newNoteText.trim());
    setNewNoteText('');
  };

  return (
    <div id="student-profile-view" className="space-y-6 max-w-5xl mx-auto py-2">
      {/* Top back navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to All Students</span>
      </button>

      {/* Main Student Header Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Avatar and Primary details */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 flex items-center justify-center font-bold text-xl shrink-0 shadow-2xs">
              {student.photoUrl ? (
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-full h-full object-cover rounded-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {student.name}
                </h2>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    student.status === 'active'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80'
                      : student.status === 'suspended'
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 font-bold animate-pulse'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {student.status === 'active' ? 'Active Student' : student.status === 'suspended' ? 'Suspended Account' : 'Archived'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                <span className="flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                  <Hash className="w-3.5 h-3.5" />
                  {student.studentId}
                </span>
                <span>•</span>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  Roll #{student.rollNumber}
                </span>
                <span>•</span>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {student.className}
                </span>
                <span>•</span>
                <span className="text-slate-600 dark:text-slate-400">
                  {student.batchName}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(student)}
              icon={<Edit2 className="w-3.5 h-3.5" />}
            >
              Edit Student
            </Button>

            {student.status === 'suspended' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onUnsuspend?.(student)}
                className="border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 font-bold"
                icon={<RotateCcw className="w-3.5 h-3.5 text-emerald-500" />}
              >
                Reactivate / Unsuspend
              </Button>
            ) : student.status === 'active' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSuspend?.(student)}
                className="border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                icon={<AlertTriangle className="w-3.5 h-3.5 text-rose-500" />}
              >
                Suspend
              </Button>
            ) : null}

            {student.status === 'active' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onArchive(student)}
                icon={<Archive className="w-3.5 h-3.5 text-amber-500" />}
              >
                Archive
              </Button>
            ) : student.status === 'archived' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRestore(student)}
                icon={<RotateCcw className="w-3.5 h-3.5 text-emerald-500" />}
              >
                Restore
              </Button>
            ) : null}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDeleteRequest(student)}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              title="Permanent delete protection"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Quick Contact Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span>{student.phone}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">{student.email || 'No student email provided'}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Shield className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">
              Guardian: {student.parentName || 'Not specified'} ({student.parentPhone || student.phone})
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="flex px-6 pt-4 border-b border-slate-100 dark:border-slate-800 gap-6 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`pb-3 transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Overview & Enrollment
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`pb-3 transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'attendance'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Clock3 className="w-4 h-4" />
            Attendance & Routine ({attendanceSummary.attendancePercentage}%)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('parent')}
            className={`pb-3 transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'parent'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            Parent & Guardian
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('academic')}
            className={`pb-3 transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'academic'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Academic Progress & Foundations
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`pb-3 transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'notes'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Teacher Notes ({student.notesList?.length || 0})
          </button>
        </div>

        {/* Tab Content Areas */}
        <div className="p-6">
          {/* 1. OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono mb-4">
                  Enrollment & Identity
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Student ID</span>
                    <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                      {student.studentId}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Class & Grade</span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {student.className}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Roll Number</span>
                    <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200">
                      {student.rollNumber}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Assigned Batch</span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {student.batchName}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Admission Date</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {student.admissionDate || 'August 2026'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Gender</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {student.gender || 'Prefer not to say'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Date of Birth</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {student.dateOfBirth || 'Not provided'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 sm:col-span-2">
                    <span className="text-[11px] text-slate-400 block mb-0.5">Residential Address</span>
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {student.address || 'Address not registered'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Preliminary observation preview */}
              {student.notes && (
                <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50">
                  <div className="text-xs font-semibold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5 mb-1">
                    <FileText className="w-3.5 h-3.5" />
                    Teacher Initial Remarks
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {student.notes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 2. PARENT & GUARDIAN TAB */}
          {activeTab === 'parent' && (
            <div className="space-y-4 max-w-2xl">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {student.parentName || 'Primary Guardian'}
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Relationship: {student.parentRelationship || 'Father'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-1">Primary Phone</span>
                    <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span>{student.parentPhone || student.phone}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-1">Email Address</span>
                    <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <span>{student.parentEmail || 'No email registered'}</span>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block mb-1">Emergency Address</span>
                    <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{student.address || 'Same as student residential address'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ACADEMIC PROGRESS (FUTURE MODULE HOOKS) */}
          {activeTab === 'academic' && (
            <div className="space-y-6">
              {/* Informational banner */}
              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <p className="leading-relaxed">
                  <strong>Student Academic Central:</strong> This student foundation record is ready to receive live data feeds once future modules (Step 4 Attendance, Step 5 Homework, Step 6 Exams & Marks) are implemented.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Attendance</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                      94%
                    </span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    40 / 42
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Lectures attended in {student.className}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Quiz Average</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">
                      A Grade
                    </span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    88.5%
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Class benchmark: 75.0%
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Problem Sets</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold">
                      12 Done
                    </span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    1 Pending
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Trigonometry Review Set #3
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Next Assessment</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                      Oct 12
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    Unit Test 2
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Quadratic & Polynomials
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 4. TEACHER NOTES TAB */}
          {activeTab === 'notes' && (
            <div className="space-y-6 max-w-3xl">
              {/* Add Note Form */}
              <form
                onSubmit={handleCreateNote}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-indigo-600" />
                    Log Pedagogical Note
                  </span>
                  <span className="text-[11px] text-slate-400">Timestamped automatically</span>
                </div>

                <textarea
                  rows={2}
                  required
                  placeholder={`Write an observation about ${student.name}'s mathematics progress...`}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                />

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={!newNoteText.trim()}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    Post Note
                  </Button>
                </div>
              </form>

              {/* Notes Timeline List */}
              <div className="space-y-3">
                {student.notesList && student.notesList.length > 0 ? (
                  student.notesList.map((n) => (
                    <div
                      key={n.id}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {n.author}
                        </span>
                        <span className="font-mono">{n.date}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {n.text}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">
                    No teacher notes logged yet for this student.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 5. ATTENDANCE & COMPLIANCE TAB */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                    Total Classes
                  </span>
                  <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                    {attendanceSummary.totalSessions}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Enrolled sessions</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-emerald-600 font-semibold uppercase block mb-1">
                    Present
                  </span>
                  <span className="text-xl font-black text-emerald-600">
                    {attendanceSummary.presentCount}
                  </span>
                  <span className="text-[10px] text-emerald-700/70 block mt-0.5">Attended full time</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-rose-600 font-semibold uppercase block mb-1">
                    Absent
                  </span>
                  <span className="text-xl font-black text-rose-600">
                    {attendanceSummary.absentCount}
                  </span>
                  <span className="text-[10px] text-rose-700/70 block mt-0.5">Missed periods</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-amber-600 font-semibold uppercase block mb-1">
                    Late
                  </span>
                  <span className="text-xl font-black text-amber-600">
                    {attendanceSummary.lateCount}
                  </span>
                  <span className="text-[10px] text-amber-700/70 block mt-0.5">Delayed arrivals</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 col-span-2 sm:col-span-1">
                  <span className="text-[11px] text-indigo-600 font-semibold uppercase block mb-1">
                    Attendance Rate
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                      {attendanceSummary.attendancePercentage}%
                    </span>
                    {attendanceSummary.attendancePercentage >= 90 ? (
                      <Badge variant="emerald" size="sm" className="font-bold text-[10px]">
                        Excellent
                      </Badge>
                    ) : attendanceSummary.attendancePercentage >= 75 ? (
                      <Badge variant="blue" size="sm" className="font-bold text-[10px]">
                        Good
                      </Badge>
                    ) : (
                      <Badge variant="rose" size="sm" className="font-bold text-[10px]">
                        Low Attendance
                      </Badge>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Min threshold: 75%</span>
                </div>
              </div>

              {/* Attendance Trend Graph (Simple Visual Bars) */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    Monthly Attendance Trajectory ({new Date().toLocaleString('default', { month: 'long', year: 'numeric' })})
                  </span>
                  <span className="text-slate-500 text-[11px]">Weekly presence tracking</span>
                </div>

                <div className="grid grid-cols-4 gap-3 pt-2">
                  {attendanceSummary.weeklyTrend.map((w, idx) => (
                    <div key={idx} className="space-y-1.5 text-center">
                      <div className="h-16 bg-white dark:bg-slate-800 rounded-lg p-1 flex items-end justify-center border border-slate-200 dark:border-slate-700">
                        <div
                          style={{ height: `${w.percentage}%` }}
                          className={`w-full rounded-md transition-all ${
                            w.percentage >= 85
                              ? 'bg-emerald-500'
                              : w.percentage >= 75
                              ? 'bg-indigo-500'
                              : 'bg-rose-500'
                          }`}
                        />
                      </div>
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        {w.percentage}%
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium">
                        {w.weekLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attendance History Table for this Student */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono">
                    Individual Class Log
                  </h4>
                  <span className="text-xs text-slate-400 font-medium">
                    {attendanceSummary.records.length} Recorded Sessions
                  </span>
                </div>

                <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Topic / Subject</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3">Remark / Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {attendanceSummary.records.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            No attendance records recorded yet for this student.
                          </td>
                        </tr>
                      ) : (
                        attendanceSummary.records.map((rec) => {
                          const sch = schedulesMap.get(rec.scheduleId);
                          const topic = sch?.topic || 'Mathematics Lecture';

                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {new Date(rec.date + 'T00:00:00').toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                                {topic}
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <Badge
                                  variant={
                                    rec.status === 'present'
                                      ? 'emerald'
                                      : rec.status === 'absent'
                                      ? 'rose'
                                      : rec.status === 'late'
                                      ? 'amber'
                                      : 'blue'
                                  }
                                  size="sm"
                                  className="capitalize font-bold text-[10px]"
                                >
                                  {rec.status}
                                </Badge>
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                                {rec.minutesLate && (
                                  <span className="text-amber-600 font-semibold mr-1.5">
                                    Late {rec.minutesLate}m
                                  </span>
                                )}
                                {rec.remark ? rec.remark : rec.status === 'present' ? 'Attended on time' : '--'}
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
          )}
        </div>
      </div>
    </div>
  );
};
