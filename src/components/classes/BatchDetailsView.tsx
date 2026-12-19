/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Users,
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  UserPlus,
  UserMinus,
  Search,
  CheckCircle2,
  CalendarDays,
  FileText,
  AlertCircle,
  ExternalLink,
  Bell,
  ClipboardList
} from 'lucide-react';
import { BatchItem, ClassItem } from '../../teaching/types';
import { getAllStudents, getStudentById, updateStudent } from '../../students/service';
import { Student, StudentStatus } from '../../students/types';
import { useTeaching } from '../../teaching/useTeaching';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { AddStudentsToBatchModal } from './AddStudentsToBatchModal';
import {
  getBatchAttendanceSummary,
  getStudentAttendanceSummary,
  getAllAttendanceSessions,
} from '../../attendance/attendanceService';
import { SendNoticeModal } from '../../notices/SendNoticeModal';
import { useNotices } from '../../notices/useNotices';

interface BatchDetailsViewProps {
  batch: BatchItem;
  classItem?: ClassItem;
  onBack: () => void;
  onAddStudents: (studentIds: string[]) => void;
  onRemoveStudent: (studentId: string) => void;
  onNavigateToStudent?: (studentId: string) => void;
  onScheduleForBatch?: () => void;
  onNavigateToAttendance?: () => void;
  onNavigateToFees?: () => void;
}

export const BatchDetailsView: React.FC<BatchDetailsViewProps> = ({
  batch,
  classItem,
  onBack,
  onAddStudents,
  onRemoveStudent,
  onNavigateToStudent,
  onScheduleForBatch,
  onNavigateToAttendance,
  onNavigateToFees,
}) => {
  const { updateBatch } = useTeaching();
  const [activeTab, setActiveTab] = useState<'students' | 'attendance' | 'schedule' | 'activity' | 'notices'>('students');
  const [studentSearch, setStudentSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [studentToRemove, setStudentToRemove] = useState<Student | null>(null);

  // Notices for this batch
  const { notices: allNotices } = useNotices();
  const batchNotices = useMemo(() => {
    return allNotices.filter(
      (n) =>
        n.audienceType === 'global' ||
        n.audienceIds?.includes(batch.id) ||
        n.targetBatches?.includes(batch.id)
    );
  }, [allNotices, batch.id]);

  // Retrieve full student entities for all IDs in this batch
  const allStudents = getAllStudents();
  const enrolledStudents = useMemo(() => {
    const studentIds = batch.studentIds || [];
    return allStudents.filter((s) => studentIds.includes(s.id));
  }, [batch.studentIds, allStudents]);

  // Attendance metrics for this batch (Requirement 13)
  const batchAttendanceMetrics = useMemo(() => {
    const summary = getBatchAttendanceSummary(batch.id);
    const allSessions = getAllAttendanceSessions().filter((s) => s.batchId === batch.id);

    // Today's attendance
    const todayStr = new Date().toISOString().split('T')[0];
    const todaySession = allSessions.find((s) => s.date === todayStr);

    // Students with low attendance (<75%)
    const lowStudents = enrolledStudents
      .map((s) => {
        const stdSummary = getStudentAttendanceSummary(s.id);
        return {
          student: s,
          summary: stdSummary,
        };
      })
      .filter((item) => item.summary.totalSessions >= 2 && item.summary.attendancePercentage < 75);

    return {
      summary,
      sessions: allSessions,
      todaySession,
      lowStudents,
    };
  }, [batch.id, enrolledStudents]);

  // Filter students within this batch
  const filteredEnrolled = useMemo(() => {
    const q = studentSearch.toLowerCase().trim();
    if (!q) return enrolledStudents;
    return enrolledStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        (s.phone && s.phone.includes(q))
    );
  }, [enrolledStudents, studentSearch]);

  const currentCount = batch.studentIds?.length || 0;
  const isFull = currentCount >= batch.capacity;
  const percentage = Math.min(Math.round((currentCount / batch.capacity) * 100), 100);

  const handleConfirmRemove = () => {
    if (studentToRemove) {
      onRemoveStudent(studentToRemove.id);
      setStudentToRemove(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb / Back Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button
            id="btn-back-to-classes"
            variant="ghost"
            size="sm"
            onClick={onBack}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to Classes
          </Button>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
            {batch.code}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onScheduleForBatch && (
            <Button
              id="btn-schedule-for-batch"
              variant="outline"
              size="sm"
              onClick={onScheduleForBatch}
              icon={<CalendarDays className="w-3.5 h-3.5 text-indigo-600" />}
            >
              Schedule Session
            </Button>
          )}
          {onNavigateToAttendance && (
            <Button
              id="btn-take-attendance"
              variant="outline"
              size="sm"
              onClick={onNavigateToAttendance}
              icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
            >
              Take Attendance
            </Button>
          )}
          {onNavigateToFees && (
            <Button
              id="btn-manage-fees"
              variant="outline"
              size="sm"
              onClick={onNavigateToFees}
              icon={<FileText className="w-3.5 h-3.5 text-blue-600" />}
            >
              Manage Fees
            </Button>
          )}
          {batch.status !== 'suspended' && (
            <Button
              id="btn-suspend-batch"
              variant="outline"
              size="sm"
              onClick={() => {
                if (window.confirm(`Are you sure you want to suspend batch "${batch.name}"?`)) {
                  updateBatch(batch.id, { status: 'suspended' });
                }
              }}
              className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-amber-200 dark:border-amber-900/50"
            >
              Suspend Batch
            </Button>
          )}
          {batch.status === 'suspended' && (
            <Button
              id="btn-resume-batch"
              variant="outline"
              size="sm"
              onClick={() => {
                updateBatch(batch.id, { status: 'active' });
              }}
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50"
            >
              Resume Batch
            </Button>
          )}
          <Button
            id="btn-open-add-students"
            variant="primary"
            size="sm"
            disabled={isFull}
            onClick={() => setIsAddModalOpen(true)}
            icon={<UserPlus className="w-3.5 h-3.5" />}
          >
            Add Students
          </Button>
        </div>
      </div>

      {/* Batch Overview Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {batch.code}
              </span>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {classItem?.name || batch.className}
              </span>
              <span className="text-xs text-slate-400">• Subject: {classItem?.subject || 'Mathematics'}</span>
              {isFull ? (
                <Badge variant="rose" size="sm">Batch Full</Badge>
              ) : (
                <Badge variant="emerald" size="sm">{batch.status}</Badge>
              )}
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {batch.name}
            </h1>

            {batch.notes && (
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                {batch.notes}
              </p>
            )}

            {/* Meta tags */}
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 flex-wrap pt-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span>{batch.days?.join(', ') || 'No routine days'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-mono">{batch.startTime} – {batch.endTime}</span>
              </div>
              
            </div>
          </div>

          {/* Capacity Progress Box */}
          <div className="w-full md:w-64 shrink-0 p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                Capacity Utilization
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                {currentCount} / {batch.capacity}
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFull ? 'bg-rose-500' : percentage > 80 ? 'bg-amber-500' : 'bg-indigo-600 dark:bg-indigo-500'
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <span>{percentage}% seats filled</span>
              <span>{Math.max(0, batch.capacity - currentCount)} available</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-4">
        <button
          onClick={() => setActiveTab('students')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'students'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Enrolled Students ({enrolledStudents.length})
        </button>

        <button
          onClick={() => setActiveTab('attendance')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'attendance'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Attendance & Retention ({batchAttendanceMetrics.summary.averageAttendance}%)
        </button>

        <button
          onClick={() => setActiveTab('schedule')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'schedule'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          Batch Routine & Schedule
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'activity'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Academic Activity Timeline
        </button>

        <button
          onClick={() => setActiveTab('notices')}
          className={`pb-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'notices'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-500'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          Notices
        </button>
      </div>

      {/* Tab 1: Enrolled Students */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Search within batch */}
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search students inside this batch by name, roll, phone..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredEnrolled.length} of {enrolledStudents.length} students
            </span>
          </div>

          {filteredEnrolled.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30">
              <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {studentSearch ? 'No matching students found' : 'No students enrolled in this batch yet'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                {studentSearch
                  ? 'Try a different name, roll number, or clear your search query.'
                  : 'Enroll students from your registered student directory into this batch.'}
              </p>
              {!studentSearch && !isFull && (
                <Button
                  id="btn-empty-add-students"
                  variant="primary"
                  size="sm"
                  onClick={() => setIsAddModalOpen(true)}
                  icon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  Enroll Students
                </Button>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Roll Number</th>
                      <th className="py-3 px-4">Student ID</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Primary Phone</th>
                      <th className="py-3 px-4">Fees Due</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {filteredEnrolled.map((student) => (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                              {student.name.charAt(0)}
                            </div>
                            <div>
                              <button
                                onClick={() => onNavigateToStudent && onNavigateToStudent(student.id)}
                                className="font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 text-left transition-colors"
                              >
                                {student.name}
                              </button>
                              <div className="text-[11px] text-slate-400">
                                Enrolled: {student.admissionDate || 'Active'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono font-medium">
                          #{student.rollNumber}
                        </td>

                        <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400">
                          {student.studentId}
                        </td>

                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                            {student.className}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                          {student.phone || '—'}
                        </td>
                        
                        <td className="py-3 px-4">
                          <Badge variant="amber" size="sm">Pending</Badge>
                        </td>

                        <td className="py-3 px-4">
                          <Badge
                            variant={student.status === 'active' ? 'emerald' : student.status === 'suspended' ? 'amber' : 'slate'}
                            size="sm"
                          >
                            {student.status}
                          </Badge>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {onNavigateToStudent && (
                              <Button
                                id={`btn-view-profile-${student.id}`}
                                variant="ghost"
                                size="sm"
                                onClick={() => onNavigateToStudent(student.id)}
                                title="View Student Profile"
                                icon={<ExternalLink className="w-3.5 h-3.5" />}
                              />
                            )}

                            {student.status !== 'suspended' && (
                              <Button
                                id={`btn-suspend-student-${student.id}`}
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (window.confirm(`Suspend student ${student.name}?`)) {
                                    updateStudent(student.id, { status: 'suspended' });
                                  }
                                }}
                                className="text-amber-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                                title="Suspend from this batch"
                                icon={<AlertCircle className="w-3.5 h-3.5" />}
                              />
                            )}

                            {student.status === 'suspended' && (
                              <Button
                                id={`btn-resume-student-${student.id}`}
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (window.confirm(`Resume student ${student.name}?`)) {
                                    updateStudent(student.id, { status: 'active' });
                                  }
                                }}
                                className="text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                title="Resume Student"
                                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              />
                            )}

                            <Button
                              id={`btn-remove-student-${student.id}`}
                              variant="ghost"
                              size="sm"
                              onClick={() => setStudentToRemove(student)}
                              className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Remove from this batch"
                              icon={<UserMinus className="w-3.5 h-3.5" />}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Batch Attendance & Retention (Requirement 13) */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Total Enrolled Students
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {enrolledStudents.length}
              </p>
              <span className="text-[11px] text-slate-500 font-medium">Active roster size</span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-indigo-500 uppercase tracking-wider block mb-1">
                Average Attendance Rate
              </span>
              <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {batchAttendanceMetrics.summary.averageAttendance}%
              </p>
              <span className="text-[11px] text-slate-500 font-medium">Across all sessions</span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block mb-1">
                Today's Present
              </span>
              <p className="text-2xl font-black text-emerald-600">
                {batchAttendanceMetrics.todaySession ? batchAttendanceMetrics.todaySession.presentCount : '--'}
              </p>
              <span className="text-[11px] text-emerald-700/70 font-medium">
                {batchAttendanceMetrics.todaySession ? 'Attended today' : 'No session recorded today'}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block mb-1">
                Today's Absent
              </span>
              <p className="text-2xl font-black text-rose-600">
                {batchAttendanceMetrics.todaySession ? batchAttendanceMetrics.todaySession.absentCount : '--'}
              </p>
              <span className="text-[11px] text-rose-700/70 font-medium">
                {batchAttendanceMetrics.todaySession ? 'Absent today' : 'No session recorded today'}
              </span>
            </div>
          </div>

          {/* Students with Low Attendance in this Batch (<75%) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  Students with Low Attendance in this Batch (&lt;75%)
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Academic compliance risk requiring guardian outreach
                </p>
              </div>
              <Badge variant="rose" size="sm" className="font-bold">
                {batchAttendanceMetrics.lowStudents.length} Students At Risk
              </Badge>
            </div>

            {batchAttendanceMetrics.lowStudents.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                All enrolled students in this batch have 75% or higher attendance record.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {batchAttendanceMetrics.lowStudents.map(({ student, summary }) => (
                  <div
                    key={student.id}
                    className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/10 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                        #{student.rollNumber} {student.name}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {student.studentId} • Phone: {student.phone || 'N/A'}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-black text-rose-600 dark:text-rose-400 block">
                        {summary.attendancePercentage}%
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {summary.absentCount} abs / {summary.totalSessions} sess
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attendance History Table for this Batch */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Batch Attendance Session History
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Chronological records of taken attendance for {batch.name}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                {batchAttendanceMetrics.sessions.length} Recorded Sessions
              </span>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Topic Covered</th>
                    <th className="py-2.5 px-3 text-center">Present</th>
                    <th className="py-2.5 px-3 text-center">Absent</th>
                    <th className="py-2.5 px-3 text-center">Late</th>
                    <th className="py-2.5 px-3 text-center">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {batchAttendanceMetrics.sessions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No attendance sessions recorded yet for this batch.
                      </td>
                    </tr>
                  ) : (
                    batchAttendanceMetrics.sessions.map((sess) => (
                      <tr key={sess.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {new Date(sess.date + 'T00:00:00').toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                          {sess.topic || 'Mathematics Session'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                          {sess.presentCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-rose-600">
                          {sess.absentCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-amber-600">
                          {sess.lateCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-900 dark:text-slate-100">
                          {sess.attendanceRate}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Notices */}
      {activeTab === 'notices' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
                Batch Notices & Announcements
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Send direct communications to all students in {batch.name} or specific individuals.
              </p>
            </div>
            <Button
              id="btn-send-notice"
              variant="primary"
              size="sm"
              onClick={() => setIsNoticeModalOpen(true)}
              icon={<Bell className="w-3.5 h-3.5" />}
            >
              Send Notice
            </Button>
          </div>

          {batchNotices.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30">
              <Bell className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                No notices published for this batch
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                Click "Send Notice" to broadcast an announcement to this batch or the entire center.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {batchNotices.map((notice) => (
                <div
                  key={notice.id}
                  className={`p-4 rounded-xl border transition-all ${
                    notice.isUrgent
                      ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                      : 'bg-slate-50/50 dark:bg-slate-850/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      {notice.isUrgent && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">
                          URGENT
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {notice.title}
                      </h4>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {notice.createdAt
                        ? new Date(notice.createdAt).toLocaleDateString()
                        : 'Recent'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {notice.content || notice.message}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-200/50 dark:border-slate-800 pt-2">
                    <span>Target: {notice.audienceType === 'global' ? 'All Batches' : batch.name}</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                      {(notice.readBy || []).length} students read
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {isNoticeModalOpen && (
        <SendNoticeModal
          isOpen={isNoticeModalOpen}
          onClose={() => setIsNoticeModalOpen(false)}
          defaultBatchId={batch.id}
        />
      )}

      {/* Tab 2: Batch Routine & Schedule */}
      {activeTab === 'schedule' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
              Standard Weekly Class Routine
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recurring schedule configured for {batch.name}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {batch.days && batch.days.length > 0 ? (
              batch.days.map((day) => (
                <div
                  key={day}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/50 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                      {day}
                    </span>
                    <Badge variant="indigo" size="sm">Regular Session</Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      {batch.startTime} – {batch.endTime}
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                      {classItem?.name || batch.className}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-8 text-xs text-slate-400">
                No recurring days specified for this batch.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Academic Activity Timeline Placeholder */}
      {activeTab === 'activity' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
              Academic Activity Timeline
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Session logs, attendance checkpoints, unit tests and assignments for {batch.name}
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <strong className="font-semibold text-indigo-950 dark:text-indigo-200 block mb-1">
                  Step 4 Teaching Architecture Ready
                </strong>
                <p className="text-indigo-800/80 dark:text-indigo-300/80 leading-relaxed">
                  Batch roster and timetable foundation are successfully linked. Future modules (Step 5 Attendance, Step 6 Exams & Results, Step 7 Homework) will automatically log live classroom events into this timeline.
                </p>
              </div>
            </div>

            {/* Timeline Mock Items */}
            <div className="border-l-2 border-slate-200 dark:border-slate-700 pl-4 ml-2 space-y-6 text-xs">
              <div className="relative">
                <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-white dark:ring-slate-900" />
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Batch Timetable Activated
                </div>
                <div className="text-slate-400 text-[11px] mb-1">
                  Routine: {batch.days?.join(', ')} ({batch.startTime} – {batch.endTime})
                </div>
                <p className="text-slate-500 dark:text-slate-400">
                  Batch registered with capacity of {batch.capacity} students.
                </p>
              </div>

              <div className="relative">
                <div className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-slate-400 ring-4 ring-white dark:ring-slate-900" />
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {enrolledStudents.length} Students Enrolled
                </div>
                <div className="text-slate-400 text-[11px] mb-1">Verified Roster Integration</div>
                <p className="text-slate-500 dark:text-slate-400">
                  Student profiles mapped from central Student Management database.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Notices */}
      {activeTab === 'notices' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-2xs space-y-6 flex flex-col items-center justify-center min-h-[300px]">
          <Bell className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            Batch Notices
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-sm mb-4">
            Send an important announcement or update directly to the students of this batch.
          </p>
          <Button
            variant="primary"
            onClick={() => setIsNoticeModalOpen(true)}
            icon={<Bell className="w-4 h-4" />}
          >
            Send New Notice
          </Button>
        </div>
      )}

      {/* Add Students Modal */}
      {isAddModalOpen && (
        <AddStudentsToBatchModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          batch={batch}
          onAddStudents={(ids) => {
            onAddStudents(ids);
            setIsAddModalOpen(false);
          }}
        />
      )}

      {/* Remove Confirmation Dialog */}
      {studentToRemove && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Remove Student from Batch?
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Confirm unassigning student from {batch.name}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
              Are you sure you want to remove <strong>{studentToRemove.name}</strong> ({studentToRemove.studentId}) from this batch?
              <br /><br />
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Note:</span> The student profile will <strong>NOT</strong> be deleted. The student will simply be marked as unassigned and can be assigned to another batch at any time.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                id="btn-cancel-remove-student"
                variant="outline"
                size="sm"
                onClick={() => setStudentToRemove(null)}
              >
                Cancel
              </Button>
              <Button
                id="btn-confirm-remove-student"
                variant="danger"
                size="sm"
                onClick={handleConfirmRemove}
              >
                Remove from Batch
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Notice Modal */}
      {isNoticeModalOpen && (
        <SendNoticeModal
          isOpen={isNoticeModalOpen}
          onClose={() => setIsNoticeModalOpen(false)}
          defaultBatchId={batch.id}
        />
      )}
    </div>
  );
};
