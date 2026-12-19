/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TeacherSettings {
  workspaceName: string;
  displayName: string;
  subject: string;
  defaultClassId?: string;
  defaultBatchId?: string;
  defaultLandingPage: string;

  // Appearance
  theme: "light" | "dark" | "system";
  accentColor: "indigo" | "blue" | "violet" | "emerald" | "rose" | "amber";
  density: "comfortable" | "compact";
  sidebarMode: "expanded" | "collapsed" | "remember";
  animationsEnabled: boolean;
  reduceMotion: boolean;

  // Mathematical visual settings
  showMathGrid: boolean;
  showMathWatermarks: boolean;
  mathGridDensity: "subtle" | "medium" | "off";
  formulaDisplay: "standard" | "large";

  // Academic settings
  academicYear: string;
  academicStartDate: string;
  academicEndDate: string;
  workingDays: string[]; // ['Monday', 'Tuesday', ...]
  defaultClassLevels: string[];

  // Teaching settings
  defaultClassDuration: number; // minutes
  defaultBreakDuration: number; // minutes
  defaultHomeworkDeadline: string; // 'Same day', '1 day', '2 days', '3 days', '7 days', 'Custom'
  defaultAssignmentType: string; // 'Homework', 'Assignment', 'Quiz', 'Project'
  defaultDifficulty: "Easy" | "Medium" | "Hard" | "Mixed";
  defaultQuestionMarks: number;

  // Attendance settings
  attendanceDefaultStatus: "Present" | "Not Marked";
  lowAttendanceThreshold: number; // e.g. 75
  lateThresholdMinutes: number; // e.g. 10
  attendanceWeekStart: "Monday" | "Sunday";

  // Marks settings
  defaultTotalMarks: number;
  defaultPassingPercentage: number;
  marksDecimalPrecision: number; // 0, 1, 2, 3
  percentageDecimalPrecision: number; // 0, 1, 2
  gradeSchemeId: string;

  // Homework settings
  homeworkDefaultStatus: "Draft" | "Assigned";
  homeworkDefaultPriority: "Low" | "Normal" | "High" | "Urgent";
  overdueAutoMark: boolean;
  homeworkEstimatedTime: number; // minutes

  // Exam settings
  defaultExamDuration: number; // minutes
  examReminderDays: string; // '1 day before', '2 days before', '3 days before', '7 days before'
  requireConfirmBeforeFinalize: boolean;

  // Question paper defaults
  defaultPaperFormat: "A4" | "A5" | "Letter";
  defaultOrientation: "Portrait" | "Landscape";
  defaultPaperFontSize: number; // 10, 11, 12, 13, 14
  defaultPaperHeader: {
    teacherName: boolean;
    instituteName: boolean;
    classGrade: boolean;
    subject: boolean;
    examName: boolean;
  };
  defaultPaperFooter: {
    pageNumber: boolean;
    teacherNote: boolean;
    customText: string;
  };

  // Notification settings
  notifications: {
    homework: {
      newSubmission: boolean;
      overdueAssignment: boolean;
      assignmentDueSoon: boolean;
    };
    exams: {
      upcomingExam: boolean;
      examToday: boolean;
      examConflict: boolean;
    };
    attendance: {
      lowAttendance: boolean;
      attendanceIncomplete: boolean;
    };
    results: {
      marksIncomplete: boolean;
      resultsReady: boolean;
      resultsFinalized: boolean;
    };
    system: {
      backupCompleted: boolean;
      backupFailed: boolean;
      dataImportCompleted: boolean;
    };
  };

  // Reminders
  reminderLeadTime: "15 minutes" | "30 minutes" | "1 hour" | "1 day" | "2 days";
  defaultReminderType: "Class" | "Homework" | "Exam" | "Marks" | "Custom";
  quietHoursEnabled: boolean;
  quietHoursStart: string; // "22:00"
  quietHoursEnd: string; // "07:00"

  // Auto-save
  autoSaveEnabled: boolean;
  autoSaveInterval: "Off" | "30s" | "1m" | "5m";

  // Confirmations
  confirmBeforeDelete: boolean;
  confirmBeforeArchive: boolean;
  confirmBeforeFinalize: boolean;
  confirmBeforeClearData: boolean;
  confirmBeforeRestoreBackup: boolean;

  // Presentation & Tables
  rowsPerPage: number; // 10, 25, 50, 100
  defaultView: "list" | "grid";
  showArchivedItems: boolean;
  rememberFilters: boolean;

  // Formats & Language
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  timeFormat: "12h" | "24h";
  numberFormat: "1,000" | "10,000" | "1,00,000";
  language: string; // "English"

  updatedAt: string;
}

export interface GradeItem {
  grade: string;
  minPercentage: number;
  maxPercentage: number;
  description?: string;
}

export interface GradeScheme {
  id: string;
  name: string;
  grades: GradeItem[];
  createdAt: string;
  updatedAt: string;
}
