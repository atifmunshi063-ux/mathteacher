/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TeacherSettings, GradeScheme, GradeItem } from './types';

const STORAGE_KEY_SETTINGS = 'mathteacher_settings_preferences';
const STORAGE_KEY_GRADE_SCHEMES = 'mathteacher_settings_grade_schemes';

export const DEFAULT_GRADE_SCHEMES: GradeScheme[] = [
  {
    id: 'scheme_default',
    name: 'Standard High School Scheme',
    grades: [
      { grade: 'A+', minPercentage: 90, maxPercentage: 100, description: 'Excellent with Distinction' },
      { grade: 'A', minPercentage: 80, maxPercentage: 89, description: 'Excellent' },
      { grade: 'B+', minPercentage: 70, maxPercentage: 79, description: 'Very Good' },
      { grade: 'B', minPercentage: 60, maxPercentage: 69, description: 'Good' },
      { grade: 'C', minPercentage: 50, maxPercentage: 59, description: 'Satisfactory' },
      { grade: 'D', minPercentage: 40, maxPercentage: 49, description: 'Pass' },
      { grade: 'F', minPercentage: 0, maxPercentage: 39, description: 'Fail' },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'scheme_simplified',
    name: 'Pass / Fail Basic Scheme',
    grades: [
      { grade: 'Pass', minPercentage: 40, maxPercentage: 100, description: 'Satisfactory completion' },
      { grade: 'Fail', minPercentage: 0, maxPercentage: 39, description: 'Requires re-assessment' },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

export const DEFAULT_SETTINGS: TeacherSettings = {
  workspaceName: 'MathTeacher Command Center',
  displayName: 'Mathematics Teacher',
  subject: 'Mathematics',
  defaultClassId: 'class_10',
  defaultBatchId: 'batch_10_a',
  defaultLandingPage: 'dashboard',

  // Appearance
  theme: 'system',
  accentColor: 'indigo',
  density: 'comfortable',
  sidebarMode: 'expanded',
  animationsEnabled: true,
  reduceMotion: false,

  // Mathematical visuals
  showMathGrid: true,
  showMathWatermarks: true,
  mathGridDensity: 'subtle',
  formulaDisplay: 'standard',

  // Academic settings
  academicYear: '2026–27',
  academicStartDate: '2026-09-01',
  academicEndDate: '2027-06-30',
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  defaultClassLevels: ['8', '9', '10', '11', '12'],

  // Teaching settings
  defaultClassDuration: 60,
  defaultBreakDuration: 10,
  defaultHomeworkDeadline: '2 days',
  defaultAssignmentType: 'Homework',
  defaultDifficulty: 'Medium',
  defaultQuestionMarks: 5,

  // Attendance settings
  attendanceDefaultStatus: 'Present',
  lowAttendanceThreshold: 75,
  lateThresholdMinutes: 10,
  attendanceWeekStart: 'Monday',

  // Marks settings
  defaultTotalMarks: 100,
  defaultPassingPercentage: 40,
  marksDecimalPrecision: 1,
  percentageDecimalPrecision: 1,
  gradeSchemeId: 'scheme_default',

  // Homework settings
  homeworkDefaultStatus: 'Draft',
  homeworkDefaultPriority: 'Normal',
  overdueAutoMark: true,
  homeworkEstimatedTime: 30,

  // Exam settings
  defaultExamDuration: 60,
  examReminderDays: '2 days before',
  requireConfirmBeforeFinalize: true,

  // Question paper defaults
  defaultPaperFormat: 'A4',
  defaultOrientation: 'Portrait',
  defaultPaperFontSize: 12,
  defaultPaperHeader: {
    teacherName: true,
    instituteName: true,
    classGrade: true,
    subject: true,
    examName: true,
  },
  defaultPaperFooter: {
    pageNumber: true,
    teacherNote: true,
    customText: 'Practice makes progress.',
  },

  // Notification settings
  notifications: {
    homework: {
      newSubmission: true,
      overdueAssignment: true,
      assignmentDueSoon: true,
    },
    exams: {
      upcomingExam: true,
      examToday: true,
      examConflict: true,
    },
    attendance: {
      lowAttendance: true,
      attendanceIncomplete: true,
    },
    results: {
      marksIncomplete: true,
      resultsReady: true,
      resultsFinalized: true,
    },
    system: {
      backupCompleted: true,
      backupFailed: true,
      dataImportCompleted: true,
    },
  },

  // Reminders
  reminderLeadTime: '1 day',
  defaultReminderType: 'Class',
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',

  // Auto-save
  autoSaveEnabled: true,
  autoSaveInterval: '1m',

  // Confirmations
  confirmBeforeDelete: true,
  confirmBeforeArchive: true,
  confirmBeforeFinalize: true,
  confirmBeforeClearData: true,
  confirmBeforeRestoreBackup: true,

  // Presentation & Tables
  rowsPerPage: 25,
  defaultView: 'list',
  showArchivedItems: false,
  rememberFilters: true,

  // Formats & Language
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  numberFormat: '1,000',
  language: 'English',

  updatedAt: new Date().toISOString(),
};

export const SettingsService = {
  getSettings(): TeacherSettings {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Deep merge with defaults to ensure any missing keys are populated
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch (e) {
      console.error('Error loading settings:', e);
    }
    return DEFAULT_SETTINGS;
  },

  updateSettings(settings: Partial<TeacherSettings>): TeacherSettings {
    const current = this.getSettings();
    const updated = {
      ...current,
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      // Dispatch custom event for HMR/refresh synchronization if components need to listen
      window.dispatchEvent(new CustomEvent('mathteacher_settings_updated', { detail: updated }));
    } catch (e) {
      console.error('Error saving settings:', e);
    }
    return updated;
  },

  updateSetting<K extends keyof TeacherSettings>(key: K, value: TeacherSettings[K]): TeacherSettings {
    return this.updateSettings({ [key]: value });
  },

  resetSettings(): TeacherSettings {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      window.dispatchEvent(new CustomEvent('mathteacher_settings_updated', { detail: DEFAULT_SETTINGS }));
    } catch (e) {
      console.error('Error resetting settings:', e);
    }
    return DEFAULT_SETTINGS;
  },

  // Grade Schemes
  getGradeSchemes(): GradeScheme[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_GRADE_SCHEMES);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Error loading grade schemes:', e);
    }
    // Seed with default schemes if none present
    try {
      localStorage.setItem(STORAGE_KEY_GRADE_SCHEMES, JSON.stringify(DEFAULT_GRADE_SCHEMES));
    } catch (e) {
      console.error('Error seeding default grade schemes:', e);
    }
    return DEFAULT_GRADE_SCHEMES;
  },

  validateGradeScheme(grades: GradeItem[]): { isValid: boolean; error?: string } {
    if (!grades || grades.length === 0) {
      return { isValid: false, error: 'At least one grade range is required.' };
    }

    // Sort grades by minimum percentage descending to make checks simple
    const sorted = [...grades].sort((a, b) => b.minPercentage - a.minPercentage);

    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i];

      if (current.minPercentage < 0 || current.minPercentage > 100) {
        return { isValid: false, error: `Invalid percentage range [${current.minPercentage}] for ${current.grade}. Must be 0-100.` };
      }
      if (current.maxPercentage < 0 || current.maxPercentage > 100) {
        return { isValid: false, error: `Invalid percentage range [${current.maxPercentage}] for ${current.grade}. Must be 0-100.` };
      }
      if (current.minPercentage > current.maxPercentage) {
        return { isValid: false, error: `Minimum percentage [${current.minPercentage}%] cannot exceed maximum percentage [${current.maxPercentage}%] for ${current.grade}.` };
      }

      // Check overlap with next grade (lower range)
      if (i < sorted.length - 1) {
        const next = sorted[i + 1];
        if (next.maxPercentage >= current.minPercentage) {
          return { isValid: false, error: `Overlapping ranges detected between ${current.grade} (${current.minPercentage}–${current.maxPercentage}%) and ${next.grade} (${next.minPercentage}–${next.maxPercentage}%).` };
        }
      }
    }

    return { isValid: true };
  },

  createGradeScheme(name: string, grades: GradeItem[]): GradeScheme | null {
    const validation = this.validateGradeScheme(grades);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const schemes = this.getGradeSchemes();
    const newScheme: GradeScheme = {
      id: `scheme_${Date.now()}`,
      name,
      grades,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    schemes.push(newScheme);
    try {
      localStorage.setItem(STORAGE_KEY_GRADE_SCHEMES, JSON.stringify(schemes));
      return newScheme;
    } catch (e) {
      console.error('Error creating grade scheme:', e);
      return null;
    }
  },

  updateGradeScheme(id: string, name: string, grades: GradeItem[]): GradeScheme | null {
    const validation = this.validateGradeScheme(grades);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const schemes = this.getGradeSchemes();
    const idx = schemes.findIndex((s) => s.id === id);
    if (idx === -1) return null;

    schemes[idx] = {
      ...schemes[idx],
      name,
      grades,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY_GRADE_SCHEMES, JSON.stringify(schemes));
      return schemes[idx];
    } catch (e) {
      console.error('Error updating grade scheme:', e);
      return null;
    }
  },

  deleteGradeScheme(id: string): boolean {
    if (id === 'scheme_default') {
      throw new Error('Default grade scheme cannot be deleted.');
    }

    const settings = this.getSettings();
    if (settings.gradeSchemeId === id) {
      throw new Error('This grade scheme is currently active and cannot be deleted.');
    }

    let schemes = this.getGradeSchemes();
    schemes = schemes.filter((s) => s.id !== id);

    try {
      localStorage.setItem(STORAGE_KEY_GRADE_SCHEMES, JSON.stringify(schemes));
      return true;
    } catch (e) {
      console.error('Error deleting grade scheme:', e);
      return false;
    }
  },

  setDefaultGradeScheme(id: string): TeacherSettings {
    const schemes = this.getGradeSchemes();
    if (!schemes.some((s) => s.id === id)) {
      throw new Error('Grade scheme not found.');
    }
    return this.updateSetting('gradeSchemeId', id);
  },

  // Import / Export JSON Settings
  exportSettings(): string {
    const payload = {
      settings: this.getSettings(),
      gradeSchemes: this.getGradeSchemes(),
      exportTime: new Date().toISOString(),
      app: 'MathTeacher Command Center Preferences',
    };
    return JSON.stringify(payload, null, 2);
  },

  importSettings(jsonString: string): { success: boolean; error?: string } {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.app !== 'MathTeacher Command Center Preferences' || !parsed.settings) {
        return { success: false, error: 'Invalid configuration file format.' };
      }

      this.updateSettings(parsed.settings);
      if (parsed.gradeSchemes && Array.isArray(parsed.gradeSchemes)) {
        localStorage.setItem(STORAGE_KEY_GRADE_SCHEMES, JSON.stringify(parsed.gradeSchemes));
      }

      return { success: true };
    } catch (e) {
      return { success: false, error: 'Failed to parse JSON settings file.' };
    }
  }
};
