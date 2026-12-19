/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useMemo } from 'react';
import { X, Award, Save, CheckCircle2, UserCheck, AlertCircle, TrendingUp, BarChart2 } from 'lucide-react';
import { QuestionPaperItem } from '../../exams/types';
import { useStudents } from '../../students/useStudents';
import { useResults } from '../../results/useResults';
import { calculateGrade, STANDARD_GRADE_SCALE } from '../../results/resultService';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface MarksEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  paper: QuestionPaperItem;
}

export const MarksEntryModal: React.FC<MarksEntryModalProps> = ({ isOpen, onClose, paper }) => {
  const { students } = useStudents();
  const { getLedgerByExamId, saveScores } = useResults();

  const existingLedger = getLedgerByExamId(paper.id);

  // Filter students enrolled in target class/batch
  const candidateStudents = students.filter(
    (s) =>
      s.className === paper.academicClass &&
      (!paper.targetBatchId || s.batchId === paper.targetBatchId) &&
      s.status === 'active'
  );

  // Local state mapping
  const [scoresDraft, setScoresDraft] = useState<
    Record<string, { marks: number; remarks: string; isAbsent: boolean }>
  >(() => {
    const initial: Record<string, { marks: number; remarks: string; isAbsent: boolean }> = {};
    candidateStudents.forEach((std) => {
      const prev = existingLedger?.scores[std.id];
      initial[std.id] = {
        marks: prev ? prev.marksObtained : Math.round(paper.maximumMarks * 0.8),
        remarks: prev?.remarks || '',
        isAbsent: prev?.attendanceStatus === 'Absent',
      };
    });
    return initial;
  });

  const [isPublished, setIsPublished] = useState(existingLedger?.publishedToStudents ?? true);
  const [successNotice, setSuccessNotice] = useState(false);

  // Live calculated formula metrics across the entered draft scores
  const liveStats = useMemo(() => {
    const presentScores: number[] = [];
    let topGrades = 0;
    const passingMarks = Math.ceil(paper.maximumMarks * 0.33);

    candidateStudents.forEach((std) => {
      const draft = scoresDraft[std.id];
      if (draft && !draft.isAbsent) {
        presentScores.push(draft.marks);
        const pct = (draft.marks / paper.maximumMarks) * 100;
        const gr = calculateGrade(pct);
        if (gr === 'A1' || gr === 'A2') topGrades++;
      }
    });

    const presentCount = presentScores.length;
    const absentCount = candidateStudents.length - presentCount;
    const sum = presentScores.reduce((a, b) => a + b, 0);
    const avgScore = presentCount > 0 ? Math.round((sum / presentCount) * 10) / 10 : 0;
    const avgPct = presentCount > 0 ? Math.round(((sum / (presentCount * paper.maximumMarks)) * 100) * 10) / 10 : 0;
    const highest = presentCount > 0 ? Math.max(...presentScores) : 0;
    const lowest = presentCount > 0 ? Math.min(...presentScores) : 0;
    const passedCount = presentScores.filter((m) => m >= passingMarks).length;
    const passRate = presentCount > 0 ? Math.round((passedCount / presentCount) * 100) : 100;

    return {
      presentCount,
      absentCount,
      avgScore,
      avgPct,
      highest,
      lowest,
      passedCount,
      passRate,
      topGrades,
    };
  }, [candidateStudents, scoresDraft, paper.maximumMarks]);

  if (!isOpen) return null;

  const handleScoreChange = (stdId: string, val: number) => {
    const clean = Math.max(0, Math.min(paper.maximumMarks, val));
    setScoresDraft((prev) => ({
      ...prev,
      [stdId]: { ...prev[stdId], marks: clean, isAbsent: false },
    }));
  };

  const handleToggleAbsent = (stdId: string) => {
    setScoresDraft((prev) => ({
      ...prev,
      [stdId]: { ...prev[stdId], isAbsent: !prev[stdId].isAbsent },
    }));
  };

  const handleRemarkChange = (stdId: string, remarks: string) => {
    setScoresDraft((prev) => ({
      ...prev,
      [stdId]: { ...prev[stdId], remarks },
    }));
  };

  const handleSave = () => {
    saveScores(paper.id, scoresDraft, isPublished);
    setSuccessNotice(true);
    setTimeout(() => {
      setSuccessNotice(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Enter Test Marks & Grades: {paper.title}
              </h3>
              <p className="text-xs text-slate-400">
                Maximum Marks: <strong className="font-mono text-indigo-600">{paper.maximumMarks} pts</strong> • {paper.academicClass} ({paper.targetBatchName || 'All Batches'})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Calculation Formula Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 bg-slate-50 dark:bg-slate-850/70 border-b border-slate-200 dark:border-slate-800 text-xs font-mono">
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Present / Total</span>
            <strong className="text-slate-800 dark:text-slate-200">{liveStats.presentCount} / {candidateStudents.length}</strong>
            <span className="text-[10px] text-slate-400 ml-1">({liveStats.absentCount} abs)</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Class Average</span>
            <strong className="text-emerald-600">{liveStats.avgScore} pts</strong>
            <span className="text-[10px] text-slate-400 ml-1">({liveStats.avgPct}%)</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Top Score</span>
            <strong className="text-indigo-600">{liveStats.highest} / {paper.maximumMarks}</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Pass Rate (&ge;33%)</span>
            <strong className={liveStats.passRate >= 80 ? 'text-emerald-600' : 'text-amber-600'}>
              {liveStats.passRate}%
            </strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Star Band (A1/A2)</span>
            <strong className="text-purple-600">{liveStats.topGrades} students</strong>
          </div>
        </div>

        {/* Success Notice */}
        {successNotice && (
          <div className="m-6 mb-0 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Grades saved successfully! Live ranks and gradebook averages updated.</span>
          </div>
        )}

        {/* Spreadsheet Table */}
        <div className="p-6 overflow-y-auto flex-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 font-bold text-slate-500 uppercase text-[10px]">
                <th className="py-2.5 px-3 w-16 text-center">Roll</th>
                <th className="py-2.5 px-4">Student Name</th>
                <th className="py-2.5 px-4 w-36 text-center">Score (Max: {paper.maximumMarks})</th>
                <th className="py-2.5 px-3 text-center w-20">Grade</th>
                <th className="py-2.5 px-3 text-center w-20">Status</th>
                <th className="py-2.5 px-4">Sir's Feedback / Observation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {candidateStudents.map((std) => {
                const draft = scoresDraft[std.id] || { marks: 0, remarks: '', isAbsent: false };
                const pct = Math.round((draft.marks / paper.maximumMarks) * 1000) / 10;
                const grade = draft.isAbsent ? 'E (Needs Improvement)' : calculateGrade(pct);
                return (
                  <tr key={std.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/40">
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-600">
                      #{std.rollNumber}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-900 dark:text-slate-100 block">
                        {std.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{std.studentId}</span>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={paper.maximumMarks}
                          disabled={draft.isAbsent}
                          value={draft.isAbsent ? '' : draft.marks}
                          onChange={(e) => handleScoreChange(std.id, Number(e.target.value))}
                          className="w-16 px-2 py-1 text-center font-mono font-black text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 disabled:opacity-30"
                        />
                        <span className="text-[11px] font-mono text-slate-400">
                          ({pct}%)
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {draft.isAbsent ? (
                        <span className="text-[10px] text-slate-400 font-bold">—</span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-black font-mono ${
                            grade === 'A1' || grade === 'A2'
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                              : grade === 'B1' || grade === 'B2'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : grade === 'C1' || grade === 'C2'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : grade === 'D'
                              ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {grade.split(' ')[0]}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAbsent(std.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                          draft.isAbsent
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}
                      >
                        {draft.isAbsent ? 'Absent' : 'Present'}
                      </button>
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        placeholder="e.g. Excellent proof rigor, review discriminant step..."
                        value={draft.remarks}
                        onChange={(e) => handleRemarkChange(std.id, e.target.value)}
                        className="w-full text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded text-indigo-600"
            />
            <span>Publish Results Live to Student Portal</span>
          </label>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={handleSave} className="font-bold text-xs">
              <Save className="w-3.5 h-3.5 mr-1" />
              Save & Calculate Ranks
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
