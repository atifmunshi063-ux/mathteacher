/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Users,
  Clock,
  Calendar,
  MapPin,
  AlertCircle,
  UserPlus,
  Edit,
  ArrowRight,
  Trash2,
  X,
  Copy,
  Check,
  Folder,
  Cloud,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { BatchItem } from '../../teaching/types';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface BatchCardProps {
  batch: BatchItem;
  onViewDetails: (batch: BatchItem) => void;
  onEdit: (batch: BatchItem) => void;
  onAddStudents: (batch: BatchItem) => void;
  onDelete: (batch: BatchItem) => void;
  onSyncDrive?: (batch: BatchItem) => void;
  isSyncingDrive?: boolean;
}

export const BatchCard: React.FC<BatchCardProps> = ({
  batch,
  onViewDetails,
  onEdit,
  onAddStudents,
  onDelete,
  onSyncDrive,
  isSyncingDrive,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const currentCount = batch.studentIds?.length || 0;
  const isFull = currentCount >= batch.capacity;
  const percentage = Math.min(Math.round((currentCount / batch.capacity) * 100), 100);

  const getStatusBadge = () => {
    if (isFull || batch.status === 'full') {
      return (
        <Badge variant="rose" size="sm">
          <AlertCircle className="w-3 h-3 mr-1" />
          Batch Full
        </Badge>
      );
    }
    switch (batch.status) {
      case 'active':
        return <Badge variant="emerald" size="sm">Active</Badge>;
      case 'completed':
        return <Badge variant="blue" size="sm">Completed</Badge>;
      case 'archived':
        return <Badge variant="slate" size="sm">Archived</Badge>;
      default:
        return <Badge variant="indigo" size="sm">Active</Badge>;
    }
  };

  const daysSummary = batch.days && batch.days.length > 0
    ? batch.days.map((d) => d.slice(0, 3)).join(' • ')
    : 'No days set';

  return (
    <div
      id={`batch-card-${batch.id}`}
      className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-xs transition-all duration-200 flex flex-col justify-between group"
    >
      <div>
        {/* Top Header: Code, Class & Status */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {batch.code}
              </span>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {batch.className}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {batch.name}
            </h3>
          </div>
          <div className="shrink-0">{getStatusBadge()}</div>
        </div>

        {/* Capacity Bar & Counter */}
        <div className="mt-3.5 mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              Enrollment Capacity
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
              {currentCount} / {batch.capacity} Students
            </span>
          </div>

          {/* Custom progress bar */}
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isFull
                  ? 'bg-rose-500'
                  : percentage > 80
                  ? 'bg-amber-500'
                  : 'bg-indigo-600 dark:bg-indigo-500'
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
            <span>{percentage}% utilized</span>
            <span>
              {isFull ? '0 spots remaining' : `${batch.capacity - currentCount} spots available`}
            </span>
          </div>
        </div>

        {/* Schedule & Location */}
        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-200">{daysSummary}</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-mono text-slate-700 dark:text-slate-200">
              {batch.startTime} – {batch.endTime}
            </span>
          </div>

          
        </div>
      </div>

      {/* Invite Code */}
      <div className="mb-4 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Join Code</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (batch.inviteCode) {
                navigator.clipboard.writeText(batch.inviteCode);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 2000);
              }
            }}
            className="font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors inline-flex items-center gap-1.5"
            title="Click to copy join code"
          >
            <span>{batch.inviteCode}</span>
            {copiedCode ? (
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3 text-emerald-500 opacity-60" />
            )}
          </button>
        </div>
      </div>

      {/* Google Drive Batch Folders */}
      <div className="mb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
            <Folder className="w-3.5 h-3.5 text-blue-500" />
            Batch Drive Folders
          </span>
          {batch.driveFolderUrl && (
            <a
              href={batch.driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              title="Open Main Batch Folder in Google Drive"
            >
              <span>Main Folder</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          )}
        </div>

        {batch.studyMaterialsUrl ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            <a
              href={batch.studyMaterialsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1 transition-colors"
              title="Study Notes (Public to Students)"
            >
              <span>📚 Notes</span>
            </a>
            {batch.homeworkUrl && (
              <a
                href={batch.homeworkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center gap-1 transition-colors"
                title="Weekly Homework & Tasks (Public to Students)"
              >
                <span>📋 HW</span>
              </a>
            )}
            {batch.testPapersUrl && (
              <a
                href={batch.testPapersUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/50 flex items-center gap-1 transition-colors"
                title="Test Papers & Answer Keys (Public to Students)"
              >
                <span>📝 Tests</span>
              </a>
            )}
            {batch.doubtsUrl && (
              <a
                href={batch.doubtsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center gap-1 transition-colors"
                title="Solved Doubts (Public to Students)"
              >
                <span>💡 Doubts</span>
              </a>
            )}
            {batch.feeReceiptsUrl && (
              <a
                href={batch.feeReceiptsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center gap-1 transition-colors"
                title="Fee Receipts & Accounts (Private to Sir)"
              >
                <span>🧾 Fees</span>
              </a>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSyncDrive?.(batch);
            }}
            disabled={isSyncingDrive}
            className="w-full text-[11px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {isSyncingDrive ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                <span>Setting up 5 Batch Folders...</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-blue-500" />
                <span>Setup 5 Batch Drive Folders</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Delete confirmation inline banner */}
      {confirmDelete && (
        <div className="mb-3 px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2">
          <p className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-snug">
            Delete <span className="font-bold">{batch.name}</span>? This cannot be undone.
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => { onDelete(batch); setConfirmDelete(false); }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors"
            >
              Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="p-1 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors"
              aria-label="Cancel delete"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <Button
            id={`btn-add-students-${batch.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onAddStudents(batch)}
            disabled={isFull}
            title={isFull ? 'Batch is at full capacity' : 'Add students to this batch'}
            icon={<UserPlus className="w-3.5 h-3.5 text-indigo-500" />}
          >
            Add Students
          </Button>

          <Button
            id={`btn-edit-batch-${batch.id}`}
            variant="ghost"
            size="sm"
            onClick={() => onEdit(batch)}
            icon={<Edit className="w-3.5 h-3.5" />}
          >
            Edit
          </Button>

          <button
            id={`btn-delete-batch-${batch.id}`}
            onClick={() => setConfirmDelete(true)}
            title="Delete this batch"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            aria-label="Delete batch"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <Button
          id={`btn-view-batch-${batch.id}`}
          variant="secondary"
          size="sm"
          onClick={() => onViewDetails(batch)}
          iconRight={<ArrowRight className="w-3.5 h-3.5" />}
        >
          Details
        </Button>
      </div>
    </div>
  );
};
