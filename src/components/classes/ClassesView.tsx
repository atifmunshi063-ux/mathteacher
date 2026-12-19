/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Users,
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  Layers,
  CalendarPlus,
  RefreshCw,
  Archive,
  ArrowRight,
  Cloud,
  Loader2,
  Folder,
} from 'lucide-react';
import { useTeaching } from '../../teaching/useTeaching';
import { ClassItem, BatchItem, AcademicClassLevel, ClassStatusType } from '../../teaching/types';
import { connectGoogleDrive, isGoogleDriveConnected } from '../../services/googleDriveService';
import { syncBatchWithGoogleDrive, syncAllBatchesWithGoogleDrive } from '../../teaching/teachingService';
import { ClassCard } from './ClassCard';
import { BatchCard } from './BatchCard';
import { JoinRequestsWidget } from '../dashboard/JoinRequestsWidget';
import { CreateEditClassModal } from './CreateEditClassModal';
import { CreateEditBatchModal } from './CreateEditBatchModal';
import { AddStudentsToBatchModal } from './AddStudentsToBatchModal';
import { BatchDetailsView } from './BatchDetailsView';
import { CreateScheduleModal } from '../routine/CreateScheduleModal';
import { NextClassWidget } from '../routine/NextClassWidget';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { RoutineView } from '../routine/RoutineView';
import { StudentsView } from '../views/StudentsView';
import { useAuth } from '../../context/AuthContext';

interface ClassesViewProps {
  initialTab?: 'batches' | 'students' | 'schedule';
  selectedBatchId?: string | null;
  onSelectBatchId?: (batchId: string | null) => void;
  onNavigateToRoutine?: () => void;
  onNavigateToStudent?: (studentId: string) => void;
  onNavigateToAttendance?: () => void;
  onNavigateToFees?: () => void;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  initialTab = 'batches',
  selectedBatchId,
  onSelectBatchId,
  onNavigateToRoutine,
  onNavigateToStudent,
  onNavigateToAttendance,
  onNavigateToFees,
}) => {
  const [activeMainTab, setActiveMainTab] = useState<'batches' | 'students' | 'schedule'>(initialTab);
  const { user } = useAuth();
  const {
    classes,
    batches,
    stats,
    nextClass,
    createClass,
    updateClass,
    archiveClass,
    createBatch,
    updateBatch,
    deleteBatch,
    addStudentsToBatch,
    removeStudentFromBatch,
    createSchedule,
  } = useTeaching();

  // Active sub-tab: 'classes' or 'batches'
  const [activeSubTab, setActiveSubTab] = useState<'classes' | 'batches'>('batches');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<string>('all');

  // Modals state
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<BatchItem | null>(null);

  const [batchForStudentAdd, setBatchForStudentAdd] = useState<BatchItem | null>(null);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [schedulingClassId, setSchedulingClassId] = useState<string | undefined>(undefined);

  // Google Drive Sync State
  const [isSyncingAllDrive, setIsSyncingAllDrive] = useState(false);
  const [syncingBatchId, setSyncingBatchId] = useState<string | null>(null);
  const [driveNotification, setDriveNotification] = useState<string | null>(null);

  const handleSyncAllDrive = async () => {
    setIsSyncingAllDrive(true);
    setDriveNotification(null);
    try {
      if (!isGoogleDriveConnected()) {
        await connectGoogleDrive();
      }
      const res = await syncAllBatchesWithGoogleDrive();
      setDriveNotification(`Successfully synced ${res.count} batches to Google Drive (MathTeacher Workspace)!`);
      setTimeout(() => setDriveNotification(null), 5000);
    } catch (err: any) {
      console.error('Drive sync error:', err);
      setDriveNotification(err?.message || 'Failed to sync with Google Drive.');
      setTimeout(() => setDriveNotification(null), 5000);
    } finally {
      setIsSyncingAllDrive(false);
    }
  };

  const handleSyncSingleBatchDrive = async (b: BatchItem) => {
    setSyncingBatchId(b.id);
    try {
      if (!isGoogleDriveConnected()) {
        await connectGoogleDrive();
      }
      await syncBatchWithGoogleDrive(b.id);
    } catch (err: any) {
      console.error('Drive sync single batch error:', err);
      setDriveNotification(err?.message || 'Failed to sync batch folder to Google Drive.');
    } finally {
      setSyncingBatchId(null);
    }
  };

  // If a batch is selected for deep details view (`/batches/:batchId`)
  const activeBatchDetail = useMemo(() => {
    if (!selectedBatchId) return null;
    return batches.find((b) => b.id === selectedBatchId) || null;
  }, [selectedBatchId, batches]);

  const activeBatchClass = useMemo(() => {
    if (!activeBatchDetail) return undefined;
    return classes.find((c) => c.id === activeBatchDetail.classId);
  }, [activeBatchDetail, classes]);

  // Filtered classes
  const filteredClasses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return classes.filter((cls) => {
      const matchSearch =
        !q ||
        cls.name.toLowerCase().includes(q) ||
        cls.academicClass.toLowerCase().includes(q) ||
        cls.room?.toLowerCase().includes(q) ||
        cls.description?.toLowerCase().includes(q);

      const matchClass = classFilter === 'all' || cls.academicClass === classFilter;
      const matchStatus = statusFilter === 'all' || cls.status === statusFilter;

      return matchSearch && matchClass && matchStatus;
    });
  }, [classes, searchQuery, classFilter, statusFilter]);

  // Filtered batches
  const filteredBatches = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return batches.filter((b) => {
      const matchSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.className.toLowerCase().includes(q) ||
        b.room?.toLowerCase().includes(q);

      const matchClass = classFilter === 'all' || b.className === classFilter;
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      const matchDay = dayFilter === 'all' || (b.days && b.days.includes(dayFilter as any));

      return matchSearch && matchClass && matchStatus && matchDay;
    });
  }, [batches, searchQuery, classFilter, statusFilter, dayFilter]);

  // Handler for saving class
  const handleSaveClass = (data: Partial<ClassItem>) => {
    if (editingClass) {
      updateClass(editingClass.id, data);
    } else {
      createClass(data);
    }
    setEditingClass(null);
  };

  // Handler for saving batch
  const handleSaveBatch = async (data: Partial<BatchItem>) => {
    if (editingBatch) {
      updateBatch(editingBatch.id, data);
    } else {
      const res = createBatch(data);
      if (res?.success && res?.batchItem) {
        // Automatically create Google Drive folders for this newly created batch
        try {
          if (isGoogleDriveConnected()) {
            await syncBatchWithGoogleDrive(res.batchItem.id);
          }
        } catch (err) {
          console.warn('Auto Drive creation on new batch failed:', err);
        }
      }
    }
    setEditingBatch(null);
  };

  // If viewing a specific batch detail view
  if (activeBatchDetail) {
    return (
      <BatchDetailsView
        batch={activeBatchDetail}
        classItem={activeBatchClass}
        onBack={() => onSelectBatchId ? onSelectBatchId(null) : undefined}
        onAddStudents={(studentIds) => addStudentsToBatch(activeBatchDetail.id, studentIds)}
        onRemoveStudent={(studentId) => removeStudentFromBatch(activeBatchDetail.id, studentId)}
        onNavigateToStudent={onNavigateToStudent}
        onNavigateToAttendance={onNavigateToAttendance}
        onNavigateToFees={onNavigateToFees}
        onScheduleForBatch={() => {
          setSchedulingClassId(activeBatchDetail.classId);
          setIsScheduleModalOpen(true);
        }}
      />
    );
  }

  const renderTopTabs = () => {
    if (user?.role === 'STUDENT' || user?.role === 'student') return null;
    return (
      <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
      <button
        onClick={() => setActiveMainTab('batches')}
        className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
          activeMainTab === 'batches'
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>Batches</span>
      </button>

      <button
        onClick={() => setActiveMainTab('students')}
        className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
          activeMainTab === 'students'
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Users className="w-3.5 h-3.5" />
        <span>Student Roster</span>
      </button>

      <button
        onClick={() => setActiveMainTab('schedule')}
        className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
          activeMainTab === 'schedule'
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Calendar className="w-3.5 h-3.5" />
        <span>Schedule & Timetable</span>
      </button>
    </div>
    );
  };

  if (activeMainTab === 'students') {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Batches
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage student enrollment rosters across all batches.
            </p>
          </div>
          {renderTopTabs()}
        </div>
        <StudentsView />
      </div>
    );
  }

  if (activeMainTab === 'schedule') {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 p-4.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Batches
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Integrated weekly routine and timetable operations.
            </p>
          </div>
          {renderTopTabs()}
        </div>
        <RoutineView
          onNavigateToBatch={(batchId) => {
            onSelectBatchId?.(batchId);
            setActiveMainTab('batches');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
              Teaching Hub
            </span>
            <span className="text-xs text-slate-400">Batch & Timetable Operations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Batches
          </h1>
          <div className="mt-2.5">
            {renderTopTabs()}
          </div>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            id="btn-sync-drive-top"
            variant="outline"
            size="sm"
            onClick={handleSyncAllDrive}
            disabled={isSyncingAllDrive}
            className="border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            icon={isSyncingAllDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> : <Cloud className="w-3.5 h-3.5 text-blue-600" />}
          >
            {isSyncingAllDrive ? 'Syncing Drive...' : isGoogleDriveConnected() ? 'Sync Google Drive' : 'Connect Google Drive'}
          </Button>

          <Button
            id="btn-schedule-class-top"
            variant="outline"
            size="sm"
            onClick={() => {
              setSchedulingClassId(undefined);
              setIsScheduleModalOpen(true);
            }}
            icon={<CalendarPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
          >
            Schedule Session
          </Button>

          <Button
            id="btn-create-batch-top"
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingBatch(null);
              setIsBatchModalOpen(true);
            }}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Create Batch
          </Button>
        </div>
      </div>

      {driveNotification && (
        <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl text-xs text-blue-800 dark:text-blue-200 flex items-center gap-2 animate-in fade-in duration-200">
          <Cloud className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{driveNotification}</span>
        </div>
      )}

      {/* Next Class Live Highlight Widget */}
      <NextClassWidget
        nextClass={nextClass}
        onViewRoutine={onNavigateToRoutine || (() => setActiveMainTab('schedule'))}
      />

      {/* 4 Teaching Overview Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Batches */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Total Batches</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {batches.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Active student cohorts
          </div>
        </div>

        {/* Active Batches */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Active Batches</span>
            <Layers className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {batches.filter((b) => b.status === 'active').length}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            Currently running cohorts
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">Today's Sessions</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.todayClasses}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Scheduled teaching sessions today
          </div>
        </div>

        {/* This Week */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span className="font-medium">This Week</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100">
            {stats.thisWeekClasses}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Total active timetable periods
          </div>
        </div>
      </div>

      {/* Header and counter for Batches */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            All Batches ({batches.length})
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          {filteredBatches.length} matching
        </span>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search batches by name, grade, timing..."
              className="w-full text-xs pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Academic Grade Filter */}
          <div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Academic Grades</option>
              <option value="Class 8">Class 8</option>
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="full">Batch Full</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Filter by Day:</span>
          {['all', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
            <button
              key={d}
              onClick={() => setDayFilter(d)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                dayFilter === d
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {d === 'all' ? 'All Days' : d.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Join Requests Widget */}
      <div className="mb-6">
        <JoinRequestsWidget forceVisible={true} />
      </div>

      {/* Batches Grid */}
      <div>
        {filteredBatches.length === 0 ? (
          <EmptyState
            id="batches-empty-state"
            icon={<Users className="w-6 h-6 text-slate-400" />}
            title="No Batches Found"
            description="No batches matched your criteria. Create a batch cohort to organize timetable timings and students."
            actionLabel="Create Batch"
            onAction={() => {
              setEditingBatch(null);
              setIsBatchModalOpen(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBatches.map((b) => (
              <BatchCard
                key={b.id}
                batch={b}
                onViewDetails={(batch) => {
                  if (onSelectBatchId) {
                    onSelectBatchId(batch.id);
                  }
                }}
                onEdit={(batch) => {
                  setEditingBatch(batch);
                  setIsBatchModalOpen(true);
                }}
                onAddStudents={(batch) => {
                  setBatchForStudentAdd(batch);
                }}
                onDelete={(batch) => {
                  deleteBatch(batch.id);
                }}
                onSyncDrive={handleSyncSingleBatchDrive}
                isSyncingDrive={syncingBatchId === b.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Batch Modal */}
      {isBatchModalOpen && (
        <CreateEditBatchModal
          isOpen={isBatchModalOpen}
          onClose={() => {
            setIsBatchModalOpen(false);
            setEditingBatch(null);
          }}
          onSave={handleSaveBatch}
          initialBatch={editingBatch}
          availableClasses={classes}
        />
      )}

      {/* Add Students to Batch Modal */}
      {batchForStudentAdd && (
        <AddStudentsToBatchModal
          isOpen={Boolean(batchForStudentAdd)}
          onClose={() => setBatchForStudentAdd(null)}
          batch={batchForStudentAdd}
          onAddStudents={(studentIds) => {
            addStudentsToBatch(batchForStudentAdd.id, studentIds);
            setBatchForStudentAdd(null);
          }}
        />
      )}

      {/* Schedule Class Modal */}
      {isScheduleModalOpen && (
        <CreateScheduleModal
          isOpen={isScheduleModalOpen}
          onClose={() => setIsScheduleModalOpen(false)}
          onSave={(data) => {
            createSchedule(data);
            setIsScheduleModalOpen(false);
          }}
          availableClasses={classes}
          availableBatches={batches}
          defaultClassId={schedulingClassId}
        />
      )}
    </div>
  );
};
