/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Printer, X, Download } from 'lucide-react';
import { useAttendance } from '../../attendance/useAttendance';
import { useTeaching } from '../../teaching/useTeaching';
import { useStudents } from '../../students/useStudents';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';

interface PrintAttendanceModalProps {
  onClose: () => void;
}

export const PrintAttendanceModal: React.FC<PrintAttendanceModalProps> = ({ onClose }) => {
  const { sessions, getStudentSummary, exportCSV } = useAttendance();
  const { students } = useStudents();
  const { batches } = useTeaching();
  const { user } = useAuth();

  const activeStudents = useMemo(() => {
    return students.filter((s) => s.status === 'active');
  }, [students]);

  const reportData = useMemo(() => {
    return activeStudents
      .map((std) => {
        const summary = getStudentSummary(std.id);
        const batch = batches.find((b) => b.id === std.batchId);
        return {
          student: std,
          batchName: batch ? batch.name : '',
          className: batch ? batch.className : '',
          threshold: batch?.attendanceRules?.enabled ? batch.attendanceRules.minimumPercentage : 75,
          summary,
        };
      })
      .sort((a, b) => {
        const rollA = parseInt(a.student.rollNumber, 10) || 999;
        const rollB = parseInt(b.student.rollNumber, 10) || 999;
        return rollA - rollB;
      });
  }, [activeStudents, getStudentSummary, batches]);

  const handleTriggerPrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:bg-white print:static print:inset-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[95vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full">
        {/* Modal Controls (Hidden when printing) */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Printable Attendance Report Preview
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportCSV(sessions)}
              className="text-xs"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Download CSV
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleTriggerPrint}
              className="text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print Now
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 overflow-y-auto flex-1 bg-white text-slate-900 print:overflow-visible print:p-0">
          {/* Institutional Document Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                Mathematics Management System
              </h1>
              <p className="text-sm font-semibold text-slate-600 mt-0.5">
                Official Monthly Student Attendance & Performance Compliance Ledger
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Faculty: <strong>{user?.name || 'Authorized Teacher'}</strong> (Department of Mathematics)
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p>Academic Term: <strong>{new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}</strong></p>
              <p>Generated: <strong>{new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}</strong></p>
              <p>Total Recorded Sessions: <strong>{sessions.length}</strong></p>
            </div>
          </div>

          {/* Table */}
          <table className="w-full text-left text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                <th className="p-2 border border-slate-300 text-center w-12">Roll</th>
                <th className="p-2 border border-slate-300">Student ID</th>
                <th className="p-2 border border-slate-300">Student Name</th>
                <th className="p-2 border border-slate-300">Class & Batch</th>
                <th className="p-2 border border-slate-300 text-center">Sessions</th>
                <th className="p-2 border border-slate-300 text-center">Present</th>
                <th className="p-2 border border-slate-300 text-center">Absent</th>
                <th className="p-2 border border-slate-300 text-center">Late</th>
                <th className="p-2 border border-slate-300 text-center">Rate</th>
                <th className="p-2 border border-slate-300 text-center">Remark</th>
              </tr>
            </thead>
            <tbody>
              {reportData.map((item) => {
                const isLow = item.summary.totalSessions >= 2 && item.summary.attendancePercentage < item.threshold;

                return (
                  <tr key={item.student.id} className="border-b border-slate-200">
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold">
                      {item.student.rollNumber}
                    </td>
                    <td className="p-2 border border-slate-300 font-mono text-[11px]">
                      {item.student.studentId}
                    </td>
                    <td className="p-2 border border-slate-300 font-bold">
                      {item.student.name}
                    </td>
                    <td className="p-2 border border-slate-300">
                      {item.className} - {item.batchName}
                    </td>
                    <td className="p-2 border border-slate-300 text-center">
                      {item.summary.totalSessions}
                    </td>
                    <td className="p-2 border border-slate-300 text-center text-emerald-700 font-semibold">
                      {item.summary.presentCount}
                    </td>
                    <td className="p-2 border border-slate-300 text-center text-rose-700 font-semibold">
                      {item.summary.absentCount}
                    </td>
                    <td className="p-2 border border-slate-300 text-center text-amber-700">
                      {item.summary.lateCount}
                    </td>
                    <td className="p-2 border border-slate-300 text-center font-bold">
                      {item.summary.attendancePercentage}%
                    </td>
                    <td className="p-2 border border-slate-300 text-center font-semibold text-[10px]">
                      {isLow ? '⚠️ LOW ATTENDANCE' : 'COMPLIANT'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Signature Footer */}
          <div className="mt-12 pt-8 border-t border-slate-300 flex items-end justify-between text-xs text-slate-700">
            <div>
              <p>Department of Pure & Applied Mathematics</p>
              <p className="text-slate-500">Official Institutional Record Copy</p>
            </div>
            <div className="text-right">
              <div className="w-48 border-b border-slate-800 mb-1" />
              <p className="font-bold">Faculty Teacher Signature</p>
              <p className="text-[11px] text-slate-500">{user?.name || 'Authorized Teacher'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
