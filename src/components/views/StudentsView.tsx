/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserCheck,
  Archive,
  Layers,
  Search,
  Filter,
  X,
  Plus,
  Download,
  Upload,
  Eye,
  Edit2,
  RotateCcw,
  FileText,
  Phone,
  Mail,
  GraduationCap,
  Clock,
  Trash2,
  CheckSquare,
  Square,
  AlertCircle,
  MoreVertical,
  Check,
  MessageCircle,
} from 'lucide-react';
import { generateWhatsAppLink } from '../../utils/whatsapp';
import { useStudents } from '../../students/useStudents';
import { Student, Batch, StudentFormData } from '../../students/types';
import {
  createStudent,
  updateStudent,
  exportStudentsToCSV,
  downloadCSV,
  resetStudentDatabaseToDefault,
} from '../../students/service';
import { Button } from '../common/Button';
import { Toast, ToastMessage } from '../common/Toast';
import { TableSkeleton } from '../common/Skeleton';
import { AddEditStudentModal } from '../students/AddEditStudentModal';
import { ArchiveConfirmationModal } from '../students/ArchiveConfirmationModal';
import { SuspendConfirmationModal } from '../students/SuspendConfirmationModal';
import { DeleteProtectionModal } from '../students/DeleteProtectionModal';
import { ImportStudentsModal } from '../students/ImportStudentsModal';
import { AddNoteModal } from '../students/AddNoteModal';
import { BulkActionModal } from '../students/BulkActionModal';
import { StudentProfileView } from '../students/StudentProfileView';

const CLASS_FILTER_OPTIONS = ['all', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

interface StudentsViewProps {
  onNavigateHome?: () => void;
  initialSelectedStudentId?: string | null;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  initialSelectedStudentId,
}) => {
  const {
    students,
    batches,
    stats,
    filters,
    filteredStudents,
    selectedStudentIds,
    isLoading,
    isAllSelected,
    updateFilter,
    resetFilters,
    toggleSelectStudent,
    selectAll,
    clearSelection,
    archiveStudent,
    restoreStudent,
    suspendStudent,
    unsuspendStudent,
    deleteStudent,
    bulkArchive,
    bulkUpdateClass,
    bulkUpdateBatch,
    addNote,
  } = useStudents();

  // Active view: List vs Profile
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(
    initialSelectedStudentId || null
  );

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 25;

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredStudents.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredStudents, currentPage]);

  const totalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE);

  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [studentToArchive, setStudentToArchive] = useState<Student | null>(null);
  const [isBulkArchiveMode, setIsBulkArchiveMode] = useState(false);

  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [studentToSuspend, setStudentToSuspend] = useState<Student | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteTargetStudent, setNoteTargetStudent] = useState<Student | null>(null);

  const [isBulkActionModalOpen, setIsBulkActionModalOpen] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', title: string, message?: string) => {
    setToast({
      id: String(Date.now()),
      type,
      title,
      message,
    });
  };

  // Find currently viewed student
  const activeViewedStudent = viewingStudentId
    ? students.find((s) => s.id === viewingStudentId || s.studentId === viewingStudentId)
    : null;

  // Handlers for Add/Edit
  const handleOpenAdd = () => {
    setEditingStudent(null);
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setIsAddEditOpen(true);
  };

  const handleSaveStudent = (data: StudentFormData, isEdit: boolean) => {
    const batch = batches.find((b) => b.id === data.batchId);
    const batchName = batch ? batch.name : 'Morning Batch';

    if (isEdit && editingStudent) {
      const res = updateStudent(editingStudent.id, {
        name: data.name,
        rollNumber: data.rollNumber,
        className: data.className,
        batchId: data.batchId,
        batchName,
        phone: data.phone,
        email: data.email || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        gender: data.gender,
        address: data.address || undefined,
        parentName: data.parentName || undefined,
        parentRelationship: data.parentRelationship,
        parentPhone: data.parentPhone || undefined,
        parentEmail: data.parentEmail || undefined,
        admissionDate: data.admissionDate,
        photoUrl: data.photoUrl || undefined,
        notes: data.notes || undefined,
      });

      if (res.success) {
        showToast('success', 'Student Updated', `Successfully updated records for ${data.name}.`);
        setIsAddEditOpen(false);
      } else {
        showToast('error', 'Update Failed', res.error);
      }
    } else {
      const res = createStudent({
        studentId: data.studentId,
        name: data.name,
        rollNumber: data.rollNumber,
        className: data.className,
        batchId: data.batchId,
        batchName,
        phone: data.phone,
        email: data.email || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        gender: data.gender,
        address: data.address || undefined,
        parentName: data.parentName || undefined,
        parentRelationship: data.parentRelationship,
        parentPhone: data.parentPhone || undefined,
        parentEmail: data.parentEmail || undefined,
        admissionDate: data.admissionDate,
        photoUrl: data.photoUrl || undefined,
        notes: data.notes || undefined,
        status: 'active',
      });

      if (res.success && res.student) {
        showToast(
          'success',
          'Student Enrolled',
          `${res.student.name} enrolled with ID ${res.student.studentId}.`
        );
        setIsAddEditOpen(false);
      } else {
        showToast('error', 'Enrollment Failed', res.error);
      }
    }
  };

  // Handlers for Archive / Restore
  const handleRequestArchive = (student: Student) => {
    setStudentToArchive(student);
    setIsBulkArchiveMode(false);
    setIsArchiveModalOpen(true);
  };

  const handleRequestBulkArchive = () => {
    setIsBulkArchiveMode(true);
    setStudentToArchive(null);
    setIsArchiveModalOpen(true);
  };

  const handleConfirmArchive = () => {
    if (isBulkArchiveMode) {
      const res = bulkArchive(selectedStudentIds);
      showToast('success', 'Students Archived', `${res.count} student(s) archived successfully.`);
      clearSelection();
    } else if (studentToArchive) {
      archiveStudent(studentToArchive.id);
      showToast('success', 'Student Archived', `${studentToArchive.name} moved to archive.`);
    }
  };

  const handleRestore = (student: Student) => {
    restoreStudent(student.id);
    showToast('success', 'Student Restored', `${student.name} is now active.`);
  };

  // Handlers for Suspend / Unsuspend
  const handleRequestSuspend = (student: Student) => {
    setStudentToSuspend(student);
    setIsSuspendModalOpen(true);
  };

  const handleConfirmSuspend = (reason: string) => {
    if (studentToSuspend) {
      suspendStudent(studentToSuspend.id, reason);
      showToast('error', 'Student Suspended', `${studentToSuspend.name}'s portal access has been locked.`);
      setStudentToSuspend(null);
    }
  };

  const handleUnsuspend = (student: Student) => {
    unsuspendStudent(student.id);
    showToast('success', 'Student Reactivated', `${student.name}'s portal access has been restored.`);
  };

  // Handler for Permanent Delete Protection
  const handleRequestDelete = (student: Student) => {
    setStudentToDelete(student);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (studentToDelete) {
      deleteStudent(studentToDelete.id);
      showToast(
        'info',
        'Record Permanently Removed',
        `${studentToDelete.name} has been deleted from records.`
      );
      if (viewingStudentId === studentToDelete.id) {
        setViewingStudentId(null);
      }
      setStudentToDelete(null);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const listToExport = selectedStudentIds.length > 0
      ? students.filter((s) => selectedStudentIds.includes(s.id))
      : filteredStudents;

    const csvData = exportStudentsToCSV(listToExport);
    const dateStr = new Date().toISOString().split('T')[0];
    downloadCSV(`mathematics_students_${dateStr}.csv`, csvData);
    showToast('success', 'Export Complete', `Exported ${listToExport.length} student records to CSV.`);
  };

  // Note Modal
  const handleOpenNoteModal = (student: Student) => {
    setNoteTargetStudent(student);
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = (text: string) => {
    if (noteTargetStudent) {
      addNote(noteTargetStudent.id, text);
      showToast('success', 'Note Saved', `Teacher note added to ${noteTargetStudent.name}.`);
      setNoteTargetStudent(null);
    }
  };

  // Bulk class/batch apply
  const handleApplyBulkClass = (newClass: string) => {
    const res = bulkUpdateClass(selectedStudentIds, newClass);
    showToast('success', 'Class Updated', `Updated class to ${newClass} for ${res.count} students.`);
    clearSelection();
  };

  const handleApplyBulkBatch = (newBatchId: string, newBatchName: string) => {
    const res = bulkUpdateBatch(selectedStudentIds, newBatchId, newBatchName);
    showToast('success', 'Batch Updated', `Updated batch to ${newBatchName} for ${res.count} students.`);
    clearSelection();
  };

  // Check if any filter is non-default
  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.className !== 'all' ||
    filters.batchId !== 'all' ||
    filters.status !== 'active' ||
    filters.gender !== 'all';

  // If viewing single student profile
  if (activeViewedStudent) {
    return (
      <div className="space-y-6">
        <StudentProfileView
          student={activeViewedStudent}
          batches={batches}
          onBack={() => setViewingStudentId(null)}
          onEdit={handleOpenEdit}
          onArchive={handleRequestArchive}
          onRestore={handleRestore}
          onDeleteRequest={handleRequestDelete}
          onSuspend={handleRequestSuspend}
          onUnsuspend={handleUnsuspend}
          onAddNote={(id, text) => {
            addNote(id, text);
            showToast('success', 'Note Added', 'Teacher note saved successfully.');
          }}
        />

        {/* Reusable Modals */}
        <AddEditStudentModal
          isOpen={isAddEditOpen}
          onClose={() => setIsAddEditOpen(false)}
          onSave={handleSaveStudent}
          studentToEdit={editingStudent}
          batches={batches}
        />

        <ArchiveConfirmationModal
          isOpen={isArchiveModalOpen}
          onClose={() => setIsArchiveModalOpen(false)}
          onConfirm={handleConfirmArchive}
          studentName={studentToArchive?.name}
          isBulk={false}
        />

        <SuspendConfirmationModal
          isOpen={isSuspendModalOpen}
          onClose={() => setIsSuspendModalOpen(false)}
          onConfirm={handleConfirmSuspend}
          studentName={studentToSuspend?.name}
        />

        <DeleteProtectionModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirmDelete={handleConfirmDelete}
          studentName={studentToDelete?.name || ''}
          studentId={studentToDelete?.studentId || ''}
        />

        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  return (
    <div id="students-management-view" className="space-y-6 max-w-7xl mx-auto py-2">
      {/* 1. Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Student Management</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/60 dark:border-indigo-800/60">
              Core Roster
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Central mathematics roster, timetable batch organization, parent contacts, and student records
          </p>
        </div>

        {/* Global actions: Export, Import, Add */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsImportModalOpen(true)}
            icon={<Upload className="w-3.5 h-3.5" />}
          >
            Import CSV
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAdd}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Student
          </Button>
        </div>
      </div>

      {/* 2. Dynamic Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Students */}
        <button
          type="button"
          onClick={() => updateFilter('status', 'all')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            filters.status === 'all'
              ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800 ring-2 ring-indigo-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Enrolled</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.total}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">All academic grades</span>
        </button>

        {/* Active Students */}
        <button
          type="button"
          onClick={() => updateFilter('status', 'active')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            filters.status === 'active'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 ring-2 ring-emerald-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Students</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {stats.active}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Attending classes</span>
        </button>

        {/* Suspended Students */}
        <button
          type="button"
          onClick={() => updateFilter('status', 'suspended')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            filters.status === 'suspended'
              ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 ring-2 ring-rose-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Suspended</span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {stats.suspended || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Portal access locked</span>
        </button>

        {/* Archived Students */}
        <button
          type="button"
          onClick={() => updateFilter('status', 'archived')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            filters.status === 'archived'
              ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 ring-2 ring-amber-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Archived</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Archive className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {stats.archived}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Inactive records</span>
        </button>

        {/* Classes & Batches */}
        <div className="p-4 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Batches</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.batchesCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Morning & Evening</span>
        </div>
      </div>

      {/* 3. Search and Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Universal Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by student name, roll number, ID (e.g. MT-2026-001), phone, or parent..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full text-xs pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter('search', '')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Filter Selects */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Class filter */}
            <select
              value={filters.className}
              onChange={(e) => updateFilter('className', e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Classes</option>
              {CLASS_FILTER_OPTIONS.slice(1).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Batch filter */}
            <select
              value={filters.batchId}
              onChange={(e) => updateFilter('batchId', e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 max-w-[190px] truncate"
            >
              <option value="all">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value as any)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
              <option value="archived">Archived Only</option>
            </select>

            {/* Gender filter */}
            <select
              value={filters.gender}
              onChange={(e) => updateFilter('gender', e.target.value as any)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>

            {/* Reset Filters button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline px-2 py-1 cursor-pointer font-medium"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* 4. Bulk Action Floating / Sticky Bar */}
        {selectedStudentIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/80 rounded-xl text-xs">
            <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-semibold">
              <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{selectedStudentIds.length} student{selectedStudentIds.length > 1 ? 's' : ''} selected</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBulkActionModalOpen(true)}
                icon={<Layers className="w-3.5 h-3.5" />}
              >
                Change Class / Batch
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRequestBulkArchive}
                icon={<Archive className="w-3.5 h-3.5 text-amber-500" />}
              >
                Bulk Archive
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={clearSelection}
              >
                Clear Selection
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Student List Roster */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
        {/* Results summary header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500">
          <div>
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredStudents.length}</strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{students.length}</strong> students
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={isAllSelected ? clearSelection : selectAll}
              className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
            >
              {isAllSelected ? 'Deselect All' : 'Select All Visible'}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="p-4">
            <TableSkeleton />
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              No students match your filter criteria
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Try adjusting your search terms, changing the batch/class filter, or enrolling a new student.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Clear Filters
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={handleOpenAdd} icon={<Plus className="w-4 h-4" />}>
                Add Student
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-850/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-5 w-10">
                      <button
                        type="button"
                        onClick={isAllSelected ? clearSelection : selectAll}
                        aria-label="Select all"
                        className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        {isAllSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-3.5">Student Details</th>
                    <th className="p-3.5">Class & Roll</th>
                    <th className="p-3.5">Batch Schedule</th>
                    <th className="p-3.5">Parent / Contact</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedStudents.map((student) => {
                    const isSelected = selectedStudentIds.includes(student.id);
                    const initials = student.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr
                        key={student.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                          isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="p-3.5 pl-5">
                          <button
                            type="button"
                            onClick={() => toggleSelectStudent(student.id)}
                            className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            aria-label={`Select ${student.name}`}
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* Student Name & ID */}
                        <td className="p-3.5">
                          <div
                            onClick={() => setViewingStudentId(student.id)}
                            className="flex items-center gap-3 cursor-pointer group"
                          >
                            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 transition-transform">
                              {student.photoUrl ? (
                                <img
                                  src={student.photoUrl}
                                  alt={student.name}
                                  className="w-full h-full object-cover rounded-xl"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <span>{initials}</span>
                              )}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                {student.name}
                              </div>
                              <div className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                                <span>{student.studentId}</span>
                                {student.email && (
                                  <>
                                    <span>•</span>
                                    <span className="truncate max-w-[130px]">{student.email}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Class & Roll */}
                        <td className="p-3.5">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {student.className}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Roll #{student.rollNumber}
                          </div>
                        </td>

                        {/* Batch */}
                        <td className="p-3.5">
                          <div className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[190px]">
                            {student.batchName}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Regular Schedule</span>
                          </div>
                        </td>

                        {/* Parent & Contact */}
                        <td className="p-3.5">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">
                            {student.parentName || 'Parent / Guardian'}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{student.phone}</span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="p-3.5">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-block ${
                              student.status === 'active'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80'
                                : student.status === 'suspended'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 font-bold animate-pulse'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {student.status === 'active' ? 'Active' : student.status === 'suspended' ? 'Suspended' : 'Archived'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="p-3.5 pr-5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* View Profile */}
                            <button
                              type="button"
                              onClick={() => setViewingStudentId(student.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="View Student Profile"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* WhatsApp Message */}
                            {student.phone && (
                              <a
                                href={generateWhatsAppLink(student.phone, `Hi ${student.name.split(' ')[0]}, `)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer inline-flex"
                                title="Message on WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(student)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Edit Student Information"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Add Note */}
                            <button
                              type="button"
                              onClick={() => handleOpenNoteModal(student)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="Add Teacher Note"
                            >
                              <FileText className="w-4 h-4" />
                            </button>

                            {/* Suspend or Reactivate */}
                            {student.status === 'suspended' ? (
                              <button
                                type="button"
                                onClick={() => handleUnsuspend(student)}
                                className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                                title="Reactivate / Unsuspend Student"
                              >
                                <UserCheck className="w-4 h-4" />
                              </button>
                            ) : student.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => handleRequestSuspend(student)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                title="Suspend Student Portal Access"
                              >
                                <AlertCircle className="w-4 h-4 text-rose-500" />
                              </button>
                            ) : null}

                            {/* Archive or Restore */}
                            {student.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => handleRequestArchive(student)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                                title="Archive Student"
                              >
                                <Archive className="w-4 h-4" />
                              </button>
                            ) : student.status === 'archived' ? (
                              <button
                                type="button"
                                onClick={() => handleRestore(student)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                                title="Restore Student"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            ) : null}

                            {/* Permanent Delete Safe Trigger */}
                            <button
                              type="button"
                              onClick={() => handleRequestDelete(student)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete Record (Safety Lock)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Card Grid View */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedStudents.map((student) => {
                const isSelected = selectedStudentIds.includes(student.id);
                const initials = student.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={student.id}
                    className={`p-4 space-y-3 ${
                      isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectStudent(student.id)}
                          className="cursor-pointer text-slate-400 hover:text-slate-600"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>

                        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                          {initials}
                        </div>

                        <div>
                          <div
                            onClick={() => setViewingStudentId(student.id)}
                            className="font-bold text-sm text-slate-900 dark:text-slate-100 cursor-pointer"
                          >
                            {student.name}
                          </div>
                          <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                            {student.studentId} • Roll #{student.rollNumber}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          student.status === 'active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : student.status === 'suspended'
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                        }`}
                      >
                        {student.status === 'active' ? 'Active' : student.status === 'suspended' ? 'Suspended' : 'Archived'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-850 p-2.5 rounded-xl">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Class & Batch</span>
                        <span className="font-semibold">{student.className}</span>
                        <span className="text-[11px] text-slate-400 block truncate">{student.batchName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Parent Contact</span>
                        <span className="font-semibold truncate block">{student.parentName || 'Parent'}</span>
                        <span className="text-[11px] font-mono text-slate-400">{student.phone}</span>
                      </div>
                    </div>

                    {/* Mobile Quick Action Buttons */}
                    <div className="flex items-center justify-between pt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingStudentId(student.id)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Profile
                      </Button>

                      <div className="flex items-center gap-1">
                        {student.phone && (
                          <a
                            href={generateWhatsAppLink(student.phone, `Hi ${student.name.split(' ')[0]}, `)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer inline-flex"
                            title="Message on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(student)}
                          icon={<Edit2 className="w-3.5 h-3.5" />}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenNoteModal(student)}
                          icon={<FileText className="w-3.5 h-3.5" />}
                        />
                        {/* Suspend or Reactivate */}
                        {student.status === 'suspended' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUnsuspend(student)}
                            icon={<UserCheck className="w-3.5 h-3.5 text-emerald-500" />}
                            title="Reactivate / Unsuspend Student"
                          />
                        ) : student.status === 'active' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRequestSuspend(student)}
                            icon={<AlertCircle className="w-3.5 h-3.5 text-rose-500" />}
                            title="Suspend Student Portal Access"
                          />
                        ) : null}
                        {student.status === 'active' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRequestArchive(student)}
                            icon={<Archive className="w-3.5 h-3.5 text-amber-500" />}
                          />
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRestore(student)}
                            icon={<RotateCcw className="w-3.5 h-3.5 text-emerald-500" />}
                          />
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRequestDelete(student)}
                          icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {/* Pagination Controls Mobile */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500">
                    Page {currentPage} / {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* 6. Modals */}
      <AddEditStudentModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveStudent}
        studentToEdit={editingStudent}
        batches={batches}
      />

      <ArchiveConfirmationModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        onConfirm={handleConfirmArchive}
        studentName={studentToArchive?.name}
        isBulk={isBulkArchiveMode}
        bulkCount={selectedStudentIds.length}
      />

      <SuspendConfirmationModal
        isOpen={isSuspendModalOpen}
        onClose={() => setIsSuspendModalOpen(false)}
        onConfirm={handleConfirmSuspend}
        studentName={studentToSuspend?.name}
      />

      <DeleteProtectionModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirmDelete={handleConfirmDelete}
        studentName={studentToDelete?.name || ''}
        studentId={studentToDelete?.studentId || ''}
      />

      <ImportStudentsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportComplete={(count) => {
          showToast('success', 'Import Successful', `Successfully imported ${count} students.`);
        }}
      />

      <AddNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        onSaveNote={handleSaveNote}
        studentName={noteTargetStudent?.name || ''}
      />

      <BulkActionModal
        isOpen={isBulkActionModalOpen}
        onClose={() => setIsBulkActionModalOpen(false)}
        selectedCount={selectedStudentIds.length}
        batches={batches}
        onApplyClass={handleApplyBulkClass}
        onApplyBatch={handleApplyBulkBatch}
      />

      {/* 7. Toast feedback */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
