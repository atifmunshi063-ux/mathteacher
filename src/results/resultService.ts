/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  ExamResultLedger,
  StudentExamScore,
  LetterGrade,
  GradeScaleRule,
  StudentReportCard,
  ResultStats,
} from './types';
import { getAllStudents } from '../students/service';
import { getAllQuestionPapers } from '../exams/examService';

import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const STORAGE_KEY = 'mathteacher_exam_results_v1';

export const STANDARD_GRADE_SCALE: GradeScaleRule[] = [
  { grade: 'A1', minPercent: 91, maxPercent: 100, gradePoint: 10, description: 'Top Outstanding' },
  { grade: 'A2', minPercent: 81, maxPercent: 90.9, gradePoint: 9, description: 'Excellent' },
  { grade: 'B1', minPercent: 71, maxPercent: 80.9, gradePoint: 8, description: 'Very Good' },
  { grade: 'B2', minPercent: 61, maxPercent: 70.9, gradePoint: 7, description: 'Good' },
  { grade: 'C1', minPercent: 51, maxPercent: 60.9, gradePoint: 6, description: 'Above Average' },
  { grade: 'C2', minPercent: 41, maxPercent: 50.9, gradePoint: 5, description: 'Average' },
  { grade: 'D', minPercent: 33, maxPercent: 40.9, gradePoint: 4, description: 'Marginal Pass' },
  { grade: 'E (Needs Improvement)', minPercent: 0, maxPercent: 32.9, gradePoint: 0, description: 'Remedial Focus' },
];

export function calculateGrade(percentage: number): LetterGrade {
  for (const rule of STANDARD_GRADE_SCALE) {
    if (percentage >= rule.minPercent) {
      return rule.grade;
    }
  }
  return 'E (Needs Improvement)';
}

export function getGradePoint(grade: LetterGrade): number {
  const match = STANDARD_GRADE_SCALE.find((r) => r.grade === grade);
  return match ? match.gradePoint : 0;
}

export function calculatePercentile(marks: number, allPresentMarks: number[]): number {
  if (allPresentMarks.length <= 1) return 100;
  const lowerCount = allPresentMarks.filter((m) => m < marks).length;
  const equalCount = allPresentMarks.filter((m) => m === marks).length;
  // Standard mid-percentile formula: (lower + 0.5 * equal) / N * 100
  const percentile = ((lowerCount + 0.5 * equalCount) / allPresentMarks.length) * 100;
  return Math.round(percentile * 10) / 10;
}

export function calculateMedian(numbers: number[]): number {
  if (numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return sorted[mid];
  }
  return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
}

export const INITIAL_LEDGERS: ExamResultLedger[] = [];

const resultsStore = createLocalStore<ExamResultLedger>(STORAGE_KEY, INITIAL_LEDGERS);

export async function syncResultsWithBackend(): Promise<ExamResultLedger[]> {
  if (!hasStoredToken()) return resultsStore.get();
  try {
    const liveLedgers = await api.get<ExamResultLedger[]>('/exam-results');
    if (Array.isArray(liveLedgers)) {
      resultsStore.set(liveLedgers);
      return liveLedgers;
    }
  } catch (err) {
    console.warn('Could not sync exam results with Express API:', err);
  }
  return resultsStore.get();
}

/**
 * Realtime listener for an individual student to safely receive their own published results
 * via the authenticated backend API without accessing any other student's scores.
 */
export function subscribeToStudentPublishedResults(
  studentId: string,
  callback: (records: any[]) => void
): () => void {
  if (typeof window === 'undefined' || !studentId) return () => {};

  const emit = () => {
    const ledgers = resultsStore.get();
    const records: any[] = [];
    ledgers.forEach((l) => {
      if (l.publishedToStudents && l.scores && l.scores[studentId]) {
        const sc = l.scores[studentId];
        records.push({
          id: `${l.id}_${studentId}`,
          ledgerId: l.id,
          examId: l.examId,
          examTitle: l.examTitle,
          examType: l.examType,
          academicClass: l.academicClass,
          batchId: l.batchId,
          batchName: l.batchName,
          examDate: l.examDate,
          studentId,
          marksObtained: sc.marksObtained,
          maxMarks: sc.maxMarks,
          percentage: sc.percentage,
          grade: sc.grade,
          gradePoint: sc.gradePoint,
          rank: sc.rank,
          percentile: sc.percentile,
          remarks: sc.remarks,
          publishedToStudents: true,
        });
      }
    });
    callback(records);
  };

  emit();
  syncResultsWithBackend().then(emit).catch(() => {});
  return resultsStore.subscribe(emit);
}

export const subscribeToResultStore = resultsStore.subscribe;

export function getAllResultLedgers(): ExamResultLedger[] {
  return resultsStore.get();
}

export function getLedgerById(id: string): ExamResultLedger | undefined {
  return getAllResultLedgers().find((l) => l.id === id);
}

export function getLedgerByExamId(examId: string): ExamResultLedger | undefined {
  return getAllResultLedgers().find((l) => l.examId === examId);
}

export function saveResultLedger(
  examId: string,
  scoresData: Record<string, { marks: number; remarks?: string; isAbsent?: boolean }>,
  isPublished = false
): ExamResultLedger {
  const ledgers = getAllResultLedgers();
  const papers = getAllQuestionPapers();
  const students = getAllStudents();
  const targetPaper = papers.find((p) => p.id === examId);

  const maxMarks = targetPaper?.maximumMarks || 50;
  const passingMarks = Math.round(maxMarks * 0.33);

  const scores: Record<string, StudentExamScore> = {};
  const presentValues: number[] = [];

  Object.entries(scoresData).forEach(([stdId, item]) => {
    const std = students.find((s) => s.id === stdId);
    if (!std) return;

    if (item.isAbsent) {
      scores[stdId] = {
        studentId: std.id,
        studentName: std.name,
        rollNumber: std.rollNumber,
        className: std.className,
        batchId: std.batchId,
        marksObtained: 0,
        maxMarks,
        percentage: 0,
        grade: 'E (Needs Improvement)',
        remarks: item.remarks || 'Absent from examination session',
        attendanceStatus: 'Absent',
      };
      return;
    }

    const marks = Math.max(0, Math.min(maxMarks, item.marks));
    const percentage = Math.round((marks / maxMarks) * 1000) / 10;
    const grade = calculateGrade(percentage);
    const gradePoint = getGradePoint(grade);

    presentValues.push(marks);

    scores[stdId] = {
      studentId: std.id,
      studentName: std.name,
      rollNumber: std.rollNumber,
      className: std.className,
      batchId: std.batchId,
      marksObtained: marks,
      maxMarks,
      percentage,
      grade,
      gradePoint,
      remarks: item.remarks,
      attendanceStatus: 'Present',
    };
  });

  // Calculate Ranks, Percentiles & Analytics
  const sortedPresent = [...presentValues].sort((a, b) => b - a);
  Object.values(scores).forEach((score) => {
    if (score.attendanceStatus === 'Present') {
      score.rank = sortedPresent.indexOf(score.marksObtained) + 1;
      score.percentile = calculatePercentile(score.marksObtained, presentValues);
      score.gradePoint = getGradePoint(score.grade);
    }
  });

  const countPresent = presentValues.length;
  const sum = presentValues.reduce((a, b) => a + b, 0);
  const classAverage = countPresent > 0 ? Math.round((sum / countPresent) * 10) / 10 : 0;
  const highestScore = countPresent > 0 ? Math.max(...presentValues) : 0;
  const lowestScore = countPresent > 0 ? Math.min(...presentValues) : 0;
  const medianScore = calculateMedian(presentValues);
  const passedCount = presentValues.filter((m) => m >= passingMarks).length;
  const passPercentage = countPresent > 0 ? Math.round((passedCount / countPresent) * 100) : 100;

  const now = new Date().toISOString();
  let existingIdx = ledgers.findIndex((l) => l.examId === examId);

  const ledger: ExamResultLedger = {
    id: existingIdx !== -1 ? ledgers[existingIdx].id : `ledger_${Date.now()}`,
    examId,
    examTitle: targetPaper?.title || 'Mathematics Examination',
    examType: targetPaper?.examType || 'Unit Test',
    academicClass: targetPaper?.academicClass || 'Class 10',
    batchId: targetPaper?.targetBatchId,
    batchName: targetPaper?.targetBatchName,
    examDate: targetPaper?.scheduledDate || now.split('T')[0],
    maxMarks,
    passingMarks,
    scores,
    classAverage,
    highestScore,
    lowestScore,
    medianScore,
    passPercentage,
    publishedToStudents: isPublished,
    createdAt: existingIdx !== -1 ? ledgers[existingIdx].createdAt : now,
    updatedAt: now,
  };

  resultsStore.update((currLedgers) => {
    if (existingIdx !== -1) {
      currLedgers[existingIdx] = ledger;
    } else {
      currLedgers.unshift(ledger);
    }
    return currLedgers;
  });

  // Persist master ledger via backend API
  api.post('/exam-results', ledger)
    .catch((err) => console.warn('Could not save exam result ledger to backend API:', err));

  return ledger;
}

export function togglePublishLedger(ledgerId: string): boolean {
  let updatedStatus = false;
  resultsStore.update((ledgers) => {
    const target = ledgers.find((l) => l.id === ledgerId);
    if (target) {
      target.publishedToStudents = !target.publishedToStudents;
      target.updatedAt = new Date().toISOString();
      updatedStatus = target.publishedToStudents;

      // Update publish status via backend API
      api.put(`/exam-results/${ledgerId}`, {
        publishedToStudents: target.publishedToStudents,
        updatedAt: target.updatedAt,
      }).catch((err) => console.warn('Could not update ledger publish status via backend API:', err));
    }
    return ledgers;
  });
  return updatedStatus;
}

export function getStudentReportCard(
  studentId: string,
  liveRecords?: any[]
): StudentReportCard | null {
  const students = getAllStudents();
  const std = students.find((s) => s.id === studentId || s.studentId === studentId);
  if (!std) return null;

  // 1. From live published student_results subcollection (if available)
  let examRecords: any[] = [];

  if (liveRecords && liveRecords.length > 0) {
    examRecords = liveRecords.map((r) => ({
      examId: r.examId,
      examTitle: r.examTitle,
      examDate: r.examDate,
      marksObtained: r.marksObtained,
      maxMarks: r.maxMarks,
      percentage: r.percentage,
      grade: r.grade,
      gradePoint: r.gradePoint ?? getGradePoint(r.grade),
      rank: r.rank,
      percentile: r.percentile,
      remarks: r.remarks,
    }));
  } else {
    // 2. Fallback from local ledger store
    const ledgers = getAllResultLedgers().filter((l) => l.publishedToStudents && l.scores[std.id]);
    examRecords = ledgers.map((l) => {
      const sc = l.scores[std.id];
      return {
        examId: l.examId,
        examTitle: l.examTitle,
        examDate: l.examDate,
        marksObtained: sc.marksObtained,
        maxMarks: sc.maxMarks,
        percentage: sc.percentage,
        grade: sc.grade,
        gradePoint: sc.gradePoint ?? getGradePoint(sc.grade),
        rank: sc.rank,
        percentile: sc.percentile,
        remarks: sc.remarks,
      };
    });
  }

  // Sort exam records chronologically
  examRecords.sort((a, b) => new Date(a.examDate).getTime() - new Date(b.examDate).getTime());

  const totalPossible = examRecords.reduce((acc, curr) => acc + curr.maxMarks, 0);
  const totalScored = examRecords.reduce((acc, curr) => acc + curr.marksObtained, 0);
  const overallAverage = totalPossible > 0 ? Math.round((totalScored / totalPossible) * 1000) / 10 : 0;
  const overallGrade = calculateGrade(overallAverage);
  const totalGradePoints = examRecords.reduce((acc, curr) => acc + (curr.gradePoint ?? getGradePoint(curr.grade)), 0);
  const gpa = examRecords.length > 0 ? Math.round((totalGradePoints / examRecords.length) * 100) / 100 : 0;

  return {
    studentId: std.id,
    studentName: std.name,
    rollNumber: std.rollNumber,
    className: std.className,
    batchName: std.batchName,
    overallAverage,
    overallGrade,
    gpa,
    totalExamsAttempted: examRecords.length,
    examRecords,
  };
}

export function getResultStats(): ResultStats {
  const ledgers = getAllResultLedgers();
  const publishedCount = ledgers.filter((l) => l.publishedToStudents).length;
  let totalScores = 0;
  let sumAvg = 0;

  ledgers.forEach((l) => {
    totalScores += Object.keys(l.scores).length;
    sumAvg += l.classAverage;
  });

  const overallClassAverage = ledgers.length > 0 ? Math.round((sumAvg / ledgers.length) * 10) / 10 : 82.5;

  return {
    totalLedgers: ledgers.length,
    publishedCount,
    totalScoresRecorded: totalScores,
    overallClassAverage,
  };
}
