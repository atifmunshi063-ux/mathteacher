import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Assignment,
  AssignmentProgressSummary,
  AssignmentTemplate,
  HomeworkFilters,
  HomeworkSortOption,
  HomeworkStats,
  QuestionBankItem,
  StudentHomeworkStatus,
  StudentSubmissionRecord,
} from './types';
import { SEED_ASSIGNMENTS, SEED_QUESTION_BANK, SEED_TEMPLATES } from './initialData';

const STORAGE_KEY_ASSIGNMENTS = 'math_teacher_assignments_v2';
const STORAGE_KEY_TEMPLATES = 'math_teacher_homework_templates_v2';
const STORAGE_KEY_QB = 'math_teacher_homework_question_bank_v2';
const STORAGE_KEY_DRAFT = 'math_teacher_homework_draft_v2';

import { createLocalStore, createLocalObjectStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';

export const assignmentsStore = createLocalStore<Assignment>(STORAGE_KEY_ASSIGNMENTS, SEED_ASSIGNMENTS);
export const templatesStore = createLocalStore<AssignmentTemplate>(STORAGE_KEY_TEMPLATES, SEED_TEMPLATES);
export const questionBankStore = createLocalStore<QuestionBankItem>(STORAGE_KEY_QB, SEED_QUESTION_BANK);
export const draftStore = createLocalObjectStore<any>(STORAGE_KEY_DRAFT, {});

export const subscribeToAssignments = assignmentsStore.subscribe;

export async function syncAssignmentsWithBackend(): Promise<Assignment[]> {
  if (!hasStoredToken()) return assignmentsStore.get();
  try {
    const live = await api.get<any[]>('/assignments');
    if (Array.isArray(live)) {
      const mapped: Assignment[] = live.map((a: any) => ({
        id: a.id,
        assignmentCode: a.assignmentCode || a.code || `HW-${(a.id || '').slice(-4).toUpperCase()}`,
        title: a.title || '',
        description: a.description || '',
        type: a.type || 'Homework',
        classId: a.classId || a.class_id || 'class_10',
        className: a.className || a.class_name || 'Class 10 - Mathematics',
        batchId: a.batchId || a.batch_id || undefined,
        batchName: a.batchName || a.batch_name || 'General Batch',
        targetType: a.targetType || 'batch',
        studentIds: a.studentIds || [],
        chapterId: a.chapterId || undefined,
        chapterName: a.chapterName || undefined,
        topicId: a.topicId || undefined,
        topicName: a.topicName || undefined,
        difficulty: a.difficulty || 'Medium',
        questions: a.questions || [],
        attachments: a.attachments || [],
        instructions: a.instructions || 'Complete all questions with working steps.',
        assignedDate: a.assignedDate || a.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
        dueDate: a.dueDate || a.due_date || new Date().toISOString().split('T')[0],
        expectedMarks: Number(a.expectedMarks || a.total_points) || 100,
        estimatedTime: a.estimatedTime || '45 mins',
        priority: a.priority || 'Normal',
        status: a.status || 'Active',
        solution: a.solution || {},
        teacherNotes: a.teacherNotes || undefined,
        studentSubmissions: a.studentSubmissions || {},
        templateId: a.templateId || undefined,
        teacherId: a.teacherId || a.teacher_id || undefined,
        createdAt: a.createdAt || a.created_at || new Date().toISOString(),
        updatedAt: a.updatedAt || a.updated_at || new Date().toISOString(),
      }));
      assignmentsStore.set(mapped.map((item) => AssignmentService.refreshComputedStatus(item)));
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync assignments from Express backend:', err);
  }
  return assignmentsStore.get();
}

export async function syncTemplatesWithBackend(): Promise<AssignmentTemplate[]> {
  if (!hasStoredToken()) return templatesStore.get();
  try {
    const live = await api.get<AssignmentTemplate[]>('/assignment-templates');
    if (Array.isArray(live)) {
      templatesStore.set(live);
      return live;
    }
  } catch (err) {
    console.warn('Could not sync assignment templates from backend:', err);
  }
  return templatesStore.get();
}

export async function syncQuestionBankWithBackend(): Promise<QuestionBankItem[]> {
  if (!hasStoredToken()) return questionBankStore.get();
  try {
    const live = await api.get<any[]>('/question-bank');
    if (Array.isArray(live)) {
      const mapped: QuestionBankItem[] = live.map((q: any) => ({
        id: q.id,
        title: q.title || q.topic || 'Question',
        questionText: q.questionText || q.text || q.question_text || '',
        type: q.type || q.q_type || 'Short',
        difficulty: q.difficulty || 'Medium',
        marks: Number(q.marks) || 5,
        classLevel: q.classLevel || q.class_level || 'Class 10',
        chapterName: q.chapterName || q.chapter || q.chapter_name || '',
        topicName: q.topicName || q.topic || q.topic_name || '',
        tags: Array.isArray(q.tags) ? q.tags : [],
        solution: q.solution || '',
        formula: q.formula || '',
        hints: Array.isArray(q.hints) ? q.hints : (q.hint ? [q.hint] : []),
        usageCount: Number(q.usageCount) || 0,
      }));
      questionBankStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync question bank from backend:', err);
  }
  return questionBankStore.get();
}

if (typeof window !== 'undefined') {
  syncAssignmentsWithBackend();
  syncTemplatesWithBackend();
  syncQuestionBankWithBackend();
}

export class AssignmentService {
  // ----------------------------------------------------
  // Persistent Storage Initializers
  // ----------------------------------------------------

  private static loadAssignments(): Assignment[] {
    const all = assignmentsStore.get().map((a) => this.refreshComputedStatus(a));
    const activeTeacherId = getActiveTeacherId();
    if (!activeTeacherId) return all;
    return all.filter((a) => isOwnedByActiveTeacher(a.teacherId));
  }

  private static saveAssignments(assignments: Assignment[]): void {
    assignmentsStore.set(assignments);
  }

  public static async syncWithBackend(): Promise<Assignment[]> {
    return await syncAssignmentsWithBackend();
  }

  // ----------------------------------------------------
  // Status & Date Computations
  // ----------------------------------------------------

  public static refreshComputedStatus(assignment: Assignment): Assignment {
    if (assignment.status === 'Draft' || assignment.status === 'Archived') {
      return assignment;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const assignedDate = assignment.assignedDate;
    const dueDate = assignment.dueDate;

    // Check if all active submissions are checked
    const submissions = Object.values(assignment.studentSubmissions || {});
    if (submissions.length > 0) {
      const allFinished = submissions.every(
        (s) => s.status === 'Checked' || s.status === 'Excused'
      );
      if (allFinished) {
        return { ...assignment, status: 'Completed' };
      }
    }

    if (assignedDate > todayStr) {
      return { ...assignment, status: 'Scheduled' };
    }

    if (dueDate < todayStr) {
      return { ...assignment, status: 'Overdue' };
    }

    // Due within 3 days (including today)
    const dueTime = new Date(dueDate).getTime();
    const todayTime = new Date(todayStr).getTime();
    const diffDays = Math.ceil((dueTime - todayTime) / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= 3) {
      return { ...assignment, status: 'Due Soon' };
    }

    return { ...assignment, status: 'Active' };
  }

  // ----------------------------------------------------
  // Code Generator (HW-0001, HW-0002, ...)
  // ----------------------------------------------------

  public static generateAssignmentCode(): string {
    const list = this.loadAssignments();
    let maxNum = 0;
    list.forEach((item) => {
      const match = item.assignmentCode?.match(/HW-(\d+)/i);
      if (match && match[1]) {
        const val = parseInt(match[1], 10);
        if (val > maxNum) maxNum = val;
      }
    });
    const nextNum = maxNum + 1;
    return `HW-${String(nextNum).padStart(4, '0')}`;
  }

  // ----------------------------------------------------
  // Core Assignment CRUD
  // ----------------------------------------------------

  public static getAssignments(): Assignment[] {
    return this.loadAssignments();
  }

  public static getAssignmentById(id: string): Assignment | undefined {
    const list = this.loadAssignments();
    return list.find((a) => a.id === id);
  }

  public static createAssignment(
    payload: Omit<Assignment, 'id' | 'assignmentCode' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      assignmentCode?: string;
    }
  ): Assignment {
    const list = this.loadAssignments();
    const id = payload.id || generateSafeId("hw");
    const assignmentCode = payload.assignmentCode || this.generateAssignmentCode();
    const now = new Date().toISOString();

    // Sum marks if questions exist
    let totalMarks = payload.expectedMarks;
    if (payload.questions && payload.questions.length > 0) {
      totalMarks = payload.questions.reduce((sum, q) => sum + (q.marks || 0), 0);
    }

    // Calculate difficulty if mixed
    let difficulty = payload.difficulty;
    if (payload.questions && payload.questions.length > 1) {
      const diffs = new Set(payload.questions.map((q) => q.difficulty).filter(Boolean));
      if (diffs.size > 1) {
        difficulty = 'Mixed';
      }
    }

    const activeTeacherId = getActiveTeacherId();
    const newAssignment: Assignment = {
      teacherId: activeTeacherId || undefined,
      ...payload,
      id,
      assignmentCode,
      expectedMarks: totalMarks,
      difficulty,
      createdAt: now,
      updatedAt: now,
      status: this.refreshComputedStatus({
        ...payload,
        id,
        assignmentCode,
        expectedMarks: totalMarks,
        difficulty,
        createdAt: now,
        updatedAt: now,
      } as Assignment).status,
    };

    const updatedList = [newAssignment, ...list];
    this.saveAssignments(updatedList);

    // Persist to backend API
    api.post('/assignments', newAssignment)
      .catch((err) => console.warn('Could not save assignment via backend API:', err));

    // Increment question usage in Question Bank
    if (newAssignment.questions) {
      newAssignment.questions.forEach((q) => {
        if (q.questionId) {
          this.incrementQuestionUsage(q.questionId);
        }
      });
    }

    return newAssignment;
  }

  public static updateAssignment(assignment: Assignment): Assignment {
    const list = this.loadAssignments();
    const now = new Date().toISOString();

    let totalMarks = assignment.expectedMarks;
    if (assignment.questions && assignment.questions.length > 0) {
      totalMarks = assignment.questions.reduce((sum, q) => sum + (q.marks || 0), 0);
    }

    let difficulty = assignment.difficulty;
    if (assignment.questions && assignment.questions.length > 1) {
      const diffs = new Set(assignment.questions.map((q) => q.difficulty).filter(Boolean));
      if (diffs.size > 1) {
        difficulty = 'Mixed';
      }
    }

    const refreshed = this.refreshComputedStatus({
      ...assignment,
      expectedMarks: totalMarks,
      difficulty,
      updatedAt: now,
    });

    const updatedList = list.map((a) => (a.id === assignment.id ? refreshed : a));
    this.saveAssignments(updatedList);

    api.put(`/assignments/${assignment.id}`, refreshed)
      .catch((err) => console.warn('Could not update assignment via backend API:', err));

    return refreshed;
  }

  public static duplicateAssignment(id: string): Assignment | undefined {
    const original = this.getAssignmentById(id);
    if (!original) return undefined;

    const newCode = this.generateAssignmentCode();
    const newId = generateSafeId("hw");
    const now = new Date().toISOString();

    // Reset student submissions to Not Started
    const resetSubmissions: Record<string, StudentSubmissionRecord> = {};
    if (original.studentSubmissions) {
      Object.entries(original.studentSubmissions).forEach(([stuId, sub]) => {
        resetSubmissions[stuId] = {
          studentId: sub.studentId,
          studentName: sub.studentName,
          rollNumber: sub.rollNumber,
          status: 'Not Started',
        };
      });
    }

    const copy: Assignment = {
      ...original,
      id: newId,
      assignmentCode: newCode,
      title: `${original.title} - Copy`,
      status: 'Active',
      studentSubmissions: resetSubmissions,
      createdAt: now,
      updatedAt: now,
    };

    const refreshed = this.refreshComputedStatus(copy);
    const list = this.loadAssignments();
    this.saveAssignments([refreshed, ...list]);

    api.post('/assignments', refreshed)
      .catch((err) => console.warn('Could not save duplicated assignment via backend API:', err));

    return refreshed;
  }

  public static archiveAssignment(id: string): boolean {
    const list = this.loadAssignments();
    const found = list.find((a) => a.id === id);
    if (!found) return false;

    found.status = 'Archived';
    found.updatedAt = new Date().toISOString();
    this.saveAssignments(list);

    api.put(`/assignments/${id}`, { status: 'Archived', updatedAt: found.updatedAt })
      .catch((err) => console.warn('Could not archive assignment via backend API:', err));
    return true;
  }

  public static restoreAssignment(id: string): boolean {
    const list = this.loadAssignments();
    const found = list.find((a) => a.id === id);
    if (!found) return false;

    found.status = 'Active';
    const refreshed = this.refreshComputedStatus(found);
    const updated = list.map((a) => (a.id === id ? refreshed : a));
    this.saveAssignments(updated);

    api.put(`/assignments/${id}`, { status: 'Active', updatedAt: new Date().toISOString() })
      .catch((err) => console.warn('Could not restore assignment via backend API:', err));
    return true;
  }

  public static deleteAssignmentPermanent(id: string): boolean {
    const list = this.loadAssignments();
    const filtered = list.filter((a) => a.id !== id);
    if (filtered.length === list.length) return false;
    this.saveAssignments(filtered);

    api.delete(`/assignments/${id}`)
      .catch((err) => console.error('Failed to delete assignment via backend API:', err));
    return true;
  }

  // ----------------------------------------------------
  // Filters, Search, Sorting
  // ----------------------------------------------------

  public static filterAssignments(
    filters: HomeworkFilters,
    sortOption: HomeworkSortOption = 'due_soonest'
  ): Assignment[] {
    let list = this.loadAssignments();
    const todayStr = new Date().toISOString().split('T')[0];

    // Status filter
    if (filters.status && filters.status !== 'all') {
      list = list.filter((a) => a.status.toLowerCase() === filters.status.toLowerCase());
    } else {
      // By default, exclude archived unless specifically requested
      list = list.filter((a) => a.status !== 'Archived');
    }

    // Class filter
    if (filters.classLevel && filters.classLevel !== 'all') {
      list = list.filter(
        (a) =>
          a.className?.toLowerCase().includes(filters.classLevel.toLowerCase()) ||
          a.classId?.toLowerCase() === filters.classLevel.toLowerCase()
      );
    }

    // Batch filter
    if (filters.batchId && filters.batchId !== 'all') {
      list = list.filter((a) => a.batchId === filters.batchId);
    }

    // Type filter
    if (filters.type && filters.type !== 'all') {
      list = list.filter((a) => a.type.toLowerCase() === filters.type.toLowerCase());
    }

    // Priority filter
    if (filters.priority && filters.priority !== 'all') {
      list = list.filter((a) => a.priority.toLowerCase() === filters.priority.toLowerCase());
    }

    // Chapter filter
    if (filters.chapter && filters.chapter !== 'all') {
      list = list.filter(
        (a) =>
          a.chapterId === filters.chapter ||
          a.chapterName?.toLowerCase().includes(filters.chapter.toLowerCase())
      );
    }

    // Date range filter
    if (filters.dateRange && filters.dateRange !== 'all') {
      const now = new Date();
      if (filters.dateRange === 'today') {
        list = list.filter((a) => a.dueDate === todayStr);
      } else if (filters.dateRange === 'this_week') {
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];
        list = list.filter((a) => a.dueDate >= todayStr && a.dueDate <= nextWeek);
      } else if (filters.dateRange === 'this_month') {
        const yearMonth = todayStr.substring(0, 7);
        list = list.filter((a) => a.dueDate.startsWith(yearMonth));
      } else if (filters.dateRange === 'overdue') {
        list = list.filter((a) => a.dueDate < todayStr && a.status !== 'Completed');
      }
    }

    // Search query
    if (filters.search && filters.search.trim() !== '') {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.assignmentCode.toLowerCase().includes(q) ||
          a.description?.toLowerCase().includes(q) ||
          a.chapterName?.toLowerCase().includes(q) ||
          a.topicName?.toLowerCase().includes(q) ||
          a.className?.toLowerCase().includes(q) ||
          a.batchName?.toLowerCase().includes(q) ||
          a.questions?.some((qu) => qu.questionText.toLowerCase().includes(q))
      );
    }

    // Sorting
    list.sort((a, b) => {
      switch (sortOption) {
        case 'due_soonest':
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case 'due_latest':
          return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'highest_marks':
          return (b.expectedMarks || 0) - (a.expectedMarks || 0);
        case 'lowest_marks':
          return (a.expectedMarks || 0) - (b.expectedMarks || 0);
        case 'priority': {
          const pOrder: Record<string, number> = { High: 3, Normal: 2, Low: 1 };
          return (pOrder[b.priority] || 0) - (pOrder[a.priority] || 0);
        }
        case 'most_questions':
          return (b.questions?.length || 0) - (a.questions?.length || 0);
        default:
          return 0;
      }
    });

    return list;
  }

  // ----------------------------------------------------
  // Dashboard & Summary Queries
  // ----------------------------------------------------

  public static getStats(): HomeworkStats {
    const list = this.loadAssignments();
    let total = 0;
    let active = 0;
    let dueSoon = 0;
    let overdue = 0;
    let completed = 0;
    let drafts = 0;
    let archived = 0;
    let totalSubmissionsToReview = 0;

    list.forEach((a) => {
      total++;
      if (a.status === 'Archived') archived++;
      else if (a.status === 'Draft') drafts++;
      else if (a.status === 'Completed') completed++;
      else if (a.status === 'Overdue') overdue++;
      else if (a.status === 'Due Soon') dueSoon++;
      else active++;

      if (a.studentSubmissions) {
        Object.values(a.studentSubmissions).forEach((s) => {
          if (s.status === 'Submitted') {
            totalSubmissionsToReview++;
          }
        });
      }
    });

    return {
      total,
      active,
      dueSoon,
      overdue,
      completed,
      drafts,
      archived,
      totalSubmissionsToReview,
    };
  }

  public static getActiveAssignments(): Assignment[] {
    return this.loadAssignments().filter(
      (a) => a.status === 'Active' || a.status === 'Due Soon' || a.status === 'Scheduled'
    );
  }

  public static getDueSoonAssignments(): Assignment[] {
    return this.loadAssignments().filter((a) => a.status === 'Due Soon');
  }

  public static getOverdueAssignments(): Assignment[] {
    return this.loadAssignments().filter((a) => a.status === 'Overdue');
  }

  // ----------------------------------------------------
  // Student Progress & Submissions
  // ----------------------------------------------------

  public static getAssignmentProgress(assignmentId: string): AssignmentProgressSummary {
    const assignment = this.getAssignmentById(assignmentId);
    if (!assignment || !assignment.studentSubmissions) {
      return {
        totalAssigned: 0,
        submitted: 0,
        checked: 0,
        pending: 0,
        notSubmitted: 0,
        excused: 0,
        averageMarks: 0,
      };
    }

    const list = Object.values(assignment.studentSubmissions);
    const totalAssigned = list.length;
    let submitted = 0;
    let checked = 0;
    let notSubmitted = 0;
    let excused = 0;
    let sumMarks = 0;
    let countMarks = 0;

    list.forEach((s) => {
      if (s.status === 'Submitted') submitted++;
      if (s.status === 'Checked') {
        checked++;
        if (typeof s.marksObtained === 'number') {
          sumMarks += s.marksObtained;
          countMarks++;
        }
      }
      if (s.status === 'Not Submitted' || s.status === 'Not Started') notSubmitted++;
      if (s.status === 'Excused') excused++;
    });

    const pending = totalAssigned - checked - excused;
    const averageMarks = countMarks > 0 ? Math.round((sumMarks / countMarks) * 10) / 10 : undefined;

    return {
      totalAssigned,
      submitted: submitted + checked,
      checked,
      pending,
      notSubmitted,
      excused,
      averageMarks,
    };
  }

  public static updateStudentSubmission(
    assignmentId: string,
    studentId: string,
    updates: Partial<StudentSubmissionRecord>
  ): Assignment | undefined {
    const assignment = this.getAssignmentById(assignmentId);
    if (!assignment) return undefined;

    if (!assignment.studentSubmissions) {
      assignment.studentSubmissions = {};
    }

    const current = assignment.studentSubmissions[studentId] || {
      studentId,
      studentName: 'Student',
      status: 'Not Started' as StudentHomeworkStatus,
    };

    assignment.studentSubmissions[studentId] = {
      ...current,
      ...updates,
    };

    // Update local storage without overwriting assignment definitions in Firestore
    const refreshed = this.refreshComputedStatus(assignment);
    const list = this.loadAssignments();
    const updatedList = list.map((a) => (a.id === assignment.id ? refreshed : a));
    this.saveAssignments(updatedList);

    // Persist submission via backend API
    api.post(`/assignments/${assignmentId}/submissions`, assignment.studentSubmissions[studentId])
      .catch((err) => console.warn('Could not sync submission via backend API:', err));

    return refreshed;
  }

  public static recordAssignmentMarks(
    assignmentId: string,
    studentId: string,
    marks: number,
    feedback?: string
  ): Assignment | undefined {
    const assignment = this.getAssignmentById(assignmentId);
    if (!assignment) return undefined;

    const max = assignment.expectedMarks || 100;
    const cleanMarks = Math.max(0, Math.min(max, marks));
    const nowStr = new Date().toISOString().split('T')[0];

    return this.updateStudentSubmission(assignmentId, studentId, {
      marksObtained: cleanMarks,
      feedback: feedback !== undefined ? feedback : assignment.studentSubmissions?.[studentId]?.feedback,
      checkedDate: nowStr,
      status: 'Checked',
    });
  }

  public static markAllSubmittedAsChecked(assignmentId: string, defaultFeedback = 'Checked'): Assignment | undefined {
    const assignment = this.getAssignmentById(assignmentId);
    if (!assignment || !assignment.studentSubmissions) return assignment;

    const nowStr = new Date().toISOString().split('T')[0];
    Object.values(assignment.studentSubmissions).forEach((s) => {
      if (s.status === 'Submitted') {
        s.status = 'Checked';
        s.checkedDate = nowStr;
        if (!s.marksObtained && assignment.expectedMarks) {
          s.marksObtained = assignment.expectedMarks;
        }
        if (!s.feedback) {
          s.feedback = defaultFeedback;
        }
      }
    });

    return this.updateAssignment(assignment);
  }

  // ----------------------------------------------------
  // Question Bank
  // ----------------------------------------------------

  public static getQuestionBank(searchQuery = '', classLevel = '', chapter = ''): QuestionBankItem[] {
    try {
      let list = questionBankStore.get();
      if (!list || list.length === 0) {
        questionBankStore.set(SEED_QUESTION_BANK);
        list = SEED_QUESTION_BANK;
      }

      if (classLevel && classLevel !== 'all') {
        list = list.filter((q) => q.classLevel.toLowerCase().includes(classLevel.toLowerCase()));
      }

      if (chapter && chapter !== 'all') {
        list = list.filter((q) => q.chapterName.toLowerCase().includes(chapter.toLowerCase()));
      }

      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        list = list.filter(
          (q) =>
            q.title.toLowerCase().includes(query) ||
            q.questionText.toLowerCase().includes(query) ||
            q.topicName.toLowerCase().includes(query) ||
            q.tags?.some((t) => t.toLowerCase().includes(query))
        );
      }

      return list;
    } catch {
      return SEED_QUESTION_BANK;
    }
  }

  public static addQuestionToBank(item: Omit<QuestionBankItem, 'id' | 'usageCount'>): QuestionBankItem {
    const newItem: QuestionBankItem = {
      ...item,
      id: generateSafeId("qb"),
      usageCount: 0,
    };
    questionBankStore.update((items) => {
      const updated = [newItem, ...items];
      return updated;
    });

    api.post('/question-bank', newItem)
      .catch((err) => console.warn('Could not save question via backend API:', err));

    return newItem;
  }

  public static incrementQuestionUsage(questionId: string): void {
    questionBankStore.update((items) => {
      return items.map((q) => (q.id === questionId ? { ...q, usageCount: (q.usageCount || 0) + 1 } : q));
    });
  }

  // ----------------------------------------------------
  // Assignment Templates
  // ----------------------------------------------------

  public static getTemplates(): AssignmentTemplate[] {
    const list = templatesStore.get();
    if (!list) return [];
    return list;
  }

  public static createTemplate(payload: Omit<AssignmentTemplate, 'id' | 'createdAt' | 'updatedAt'>): AssignmentTemplate {
    const now = new Date().toISOString();
    const newTmpl: AssignmentTemplate = {
      ...payload,
      id: generateSafeId("tmpl"),
      createdAt: now,
      updatedAt: now,
    };
    templatesStore.update((templates) => {
      const updated = [newTmpl, ...(templates || [])];
      return updated;
    });

    api.post('/assignment-templates', newTmpl)
      .catch((err) => console.warn('Could not save template via backend API:', err));

    return newTmpl;
  }

  public static deleteTemplate(templateId: string): boolean {
    const list = this.getTemplates();
    let deleted = false;
    templatesStore.update((templates) => {
      const filtered = templates.filter((t) => t.id !== templateId);
      deleted = filtered.length !== templates.length;
      return filtered;
    });

    api.delete(`/assignment-templates/${templateId}`)
      .catch((err) => console.warn('Could not delete template via backend API:', err));

    return deleted;
  }

  // ----------------------------------------------------
  // Draft Autosave
  // ----------------------------------------------------

  public static saveDraft(draftData: any): void {
    try {
      draftStore.set({ data: draftData, savedAt: new Date().toISOString() });
    } catch {
      // ignore
    }
  }

  public static getDraft(): { data: any; savedAt: string } | null {
    try {
      return draftStore.get();
    } catch {
      // ignore
    }
    return null;
  }

  public static clearDraft(): void {
    try {
      draftStore.set(null);
    } catch {
      // ignore
    }
  }

  // ----------------------------------------------------
  // Progress CSV Export
  // ----------------------------------------------------

  public static exportAssignmentProgressCSV(assignment: Assignment): void {
    const submissions = Object.values(assignment.studentSubmissions || {});
    const headers = [
      'Roll Number',
      'Student Name',
      'Status',
      'Submitted Date',
      'Checked Date',
      `Marks Obtained (Max: ${assignment.expectedMarks})`,
      'Teacher Feedback',
    ];

    const rows = submissions.map((sub) => [
      sub.rollNumber || '',
      `"${sub.studentName.replace(/"/g, '""')}"`,
      sub.status,
      sub.submittedDate || '—',
      sub.checkedDate || '—',
      sub.marksObtained !== undefined ? sub.marksObtained : '—',
      `"${(sub.feedback || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `${assignment.assignmentCode}_${assignment.title.replace(/[^a-zA-Z0-9]/g, '_')}_Progress.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
