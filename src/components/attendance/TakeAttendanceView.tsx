/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Search,
  CheckCircle2,
  XCircle,
  Clock3,
  HelpCircle,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
  Save,
  RotateCcw,
  CheckCheck,
  Filter,
  MessageSquare,
  AlertCircle,
  FileText,
  User,
  SlidersHorizontal,
  ChevronDown,
  Check,
  MessageCircle,
  QrCode,
  Scan,
} from 'lucide-react';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { useAttendance } from '../../attendance/useAttendance';
import { useAuth } from '../../context/AuthContext';
import { sendAbsenceAlertWhatsApp } from '../../services/whatsappService';
import { ScheduleItem, BatchItem, ClassItem } from '../../teaching/types';
import { Student } from '../../students/types';
import { AttendanceStatus, ExcuseReason, AttendanceRecord } from '../../attendance/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { QRScannerModal } from './QRScannerModal';

interface TakeAttendanceViewProps {
  initialScheduleId?: string;
  initialDate?: string;
  onDone?: () => void;
  onNavigateToHistory?: () => void;
}

interface StudentAttendanceDraft {
  studentId: string;
  student: Student;
  status: AttendanceStatus;
  arrivalTime?: string;
  minutesLate?: number;
  remark?: string;
  excuseReason?: ExcuseReason;
}

const QUICK_REMARKS = [
  'Sick / Medical',
  'Family emergency',
  'Arrived late',
  'Left early',
  'Permission granted',
  'School practicals',
  'Other',
];

const EXCUSE_REASONS: ExcuseReason[] = [
  'Medical',
  'Family reason',
  'Official leave',
  'Teacher-approved',
  'Other',
];

export const TakeAttendanceView: React.FC<TakeAttendanceViewProps> = ({
  initialScheduleId,
  initialDate,
  onDone,
  onNavigateToHistory,
}) => {
  const { user } = useAuth();
  const { classes, batches, schedules } = useTeaching();
  const { students } = useStudents();
  const { saveAttendance, checkExists, getSessionById, getRecordsBySession } = useAttendance();

  // Step 1: Schedule Selection State
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate || new Date().toISOString().split('T')[0]
  );
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(initialScheduleId || '');

  // Active taking session state
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // Student list draft state
  const [attendanceDrafts, setAttendanceDrafts] = useState<StudentAttendanceDraft[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');

  // Active remark/late popup for individual student
  const [activeNoteStudentId, setActiveNoteStudentId] = useState<string | null>(null);

  // Status & Feedback
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Find relevant schedules matching date & filters
  const availableSchedulesForDate = useMemo(() => {
    return schedules.filter((sch) => {
      const matchDate = sch.date === selectedDate;
      const matchClass = !selectedClassId || sch.classId === selectedClassId;
      const matchBatch = !selectedBatchId || sch.batchId === selectedBatchId;
      const notCancelled = sch.status !== 'cancelled';
      return matchDate && matchClass && matchBatch && notCancelled;
    });
  }, [schedules, selectedDate, selectedClassId, selectedBatchId]);

  // Selected schedule entity
  const currentSchedule = useMemo(() => {
    return schedules.find((s) => s.id === selectedScheduleId) || null;
  }, [schedules, selectedScheduleId]);

  // Check duplicate status
  const existingAttendanceCheck = useMemo(() => {
    if (!selectedScheduleId || !selectedDate) return { exists: false, existingSession: null };
    return checkExists(selectedScheduleId, selectedDate);
  }, [selectedScheduleId, selectedDate, checkExists]);

  // Auto-fill class and batch when schedule is selected directly
  useEffect(() => {
    if (initialScheduleId) {
      const target = schedules.find((s) => s.id === initialScheduleId);
      if (target) {
        setSelectedScheduleId(target.id);
        setSelectedDate(target.date);
        setSelectedClassId(target.classId);
        setSelectedBatchId(target.batchId);
      }
    }
  }, [initialScheduleId, schedules]);

  // When teacher begins attendance session
  const startAttendanceSession = (isEditingExisting = false) => {
    if (!currentSchedule) {
      setSaveError('Please select a scheduled class to record attendance.');
      return;
    }

    setSaveError(null);
    setSaveSuccessMessage(null);

    // Get batch students
    const batch = batches.find((b) => b.id === currentSchedule.batchId);
    const enrolledStudents = students.filter((s) => {
      if (batch && batch.studentIds && batch.studentIds.length > 0) {
        return batch.studentIds.includes(s.id) && s.status === 'active';
      }
      return s.batchId === currentSchedule.batchId && s.status === 'active';
    });

    if (enrolledStudents.length === 0) {
      setSaveError(`No active students found enrolled in ${currentSchedule.batchName}.`);
      return;
    }

    // Sort students by roll number ascending
    const sorted = [...enrolledStudents].sort((a, b) => {
      const rollA = parseInt(a.rollNumber, 10) || 999;
      const rollB = parseInt(b.rollNumber, 10) || 999;
      return rollA - rollB;
    });

    if (isEditingExisting && existingAttendanceCheck.existingSession) {
      // Load previous records
      const prevRecords = getRecordsBySession(existingAttendanceCheck.existingSession.id);
      const recMap = new Map(prevRecords.map((r) => [r.studentId, r]));

      const drafts: StudentAttendanceDraft[] = sorted.map((std) => {
        const prev = recMap.get(std.id);
        return {
          studentId: std.id,
          student: std,
          status: prev ? prev.status : 'present',
          arrivalTime: prev?.arrivalTime,
          minutesLate: prev?.minutesLate,
          remark: prev?.remark,
          excuseReason: prev?.excuseReason,
        };
      });

      setAttendanceDrafts(drafts);
      setEditingSessionId(existingAttendanceCheck.existingSession.id);
    } else {
      // Default all students to "Present" (Requirement 8)
      const drafts: StudentAttendanceDraft[] = sorted.map((std) => ({
        studentId: std.id,
        student: std,
        status: 'present',
      }));

      setAttendanceDrafts(drafts);
      setEditingSessionId(null);
    }

    setSelectedStudentIds(new Set());
    setIsSessionActive(true);
  };

  // One-tap attendance change for a single student (Requirement 7)
  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceDrafts((prev) =>
      prev.map((item) => {
        if (item.studentId === studentId) {
          return {
            ...item,
            status,
            // If late and minutes not set, default to 10 min
            minutesLate: status === 'late' ? item.minutesLate || 10 : undefined,
          };
        }
        return item;
      })
    );
  };

  // Handle QR Scan Success
  const handleQRScanSuccess = (studentId: string) => {
    // If student is in the current batch, mark them as present
    const isEnrolled = attendanceDrafts.some(d => d.studentId === studentId);
    if (isEnrolled) {
      handleSetStatus(studentId, 'present');
      // Optional: highlight them in the UI or show toast
    } else {
      setSaveError(`Student ID ${studentId} is not in this batch.`);
    }
  };

  // Bulk actions (Requirement 9)
  const handleBulkSetStatus = (status: AttendanceStatus) => {
    if (selectedStudentIds.size === 0) return;
    setAttendanceDrafts((prev) =>
      prev.map((item) => {
        if (selectedStudentIds.has(item.studentId)) {
          return {
            ...item,
            status,
            minutesLate: status === 'late' ? item.minutesLate || 10 : undefined,
          };
        }
        return item;
      })
    );
    setSelectedStudentIds(new Set());
  };

  // Mark all present (Requirement 8 & 9)
  const handleMarkAllPresent = () => {
    setAttendanceDrafts((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'present',
        minutesLate: undefined,
        excuseReason: undefined,
      }))
    );
  };

  // Reset attendance
  const handleResetAttendance = () => {
    setAttendanceDrafts((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'present',
        remark: undefined,
        minutesLate: undefined,
        excuseReason: undefined,
        arrivalTime: undefined,
      }))
    );
    setSelectedStudentIds(new Set());
  };

  // Toggle selection for bulk actions
  const handleToggleSelect = (studentId: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const handleSelectAll = (filteredList: StudentAttendanceDraft[]) => {
    if (selectedStudentIds.size === filteredList.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(filteredList.map((s) => s.studentId)));
    }
  };

  // Update remark / late notes
  const handleUpdateStudentDetails = (
    studentId: string,
    updates: Partial<StudentAttendanceDraft>
  ) => {
    setAttendanceDrafts((prev) =>
      prev.map((item) => {
        if (item.studentId === studentId) {
          return { ...item, ...updates };
        }
        return item;
      })
    );
  };

  // Summary counts for filter tabs & pre-save validation
  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;

    attendanceDrafts.forEach((d) => {
      if (d.status === 'present') present++;
      else if (d.status === 'absent') absent++;
      else if (d.status === 'late') late++;
      else if (d.status === 'excused') excused++;
    });

    return {
      total: attendanceDrafts.length,
      present,
      absent,
      late,
      excused,
    };
  }, [attendanceDrafts]);

  // Filtered & searched students
  const displayedDrafts = useMemo(() => {
    return attendanceDrafts.filter((d) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        d.student.name.toLowerCase().includes(q) ||
        d.student.rollNumber.toLowerCase().includes(q) ||
        d.student.studentId.toLowerCase().includes(q);

      // Status Filter
      const matchStatus = statusFilter === 'all' || d.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [attendanceDrafts, searchQuery, statusFilter]);

  // Save Attendance handler (Requirement 15 & 16)
  const handleSave = () => {
    if (!currentSchedule) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      const recordsToSave = attendanceDrafts.map((d) => ({
        studentId: d.studentId,
        status: d.status,
        arrivalTime: d.arrivalTime,
        minutesLate: d.minutesLate,
        remark: d.remark,
        excuseReason: d.excuseReason,
      }));

      saveAttendance({
        sessionId: editingSessionId || undefined,
        scheduleId: currentSchedule.id,
        classId: currentSchedule.classId,
        className: currentSchedule.className,
        batchId: currentSchedule.batchId,
        batchName: currentSchedule.batchName,
        date: selectedDate,
        startTime: currentSchedule.startTime,
        endTime: currentSchedule.endTime,
        topic: currentSchedule.topic,
        records: recordsToSave,
      });

      setSaveSuccessMessage('Attendance saved successfully.');
      setIsSaving(false);

      setTimeout(() => {
        if (onDone) {
          onDone();
        }
      }, 1200);
    } catch (err: any) {
      console.error('Failed to save attendance:', err);
      setSaveError(err.message || 'An error occurred while saving attendance.');
      setIsSaving(false);
    }
  };

  // ---------------------------------------------------------------------------
  // RENDER: Step 1 - Class / Batch / Schedule Selection
  // ---------------------------------------------------------------------------
  if (!isSessionActive) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Select Class for Attendance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select date, mathematics cohort, and scheduled lecture period to record attendance.
            </p>
          </div>
          {onNavigateToHistory && (
            <Button
              variant="outline"
              size="sm"
              onClick={onNavigateToHistory}
              className="text-xs self-start sm:self-auto"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              View Attendance History
            </Button>
          )}
        </div>

        {saveError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Form Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Attendance Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setSelectedScheduleId('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          {/* Academic Class Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Class (Curriculum)
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedBatchId('');
                setSelectedScheduleId('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="">All Mathematics Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Batch Cohort
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => {
                setSelectedBatchId(e.target.value);
                setSelectedScheduleId('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="">All Batches</option>
              {batches
                .filter((b) => !selectedClassId || b.classId === selectedClassId)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.className} — {b.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Scheduled Sessions List for this date */}
        <div className="space-y-3 pt-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Scheduled Sessions on {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
          </label>

          {availableSchedulesForDate.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <Calendar className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                No classes are scheduled for this date.
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                Select another date or pick a different class to take attendance.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {availableSchedulesForDate.map((sch) => {
                const check = checkExists(sch.id, selectedDate);
                const isSelected = selectedScheduleId === sch.id;

                return (
                  <div
                    key={sch.id}
                    onClick={() => setSelectedScheduleId(sch.id)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {sch.className}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {sch.batchName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {sch.startTime} – {sch.endTime}
                          <span className="mx-1">•</span>
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {sch.room}
                        </p>
                        {sch.topic && (
                          <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
                            Topic: {sch.topic}
                          </p>
                        )}
                      </div>

                      {/* Status indicator */}
                      <div>
                        {check.exists ? (
                          <Badge variant="emerald" size="sm" className="font-semibold text-[10px]">
                            <CheckCircle2 className="w-2.5 h-2.5 mr-1" />
                            Recorded ({check.existingSession?.attendanceRate}%)
                          </Badge>
                        ) : (
                          <Badge variant="amber" size="sm" className="font-semibold text-[10px]">
                            <Clock3 className="w-2.5 h-2.5 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Duplicate Attendance Protection & Action Callout */}
        {currentSchedule && existingAttendanceCheck.exists && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Attendance has already been recorded for this class.</p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                  Completed with {existingAttendanceCheck.existingSession?.presentCount} present,{' '}
                  {existingAttendanceCheck.existingSession?.absentCount} absent,{' '}
                  {existingAttendanceCheck.existingSession?.lateCount} late.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => startAttendanceSession(true)}
              >
                Edit Attendance
              </Button>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button
            size="md"
            variant="primary"
            disabled={!currentSchedule}
            onClick={() => startAttendanceSession(existingAttendanceCheck.exists)}
            className="w-full sm:w-auto font-semibold text-xs"
          >
            {existingAttendanceCheck.exists ? 'Edit Recorded Attendance' : 'Open Attendance Sheet'}
            <ChevronRight className="w-4 h-4 ml-1.5" />
          </Button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // RENDER: Step 2 - Fast Attendance Taking Screen
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Session Context Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSessionActive(false)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
              title="Return to Schedule Selection"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  {currentSchedule?.className}
                </h2>
                <Badge variant="indigo" size="sm" className="font-semibold">
                  {currentSchedule?.batchName}
                </Badge>
                {editingSessionId && (
                  <Badge variant="amber" size="sm" className="font-semibold">
                    Editing Mode
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {currentSchedule?.startTime} – {currentSchedule?.endTime}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {currentSchedule?.room}
                </span>
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={handleMarkAllPresent}
              className="text-xs"
              title="Default all students to Present"
            >
              <CheckCheck className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
              Mark All Present
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleResetAttendance}
              className="text-xs text-slate-500 hover:text-slate-700"
              title="Reset all student statuses"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Reset
            </Button>
          </div>
        </div>

        {currentSchedule?.topic && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-indigo-700 dark:text-indigo-300 font-medium">
            Lecture Topic: <strong>{currentSchedule.topic}</strong>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {saveSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5 shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-semibold">{saveSuccessMessage}</span>
        </div>
      )}

      {/* Error Notification */}
      {saveError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span className="font-semibold">{saveError}</span>
        </div>
      )}

      {/* Status Summary & Filter Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Filter Pills with Counts (Requirement 11) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              All ({counts.total})
            </button>
            <button
              onClick={() => setStatusFilter('present')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'present'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              Present {counts.present}
            </button>
            <button
              onClick={() => setStatusFilter('absent')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'absent'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
              Absent {counts.absent}
            </button>
            <button
              onClick={() => setStatusFilter('late')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'late'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              Late {counts.late}
            </button>
            <button
              onClick={() => setStatusFilter('excused')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'excused'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              Excused {counts.excused}
            </button>
          </div>

          {/* Instant Student Search (Requirement 10) & QR Scanner */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, roll, ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <button
              onClick={() => setIsScannerOpen(true)}
              className="shrink-0 p-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-xl transition-colors border border-indigo-200 dark:border-indigo-800 flex items-center justify-center gap-1.5 px-3"
              title="Scan Student QR Code"
            >
              <QrCode className="w-4 h-4" />
              <span className="text-xs font-semibold hidden sm:inline">Scan QR</span>
            </button>
          </div>
        </div>

        {/* Floating Bulk Action Bar (Requirement 9) */}
        {selectedStudentIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/80 animate-in fade-in duration-150">
            <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              {selectedStudentIds.size} student{selectedStudentIds.size > 1 ? 's' : ''} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleBulkSetStatus('present')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                Mark Present
              </button>
              <button
                onClick={() => handleBulkSetStatus('absent')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors"
              >
                Mark Absent
              </button>
              <button
                onClick={() => handleBulkSetStatus('late')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors"
              >
                Mark Late
              </button>
              <button
                onClick={() => handleBulkSetStatus('excused')}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
              >
                Mark Excused
              </button>
              <button
                onClick={() => setSelectedStudentIds(new Set())}
                className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Attendance Students Table (Desktop/Tablet) & Cards (Mobile) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={
                      displayedDrafts.length > 0 &&
                      selectedStudentIds.size === displayedDrafts.length
                    }
                    onChange={() => handleSelectAll(displayedDrafts)}
                    className="w-4 h-4 rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
                <th className="py-3 px-3 w-16 text-center">Roll</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-6 text-center">Status</th>
                <th className="py-3 px-4">Remark / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedDrafts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No students match the current search or status filter.
                  </td>
                </tr>
              ) : (
                displayedDrafts.map((draft) => {
                  const isSelected = selectedStudentIds.has(draft.studentId);
                  const isNoteOpen = activeNoteStudentId === draft.studentId;

                  return (
                    <tr
                      key={draft.studentId}
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-indigo-50/30 dark:bg-indigo-950/20' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(draft.studentId)}
                          className="w-4 h-4 rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </td>

                      {/* Roll Number */}
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {draft.student.rollNumber}
                      </td>

                      {/* Student Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400 shrink-0 border border-slate-200 dark:border-slate-700">
                            {draft.student.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {draft.student.name}
                            </span>
                            <div className="text-[11px] font-mono text-slate-400">
                              {draft.student.studentId}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status Buttons (Large & Accessible, Requirement 7) */}
                      <td className="py-3 px-6">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Present Button */}
                          <button
                            type="button"
                            onClick={() => handleSetStatus(draft.studentId, 'present')}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 ${
                              draft.status === 'present'
                                ? 'bg-emerald-600 text-white ring-2 ring-emerald-500/30 shadow-xs scale-102'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40'
                            }`}
                            title="Mark Present"
                          >
                            <span className="text-emerald-400 font-black">●</span>
                            Present
                          </button>

                          {/* Absent Button */}
                          <button
                            type="button"
                            onClick={() => handleSetStatus(draft.studentId, 'absent')}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 ${
                              draft.status === 'absent'
                                ? 'bg-rose-600 text-white ring-2 ring-rose-500/30 shadow-xs scale-102'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40'
                            }`}
                            title="Mark Absent"
                          >
                            <span className="text-rose-400 font-black">●</span>
                            Absent
                          </button>

                          {/* Late Button */}
                          <button
                            type="button"
                            onClick={() => handleSetStatus(draft.studentId, 'late')}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 ${
                              draft.status === 'late'
                                ? 'bg-amber-600 text-white ring-2 ring-amber-500/30 shadow-xs scale-102'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/40'
                            }`}
                            title="Mark Late"
                          >
                            <span className="text-amber-400 font-black">●</span>
                            Late
                          </button>

                          {/* Excused Button */}
                          <button
                            type="button"
                            onClick={() => handleSetStatus(draft.studentId, 'excused')}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1 ${
                              draft.status === 'excused'
                                ? 'bg-blue-600 text-white ring-2 ring-blue-500/30 shadow-xs scale-102'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40'
                            }`}
                            title="Mark Excused"
                          >
                            <span className="text-blue-400 font-black">●</span>
                            Excused
                          </button>
                        </div>
                        {draft.status === 'absent' && (
                          <div className="mt-1.5 flex items-center">
                            <button
                              type="button"
                              onClick={() => {
                                sendAbsenceAlertWhatsApp({
                                  studentName: draft.student.name,
                                  phone: draft.student.phone,
                                  parentPhone: draft.student.parentPhone,
                                  className: currentSchedule?.className,
                                  batchName: currentSchedule?.batchName,
                                  date: selectedDate,
                                  topic: currentSchedule?.topic,
                                  teacherName: user?.name,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
                              title="Send Absence Alert on WhatsApp"
                            >
                              <MessageCircle className="w-3 h-3 text-emerald-600" />
                              <span>WhatsApp Parent</span>
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Remark / Late Minutes / Excused Details */}
                      <td className="py-3 px-4">
                        <div className="space-y-1.5">
                          {/* Inline late or excuse indicators */}
                          {draft.status === 'late' && (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                Late by:
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={120}
                                value={draft.minutesLate || 10}
                                onChange={(e) =>
                                  handleUpdateStudentDetails(draft.studentId, {
                                    minutesLate: parseInt(e.target.value, 10) || 0,
                                  })
                                }
                                className="w-16 px-2 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/40 text-[11px] font-bold text-amber-900 dark:text-amber-100 text-center"
                              />
                              <span className="text-[10px] text-slate-400">mins</span>
                            </div>
                          )}

                          {draft.status === 'excused' && (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                                Reason:
                              </span>
                              <select
                                value={draft.excuseReason || 'Medical'}
                                onChange={(e) =>
                                  handleUpdateStudentDetails(draft.studentId, {
                                    excuseReason: e.target.value as ExcuseReason,
                                  })
                                }
                                className="px-2 py-0.5 rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/40 text-[11px] font-medium text-blue-900 dark:text-blue-100"
                              >
                                {EXCUSE_REASONS.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Quick Remark input */}
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Optional note / reason..."
                              value={draft.remark || ''}
                              onChange={(e) =>
                                handleUpdateStudentDetails(draft.studentId, {
                                  remark: e.target.value,
                                })
                              }
                              className="w-full max-w-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                            />
                            {/* Quick chip popover button */}
                            <button
                              type="button"
                              onClick={() =>
                                setActiveNoteStudentId(isNoteOpen ? null : draft.studentId)
                              }
                              className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
                              title="Select standard remarks"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Quick Remark Chips Popup */}
                          {isNoteOpen && (
                            <div className="flex flex-wrap gap-1 p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-in fade-in duration-100">
                              {QUICK_REMARKS.map((qText) => (
                                <button
                                  key={qText}
                                  type="button"
                                  onClick={() => {
                                    handleUpdateStudentDetails(draft.studentId, { remark: qText });
                                    setActiveNoteStudentId(null);
                                  }}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:bg-indigo-50 hover:border-indigo-300 transition-colors"
                                >
                                  {qText}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View (Requirement 39) */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {displayedDrafts.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No students match the filter.
            </div>
          ) : (
            displayedDrafts.map((draft) => {
              const isSelected = selectedStudentIds.has(draft.studentId);

              return (
                <div
                  key={draft.studentId}
                  className={`p-4 space-y-3 ${
                    isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(draft.studentId)}
                        className="w-4 h-4 rounded-sm border-slate-300 text-indigo-600"
                      />
                      <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-indigo-600">
                        {draft.student.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>{draft.student.name}</span>
                          <span className="font-mono text-[10px] text-slate-500">
                            #{draft.student.rollNumber}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {draft.student.studentId}
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant={
                        draft.status === 'present'
                          ? 'emerald'
                          : draft.status === 'absent'
                          ? 'rose'
                          : draft.status === 'late'
                          ? 'amber'
                          : 'blue'
                      }
                      size="sm"
                      className="capitalize font-bold text-[10px]"
                    >
                      {draft.status}
                    </Badge>
                  </div>

                  {/* Mobile One-Tap Status Controls */}
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSetStatus(draft.studentId, 'present')}
                      className={`py-2 rounded-xl text-[11px] font-bold transition-all ${
                        draft.status === 'present'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetStatus(draft.studentId, 'absent')}
                      className={`py-2 rounded-xl text-[11px] font-bold transition-all ${
                        draft.status === 'absent'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Absent
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetStatus(draft.studentId, 'late')}
                      className={`py-2 rounded-xl text-[11px] font-bold transition-all ${
                        draft.status === 'late'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Late
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetStatus(draft.studentId, 'excused')}
                      className={`py-2 rounded-xl text-[11px] font-bold transition-all ${
                        draft.status === 'excused'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Excused
                    </button>
                  </div>

                  {draft.status === 'absent' && (
                    <button
                      type="button"
                      onClick={() => {
                        sendAbsenceAlertWhatsApp({
                          studentName: draft.student.name,
                          phone: draft.student.phone,
                          parentPhone: draft.student.parentPhone,
                          className: currentSchedule?.className,
                          batchName: currentSchedule?.batchName,
                          date: selectedDate,
                          topic: currentSchedule?.topic,
                          teacherName: user?.name,
                        });
                      }}
                      className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp Absence Alert to Parent</span>
                    </button>
                  )}

                  {/* Optional Note / Remarks */}
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      placeholder="Remark / reason (e.g. Fever, 15 min late)..."
                      value={draft.remark || ''}
                      onChange={(e) =>
                        handleUpdateStudentDetails(draft.studentId, {
                          remark: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Save Attendance Sticky Footer (Requirement 15) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg sticky bottom-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Verification Summary */}
        <div>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
            Attendance Verification Summary
          </span>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {counts.present} Present
            </span>
            <span>•</span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {counts.absent} Absent
            </span>
            <span>•</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {counts.late} Late
            </span>
            <span>•</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {counts.excused} Excused
            </span>
            <span>•</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              Total: {counts.total} Students
            </span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setIsSessionActive(false)}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSave}
            disabled={isSaving}
            className="text-xs font-bold shadow-sm"
          >
            <Save className="w-4 h-4 mr-1.5" />
            {isSaving ? 'Saving Attendance...' : 'Save Attendance'}
          </Button>
        </div>
      </div>
    </div>
  );
};
