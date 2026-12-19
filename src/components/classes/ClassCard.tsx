/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Users,
  Clock,
  Calendar,
  MapPin,
  BookOpen,
  CalendarPlus,
  Archive,
  Edit,
  Eye,
} from 'lucide-react';
import { ClassItem, BatchItem } from '../../teaching/types';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface ClassCardProps {
  classItem: ClassItem;
  batches: BatchItem[];
  onView: (classItem: ClassItem) => void;
  onEdit: (classItem: ClassItem) => void;
  onSchedule: (classItem: ClassItem) => void;
  onArchive: (classItem: ClassItem) => void;
}

export const ClassCard: React.FC<ClassCardProps> = ({
  classItem,
  batches,
  onView,
  onEdit,
  onSchedule,
  onArchive,
}) => {
  // Find linked batches
  const linkedBatches = batches.filter(
    (b) => classItem.batchIds.includes(b.id) || b.classId === classItem.id
  );

  // Compute total students enrolled in this class across its batches
  const totalStudents = linkedBatches.reduce((acc, b) => acc + (b.studentIds?.length || 0), 0);

  // Derive schedule days summary
  const allDays = Array.from(
    new Set(linkedBatches.flatMap((b) => b.days || []))
  );
  const scheduleSummary = allDays.length > 0
    ? allDays.map((d) => d.slice(0, 3)).join(' / ')
    : 'Not Scheduled';

  // Time range summary
  const timings = linkedBatches.map((b) => `${b.startTime} – ${b.endTime}`);
  const timeSummary = timings.length > 0 ? timings[0] : 'Flexible';

  const getStatusBadge = () => {
    switch (classItem.status) {
      case 'active':
        return <Badge variant="emerald" size="sm">Active</Badge>;
      case 'inactive':
        return <Badge variant="amber" size="sm">Inactive</Badge>;
      case 'archived':
        return <Badge variant="slate" size="sm">Archived</Badge>;
      default:
        return null;
    }
  };

  return (
    <div
      id={`class-card-${classItem.id}`}
      className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-xs transition-all duration-200 flex flex-col justify-between group"
    >
      {/* Top Header: Class Name, Grade & Status */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                {classItem.academicClass}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {classItem.subject}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {classItem.name}
            </h3>
          </div>
          <div className="shrink-0">{getStatusBadge()}</div>
        </div>

        {classItem.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
            {classItem.description}
          </p>
        )}

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 gap-2.5 py-3 border-y border-slate-100 dark:border-slate-800/80 mb-4 text-xs">
          {/* Batches Info */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <div className="truncate">
              <span className="text-slate-400 text-[11px] block">Batches</span>
              <strong className="font-semibold">
                {linkedBatches.length > 0
                  ? `${linkedBatches.length} Batch${linkedBatches.length > 1 ? 'es' : ''}`
                  : 'No Batches'}
              </strong>
            </div>
          </div>

          {/* Students Count */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <div className="truncate">
              <span className="text-slate-400 text-[11px] block">Enrolled</span>
              <strong className="font-semibold font-mono">
                {totalStudents}
              </strong>
              <span className="text-slate-400 text-[11px]"> / {classItem.maxStudents} cap</span>
            </div>
          </div>

          {/* Schedule */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <div className="truncate">
              <span className="text-slate-400 text-[11px] block">Schedule</span>
              <span className="font-medium truncate">{scheduleSummary}</span>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <div className="truncate">
              <span className="text-slate-400 text-[11px] block">Timing</span>
              <span className="font-medium font-mono text-[11px] truncate">{timeSummary}</span>
            </div>
          </div>
        </div>

        {/* Room & Batches tags */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{classItem.room || 'Room unassigned'}</span>
          </div>

          {linkedBatches.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {linkedBatches.map((b) => (
                <span
                  key={b.id}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-[180px]"
                  title={b.name}
                >
                  {b.name} ({b.studentIds?.length || 0})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1">
          <Button
            id={`btn-view-class-${classItem.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onView(classItem)}
            icon={<Eye className="w-3.5 h-3.5" />}
          >
            View
          </Button>
          <Button
            id={`btn-edit-class-${classItem.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onEdit(classItem)}
            icon={<Edit className="w-3.5 h-3.5" />}
          >
            Edit
          </Button>
          <Button
            id={`btn-schedule-class-${classItem.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onSchedule(classItem)}
            icon={<CalendarPlus className="w-3.5 h-3.5 text-indigo-500" />}
          >
            Schedule
          </Button>
        </div>

        {classItem.status !== 'archived' && (
          <Button
            id={`btn-archive-class-${classItem.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onArchive(classItem)}
            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
            title="Archive Class"
            icon={<Archive className="w-3.5 h-3.5" />}
          >
            Archive
          </Button>
        )}
      </div>
    </div>
  );
};
