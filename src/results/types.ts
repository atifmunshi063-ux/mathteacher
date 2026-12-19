/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LetterGrade = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'D' | 'E (Needs Improvement)';

export interface GradeScaleRule {
  grade: LetterGrade;
  minPercent: number;
  maxPercent: number;
  gradePoint: number;
  description: string;
}

export interface StudentExamScore {
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
  batchId?: string;
  marksObtained: number; // e.g. 45
  maxMarks: number; // e.g. 50
  percentage: number; // e.g. 90.0%
  grade: LetterGrade;
  gradePoint?: number;
  rank?: number;
  percentile?: number;
  remarks?: string; // e.g. "Outstanding algebraic clarity."
  attendanceStatus: 'Present' | 'Absent';
}

export interface ExamResultLedger {
  id: string;
  examId: string; // References QuestionPaperItem id from Step 8
  examTitle: string; // e.g. "Class 10 Mathematics Mid-Term Examination"
  examType: string; // e.g. "Mid-Term Examination"
  academicClass: string;
  batchId?: string;
  batchName?: string;
  examDate: string; // YYYY-MM-DD
  maxMarks: number;
  passingMarks: number;
  scores: Record<string, StudentExamScore>;
  classAverage: number;
  highestScore: number;
  lowestScore: number;
  medianScore?: number;
  passPercentage: number;
  publishedToStudents: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentReportCard {
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
  batchName: string;
  overallAverage: number;
  overallGrade: LetterGrade;
  gpa?: number;
  totalExamsAttempted: number;
  examRecords: {
    examId: string;
    examTitle: string;
    examDate: string;
    marksObtained: number;
    maxMarks: number;
    percentage: number;
    grade: LetterGrade;
    gradePoint?: number;
    rank?: number;
    percentile?: number;
    remarks?: string;
  }[];
}

export interface ResultStats {
  totalLedgers: number;
  publishedCount: number;
  totalScoresRecorded: number;
  overallClassAverage: number;
}
