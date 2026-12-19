/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { X, Printer, Award, FileText } from 'lucide-react';
import { StudentReportCard } from '../../results/types';
import { Button } from '../common/Button';

interface PrintableReportCardModalProps {
  reportCard: StudentReportCard | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableReportCardModal: React.FC<PrintableReportCardModalProps> = ({
  reportCard,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !reportCard) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-300 print:border-none print:shadow-none print:max-w-none print:max-h-none print:w-full">
        {/* Controls Bar */}
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            <span className="text-xs font-bold text-slate-800">
              Printable Report Card Preview ({reportCard.studentName})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="primary" onClick={() => window.print()} className="text-xs font-bold">
              <Printer className="w-3.5 h-3.5 mr-1" /> Print Report Card
            </Button>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Card */}
        <div className="p-8 sm:p-12 overflow-y-auto flex-1 font-serif bg-white text-slate-900 print:p-0">
          <div className="border-b-2 border-slate-900 pb-4 mb-6 text-center space-y-1 font-sans">
            <h1 className="text-2xl font-black uppercase tracking-wide text-slate-900">
              Department of Pure & Applied Mathematics
            </h1>
            <p className="text-sm font-bold text-indigo-900 uppercase">
              Official Academic Performance Ledger & Report Card
            </p>
            <p className="text-xs text-slate-500">Faculty: Mathematics Faculty • Academic Session 2026–27</p>
          </div>

          {/* Student Info Box */}
          <div className="grid grid-cols-2 gap-4 p-4 border border-slate-300 rounded-lg text-xs font-sans mb-6">
            <div>
              <p>Student Name: <strong className="text-sm">{reportCard.studentName}</strong></p>
              <p className="text-slate-600">Student ID: {reportCard.studentId} • Roll No: #{reportCard.rollNumber}</p>
            </div>
            <div className="text-right">
              <p>Class: <strong>{reportCard.className}</strong></p>
              <p className="text-slate-600">Cohort: {reportCard.batchName}</p>
            </div>
          </div>

          {/* Table */}
          <table className="w-full text-left text-xs border-collapse border border-slate-300 font-sans mb-6">
            <thead>
              <tr className="bg-slate-100 font-bold border-b border-slate-300 text-slate-800">
                <th className="p-2.5 border border-slate-300">Examination / Assessment</th>
                <th className="p-2.5 border border-slate-300 text-center">Date</th>
                <th className="p-2.5 border border-slate-300 text-center">Max Marks</th>
                <th className="p-2.5 border border-slate-300 text-center">Marks Scored</th>
                <th className="p-2.5 border border-slate-300 text-center">Percentage</th>
                <th className="p-2.5 border border-slate-300 text-center">Grade (GP)</th>
                <th className="p-2.5 border border-slate-300 text-center">Rank</th>
                <th className="p-2.5 border border-slate-300 text-center">Percentile</th>
                <th className="p-2.5 border border-slate-300">Sir's Feedback</th>
              </tr>
            </thead>
            <tbody>
              {reportCard.examRecords.map((rec) => (
                <tr key={rec.examId} className="border-b border-slate-200">
                  <td className="p-2.5 border border-slate-300 font-semibold">{rec.examTitle}</td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono">{rec.examDate}</td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono">{rec.maxMarks}</td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono font-bold">{rec.marksObtained}</td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono font-bold">{rec.percentage}%</td>
                  <td className="p-2.5 border border-slate-300 text-center font-bold text-indigo-700">
                    {rec.grade} {typeof rec.gradePoint === 'number' ? `(${rec.gradePoint})` : ''}
                  </td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono font-bold text-indigo-600">
                    {rec.rank ? `#${rec.rank}` : '—'}
                  </td>
                  <td className="p-2.5 border border-slate-300 text-center font-mono text-purple-700 font-bold">
                    {typeof rec.percentile === 'number' ? `${rec.percentile}%` : '—'}
                  </td>
                  <td className="p-2.5 border border-slate-300 text-slate-600 text-[11px] italic">
                    {rec.remarks || 'Satisfactory work.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Cumulative Assessment */}
          <div className="p-4 bg-slate-50 border border-slate-300 rounded-lg flex items-center justify-between text-xs font-sans mb-8">
            <span className="font-bold uppercase tracking-wide text-slate-700">Cumulative Term Assessment:</span>
            <div className="flex items-center gap-4">
              <span className="font-bold text-sm text-slate-800">Overall Average: {reportCard.overallAverage}%</span>
              {typeof reportCard.gpa === 'number' && (
                <span className="font-bold text-sm text-purple-900 font-mono">Term GPA: {reportCard.gpa} / 10.0</span>
              )}
              <span className="px-3 py-1 bg-indigo-600 text-white font-black text-sm rounded">
                Final Grade: {reportCard.overallGrade}
              </span>
            </div>
          </div>

          {/* Signature */}
          <div className="pt-8 border-t border-slate-300 flex justify-between items-end text-xs font-sans text-slate-600">
            <p>Date of Issue: {new Date().toLocaleDateString()}</p>
            <div className="text-right">
              <div className="w-40 border-b border-slate-900 mb-1" />
              <p className="font-bold text-slate-900">Faculty Teacher Signature</p>
              <p className="text-[10px]">Mathematics Faculty</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
