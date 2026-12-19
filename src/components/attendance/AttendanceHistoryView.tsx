/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Trash2,
  AlertTriangle,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock3,
  HelpCircle,
  FileSpreadsheet,
  X,
  User,
} from 'lucide-react';
import { useAttendance } from '../../attendance/useAttendance';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { AttendanceSession, AttendanceFilterState, AttendanceRecord } from '../../attendance/types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface AttendanceHistoryViewProps {
  onEditSession?: (session: AttendanceSession) => void;
  onTakeAttendance?: () => void;
}

export const AttendanceHistoryView: React.FC<AttendanceHistoryViewProps> = ({
  onEditSession,
  onTakeAttendance,
}) => {
  const {
    sessions,
    getFilteredSessions,
    getRecordsBySession,
    deleteSession,
    exportCSV,
  } = useAttendance();
  const { classes, batches } = useTeaching();
  const { students } = useStudents();

  // Filter state
  const [filterState, setFilterState] = useState<AttendanceFilterState>({
    dateRange: 'this_month',
    classId: 'all',
    batchId: 'all',
    status: 'all',
    search: '',
  });

  // Selected session for detailed viewing modal
  const [inspectingSession, setInspectingSession] = useState<AttendanceSession | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  // Filtered session list
  const filteredSessions = useMemo(() => {
    return getFilteredSessions(filterState);
  }, [getFilteredSessions, filterState]);

  // Records for inspecting session
  const inspectingRecords = useMemo(() => {
    if (!inspectingSession) return [];
    return getRecordsBySession(inspectingSession.id);
  }, [inspectingSession, getRecordsBySession]);

  // Student map for resolving student details
  const studentMap = useMemo(() => {
    return new Map(students.map((s) => [s.id, s]));
  }, [students]);

  // Handle single session CSV export
  const handleExportSingleSession = (session: AttendanceSession) => {
    const sessionRecords = getRecordsBySession(session.id);
    exportCSV([session], sessionRecords);
  };

  // Handle all filtered CSV export
  const handleExportFiltered = () => {
    exportCSV(filteredSessions);
  };

  const confirmDelete = (sessionId: string) => {
    deleteSession(sessionId);
    setDeletingSessionId(null);
    if (inspectingSession && inspectingSession.id === sessionId) {
      setInspectingSession(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Clock3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Attendance History & Archives
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse and inspect all past attendance logs across batches and academic terms.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportFiltered}
            className="text-xs"
            title="Download CSV report of filtered sessions"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Filtered CSV
          </Button>
          {onTakeAttendance && (
            <Button
              variant="primary"
              size="sm"
              onClick={onTakeAttendance}
              className="text-xs font-semibold"
            >
              + Record New Attendance
            </Button>
          )}
        </div>
      </div>

      {/* Filter Control Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Date range presets */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Time Period
            </label>
            <select
              value={filterState.dateRange}
              onChange={(e) =>
                setFilterState((prev) => ({
                  ...prev,
                  dateRange: e.target.value as any,
                }))
              }
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="today">Today</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month (September 2026)</option>
              <option value="last_month">Last Month (August 2026)</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {/* Academic Class Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Class
            </label>
            <select
              value={filterState.classId || 'all'}
              onChange={(e) =>
                setFilterState((prev) => ({
                  ...prev,
                  classId: e.target.value,
                  batchId: 'all',
                }))
              }
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="all">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Batch
            </label>
            <select
              value={filterState.batchId || 'all'}
              onChange={(e) =>
                setFilterState((prev) => ({
                  ...prev,
                  batchId: e.target.value,
                }))
              }
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="all">All Batches</option>
              {batches
                .filter((b) => filterState.classId === 'all' || b.classId === filterState.classId)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.className} — {b.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Search Query */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Search Topics / Details
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Topic, room, class..."
                value={filterState.search || ''}
                onChange={(e) =>
                  setFilterState((prev) => ({
                    ...prev,
                    search: e.target.value,
                  }))
                }
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>
        </div>

        {/* Custom date range inputs */}
        {filterState.dateRange === 'custom' && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">From:</span>
              <input
                type="date"
                value={filterState.startDate || ''}
                onChange={(e) =>
                  setFilterState((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">To:</span>
              <input
                type="date"
                value={filterState.endDate || ''}
                onChange={(e) =>
                  setFilterState((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        )}
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Class & Batch</th>
                <th className="py-3 px-4">Topic / Room</th>
                <th className="py-3 px-3 text-center">Present</th>
                <th className="py-3 px-3 text-center">Absent</th>
                <th className="py-3 px-3 text-center">Late</th>
                <th className="py-3 px-3 text-center">Rate</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No completed attendance sessions found matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => {
                  const rate = session.attendanceRate;
                  const rateColor =
                    rate >= 85
                      ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                      : rate >= 75
                      ? 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                      : 'text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800';

                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Date & Time */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {new Date(session.date + 'T00:00:00').toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {session.startTime}
                        </div>
                      </td>

                      {/* Class & Batch */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {session.className}
                        </div>
                        <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                          {session.batchName}
                        </div>
                      </td>

                      {/* Topic / Room */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {session.topic || 'General Lecture'}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {session.room || 'Mathematics Hall'}
                        </div>
                      </td>

                      {/* Present */}
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {session.presentCount}
                        </span>
                        <span className="text-[10px] text-slate-400">/{session.totalStudents}</span>
                      </td>

                      {/* Absent */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`font-bold ${
                            session.absentCount > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {session.absentCount}
                        </span>
                      </td>

                      {/* Late */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`font-bold ${
                            session.lateCount > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {session.lateCount}
                        </span>
                      </td>

                      {/* Attendance % */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border ${rateColor}`}
                        >
                          {rate}%
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectingSession(session)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 transition-colors"
                            title="Inspect Detailed Roster"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {onEditSession && (
                            <button
                              type="button"
                              onClick={() => onEditSession(session)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-amber-600 transition-colors"
                              title="Edit Attendance"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExportSingleSession(session)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-emerald-600 transition-colors"
                            title="Export CSV"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingSessionId(session.id)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete Session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deletingSessionId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Delete Attendance Session?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  This will remove the recorded attendance session and all associated student logs.
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingSessionId(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => confirmDelete(deletingSessionId)}
                className="text-xs font-bold"
              >
                Yes, Delete Session
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Session Inspection Modal */}
      {inspectingSession && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {inspectingSession.className}
                  </h3>
                  <Badge variant="indigo" size="sm">
                    {inspectingSession.batchName}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                  <span>
                    {new Date(inspectingSession.date + 'T00:00:00').toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span>•</span>
                  <span>{inspectingSession.startTime} – {inspectingSession.endTime}</span>
                  <span>•</span>
                  <span>{inspectingSession.room}</span>
                </p>
              </div>

              <button
                onClick={() => setInspectingSession(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Session Stats Banner */}
            <div className="grid grid-cols-4 gap-2 p-4 bg-slate-50 dark:bg-slate-850 border-b border-slate-100 dark:border-slate-800 text-center">
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Present</span>
                <p className="text-base font-bold text-emerald-600">{inspectingSession.presentCount}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Absent</span>
                <p className="text-base font-bold text-rose-600">{inspectingSession.absentCount}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Late</span>
                <p className="text-base font-bold text-amber-600">{inspectingSession.lateCount}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Overall</span>
                <p className="text-base font-bold text-indigo-600">{inspectingSession.attendanceRate}%</p>
              </div>
            </div>

            {/* Students Roster List */}
            <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-100 dark:divide-slate-800">
              {inspectingRecords.map((rec) => {
                const std = studentMap.get(rec.studentId);
                return (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-slate-500 w-6 text-center">
                        #{std?.rollNumber || '--'}
                      </span>
                      <div>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {std?.name || 'Unknown Student'}
                        </span>
                        <div className="text-[11px] font-mono text-slate-400">
                          {std?.studentId}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {rec.remark && (
                        <span className="text-[11px] text-slate-500 italic max-w-xs truncate">
                          "{rec.remark}"
                        </span>
                      )}
                      {rec.minutesLate && (
                        <span className="text-[11px] font-semibold text-amber-600">
                          +{rec.minutesLate}m
                        </span>
                      )}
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
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportSingleSession(inspectingSession)}
                className="text-xs"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Export Session CSV
              </Button>

              <div className="flex items-center gap-2">
                {onEditSession && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const sess = inspectingSession;
                      setInspectingSession(null);
                      onEditSession(sess);
                    }}
                    className="text-xs font-semibold"
                  >
                    <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                    Edit Attendance
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInspectingSession(null)}
                  className="text-xs"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
