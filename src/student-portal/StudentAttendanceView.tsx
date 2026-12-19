/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { UserCheck, Calendar, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useAttendance } from '../attendance/useAttendance';
import { useTeaching } from '../teaching/useTeaching';
import { Badge } from '../components/common/Badge';

export const StudentAttendanceView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { getStudentSummary, settings } = useAttendance();
  const { batches } = useTeaching();

  if (!activeStudent) return null;

  const summary = useMemo(() => {
    return getStudentSummary(activeStudent.id);
  }, [activeStudent.id, getStudentSummary]);

  const batch = batches.find((b: any) => b.id === activeStudent.batchId);
  const threshold = batch?.attendanceRules?.enabled 
    ? batch.attendanceRules.minimumPercentage 
    : settings.lowAttendanceThreshold || 75;

  const isEligible = summary.attendancePercentage >= threshold;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-emerald-600" />
          <span>My Attendance Record & Compliance</span>
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Eligibility mandates a minimum {threshold}% classroom attendance.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Total Classes</span>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
            {summary.totalSessions}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-emerald-600 block mb-1">Present</span>
          <span className="text-2xl font-black font-mono text-emerald-600">
            {summary.presentCount}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-rose-600 block mb-1">Absent</span>
          <span className="text-2xl font-black font-mono text-rose-600">
            {summary.absentCount}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-amber-600 block mb-1">Late</span>
          <span className="text-2xl font-black font-mono text-amber-600">
            {summary.lateCount}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[10px] uppercase font-bold text-indigo-600 block mb-1">Attendance Rate</span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
              {summary.attendancePercentage}%
            </span>
            <Badge variant={isEligible ? 'emerald' : 'rose'} size="sm">
              {isEligible ? 'OK' : 'Low'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Progress against threshold */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-200">
            Eligibility Progress ({threshold}% Minimum Target)
          </span>
          <span className="font-mono font-bold">{summary.attendancePercentage}%</span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isEligible ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
            style={{ width: `${Math.min(100, summary.attendancePercentage)}%` }}
          />
        </div>
      </div>

      {/* Class Attendance History Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-xs">
          Session Attendance Log
        </div>
        {summary.records.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 italic">No attendance records logged for your profile yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {summary.records.map((rec) => (
              <div key={rec.id} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">
                    {rec.date}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {rec.remark || 'Regular lecture session'}
                  </span>
                </div>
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
                  className="capitalize font-bold"
                >
                  {rec.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
