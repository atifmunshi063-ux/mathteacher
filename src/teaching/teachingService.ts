import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ClassItem,
  BatchItem,
  ScheduleItem,
  ScheduleConflict,
  ClassStats,
  ScheduleStatusType,
} from './types';
import { INITIAL_CLASSES, INITIAL_BATCHES, INITIAL_SCHEDULES } from './seedData';
import { getAllStudents, updateStudent, subscribeToStudentStore } from '../students/service';
import { Student } from '../students/types';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';

import { createMemoryStore, createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';
import { setupBatchDriveFolders, isGoogleDriveConnected } from '../services/googleDriveService';

const CLASSES_STORAGE_KEY = 'mathteacher_classes_v3';
const BATCHES_STORAGE_KEY = 'mathteacher_batches_v3';
const SCHEDULES_STORAGE_KEY = 'mathteacher_schedules_v3';

export const classesStore = createLocalStore<ClassItem>(CLASSES_STORAGE_KEY, INITIAL_CLASSES);
export const batchesStore = createLocalStore<BatchItem>(BATCHES_STORAGE_KEY, INITIAL_BATCHES);
export const schedulesStore = createLocalStore<ScheduleItem>(SCHEDULES_STORAGE_KEY, INITIAL_SCHEDULES);

const pendingDeletedBatchIds = new Set<string>();

/**
 * Synchronize batches from Backend API
 */
export async function syncBatchesWithBackend(): Promise<BatchItem[]> {
  if (!hasStoredToken()) return batchesStore.get();
  try {
    const backendBatches = await api.get<any[]>('/batches');
    if (Array.isArray(backendBatches)) {
      const existing = batchesStore.get();
      const mapped: BatchItem[] = backendBatches
        .filter((b: any) => !pendingDeletedBatchIds.has(b.id))
        .map((b: any) => {
        const prev = existing.find((e) => e.id === b.id);
        const timings = (b.timing || '06:00 PM - 07:30 PM').split('-');
        const startTime = timings[0]?.trim() || prev?.startTime || '06:00 PM';
        const endTime = timings[1]?.trim() || prev?.endTime || '07:30 PM';
        const days = b.days
          ? (Array.isArray(b.days) ? b.days : b.days.split(',').map((d: string) => d.trim()))
          : (prev?.days || ['Monday', 'Wednesday', 'Friday']);

        return {
          id: b.id,
          name: b.name,
          teacherId: b.teacher_id || b.teacherId || prev?.teacherId || undefined,
          code: b.code || prev?.code || `B-${b.id.slice(-4).toUpperCase()}`,
          inviteCode: b.invite_code || b.inviteCode || prev?.inviteCode || `INV-${b.id.slice(-4).toUpperCase()}`,
          board: prev?.board || 'West Bengal Board',
          academicClass: (b.grade || prev?.academicClass || 'Class 10') as any,
          classId: b.class_id || prev?.classId || 'class_10',
          className: b.grade || prev?.className || 'Class 10',
          studentIds: prev?.studentIds || [],
          capacity: b.max_students || prev?.capacity || 35,
          days,
          startTime,
          endTime,
          status: prev?.status || 'active',
          notes: prev?.notes || '',
          createdAt: b.created_at || prev?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

      batchesStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync batches with Express API:', err);
  }

  return batchesStore.get();
}

export async function syncClassesWithBackend(): Promise<ClassItem[]> {
  if (!hasStoredToken()) return classesStore.get();
  try {
    const backendClasses = await api.get<any[]>('/classes');
    if (Array.isArray(backendClasses) && backendClasses.length > 0) {
      const existing = classesStore.get();
      const mapped: ClassItem[] = backendClasses.map((c: any) => {
        const prev = existing.find((e) => e.id === c.id);
        return {
          id: c.id,
          name: c.name,
          teacherId: c.teacher_id || c.teacherId || prev?.teacherId || undefined,
          academicClass: c.academic_class || prev?.academicClass || 'Class 10',
          subject: c.subject || 'Mathematics',
          description: c.description || '',
          maxStudents: c.max_students || prev?.maxStudents || 35,
          batchIds: prev?.batchIds || [],
          status: c.status || prev?.status || 'active',
          colorTheme: c.color_theme || prev?.colorTheme || 'indigo',
          createdAt: c.created_at || prev?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

      const map = new Map<string, ClassItem>();
      existing.forEach((item) => map.set(item.id, item));
      mapped.forEach((item) => map.set(item.id, item));
      const merged = Array.from(map.values());

      classesStore.set(merged);
      return merged;
    }
  } catch (err) {
    console.warn('Could not sync classes with Express API:', err);
  }

  const current = classesStore.get();
  if (current.length === 0 && INITIAL_CLASSES.length > 0) {
    classesStore.set(INITIAL_CLASSES);
    return INITIAL_CLASSES;
  }
  return current;
}

export const subscribeToTeachingStore = (listener: () => void) => {
  const unsub1 = classesStore.subscribe(listener);
  const unsub2 = batchesStore.subscribe(listener);
  const unsub3 = schedulesStore.subscribe(listener);
  return () => {
    unsub1();
    unsub2();
    unsub3();
  };
};

/**
 * Convert standard time string (e.g. "09:00 AM", "04:30 PM", "14:30") to minutes from midnight
 */
export function timeStringToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.trim().toUpperCase();

  // Check 12-hour AM/PM format
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const meridiem = match12[3];

    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  // Fallback direct HH:MM
  const parts = clean.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    return h * 60 + m;
  }

  return 0;
}

/**
 * Format minutes from midnight to friendly 12h AM/PM string
 */
export function minutesToTimeString(minutes: number): string {
  const normalized = Math.max(0, Math.min(24 * 60 - 1, minutes));
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mStr = String(m).padStart(2, '0');
  return `${String(h12).padStart(2, '0')}:${mStr} ${meridiem}`;
}

// Ensure batches are synced with real student IDs from Step 3 student database
function syncBatchStudentAssignments(batches: BatchItem[]): BatchItem[] {
  try {
    const students = getAllStudents();
    return batches.map((batch) => {
      // Find all active students currently assigned to this batch
      const matching = students
        .filter((s) => s.batchId === batch.id && s.status === 'active')
        .map((s) => s.id);

      return {
        ...batch,
        studentIds: matching,
        status: matching.length >= batch.capacity ? 'full' : batch.status === 'full' ? 'active' : batch.status,
      };
    });
  } catch {
    return batches;
  }
}

// -----------------------------------------------------------------------------
// LOAD & SAVE
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// CLASSES API
// -----------------------------------------------------------------------------

export function getClasses(): ClassItem[] {
  const activeTeacherId = getActiveTeacherId();
  const all = classesStore.get();
  if (!activeTeacherId) return all;
  return all.filter((c) => isOwnedByActiveTeacher(c.teacherId));
}

export function getClassesRaw(): ClassItem[] {
  return classesStore.get();
}

export function getClassById(id: string): ClassItem | undefined {
  return getClasses().find((c) => c.id === id);
}

export function createClass(classData: Partial<ClassItem>): { success: boolean; classItem?: ClassItem; error?: string } {
  if (!classData.name || !classData.name.trim()) {
    return { success: false, error: 'Class name is required.' };
  }
  if (!classData.academicClass) {
    return { success: false, error: 'Academic Class grade is required.' };
  }

  const classes = getClassesRaw();
  const activeTeacherId = getActiveTeacherId();
  const id = generateSafeId("class");
  const now = new Date().toISOString();

  const newClass: ClassItem = {
    id,
    teacherId: classData.teacherId || activeTeacherId || undefined,
    name: classData.name.trim(),
    academicClass: classData.academicClass,
    subject: classData.subject?.trim() || 'Mathematics',
    description: classData.description?.trim() || '',
    maxStudents: Number(classData.maxStudents) || 35,
    batchIds: classData.batchIds || [],
    status: classData.status || 'active',
    colorTheme: classData.colorTheme || 'indigo',
    createdAt: now,
    updatedAt: now,
  };

  classesStore.update(classes => {
    const updated = [newClass, ...classes];
    return updated;
  });

  api.post('/classes', {
    id: newClass.id,
    name: newClass.name,
    academic_class: newClass.academicClass,
    subject: newClass.subject,
    description: newClass.description,
    max_students: newClass.maxStudents,
    status: newClass.status,
    color_theme: newClass.colorTheme,
  }).catch((err) => console.warn('Failed to save class to Express API:', err));

  return { success: true, classItem: newClass };
}

export function updateClass(id: string, updates: Partial<ClassItem>): { success: boolean; classItem?: ClassItem; error?: string } {
  const classes = getClasses();
  const index = classes.findIndex((c) => c.id === id);
  if (index === -1) {
    return { success: false, error: 'Class not found.' };
  }

  const existing = classes[index];
  const merged: ClassItem = {
    ...existing,
    ...updates,
    id: existing.id,
    updatedAt: new Date().toISOString(),
  };

  classesStore.update(classes => {
    classes[index] = merged;
    return classes;
  });

  api.put(`/classes/${id}`, {
    name: merged.name,
    academic_class: merged.academicClass,
    subject: merged.subject,
    description: merged.description,
    max_students: merged.maxStudents,
    status: merged.status,
    color_theme: merged.colorTheme,
  }).catch((err) => console.warn('Failed to update class in Express API:', err));

  return { success: true, classItem: merged };
}

export function archiveClass(id: string): { success: boolean; error?: string } {
  const classes = getClasses();
  const index = classes.findIndex((c) => c.id === id);
  if (index === -1) {
    return { success: false, error: 'Class not found.' };
  }

  classesStore.update(classes => {
    classes[index] = {
      ...classes[index],
      status: 'archived',
      updatedAt: new Date().toISOString(),
    };
    return classes;
  });

  api.delete(`/classes/${id}`).catch((err) => console.warn('Failed to delete class in Express API:', err));

  return { success: true };
}

// -----------------------------------------------------------------------------
// BATCHES API
// -----------------------------------------------------------------------------

export function getBatches(): BatchItem[] {
  const activeTeacherId = getActiveTeacherId();
  const all = syncBatchStudentAssignments(batchesStore.get());
  if (!activeTeacherId) return all;
  return all.filter((b) => isOwnedByActiveTeacher(b.teacherId));
}

export function getBatchesRaw(): BatchItem[] {
  return syncBatchStudentAssignments(batchesStore.get());
}

export function getBatchById(id: string): BatchItem | undefined {
  return getBatches().find((b) => b.id === id);
}

export function createBatch(batchData: Partial<BatchItem>): { success: boolean; batchItem?: BatchItem; error?: string } {
  if (!batchData.name || !batchData.name.trim()) {
    return { success: false, error: 'Batch Name is required.' };
  }

  const batches = getBatchesRaw();
  const activeTeacherId = getActiveTeacherId();
  const id = generateSafeId("batch");
  const now = new Date().toISOString();

  // Find linked class if available
  const classes = getClassesRaw();
  const matchedClass = classes.find((c) => c.academicClass === batchData.className || c.id === batchData.classId);

  const newBatch: BatchItem = {
    id,
    teacherId: batchData.teacherId || activeTeacherId || undefined,
    code: batchData.code?.trim().toUpperCase() || `B-${Date.now().toString().slice(-4)}`,
    inviteCode: `INV-${Date.now().toString().slice(-4)}`,
    name: batchData.name.trim(),
    board: (batchData.board as any) || 'West Bengal Board',
    academicClass: (matchedClass?.academicClass as any) || 'General',
    classId: matchedClass?.id || batchData.classId || 'general',
    className: batchData.className || 'General Batch',
    studentIds: batchData.studentIds || [],
    capacity: Number(batchData.capacity) || 35,
    days: batchData.days || ['Monday', 'Wednesday', 'Friday'],
    startTime: batchData.startTime || '09:00 AM',
    endTime: batchData.endTime || '10:15 AM',
    status: batchData.status || 'active',
    notes: batchData.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  batchesStore.update(batches => {
    const updated = [newBatch, ...batches];
    return updated;
  });

  // Also update class batchIds if matched
  if (matchedClass) {
    const updatedBatchIds = Array.from(new Set([...matchedClass.batchIds, id]));
    updateClass(matchedClass.id, { batchIds: updatedBatchIds });
  }

  api.post('/batches', {
    id: newBatch.id,
    name: newBatch.name,
    grade: newBatch.academicClass || newBatch.className || '',
    timing: `${newBatch.startTime} - ${newBatch.endTime}`,
    days: (newBatch.days || []).join(', '),
    fee_amount: (newBatch as any).feeAmount || 0,
    max_students: newBatch.capacity || 30,
    class_id: newBatch.classId || null,
    invite_code: newBatch.inviteCode || null,
  }).catch((err) => console.warn('Failed to save batch to Express API:', err));

  // If Google Drive is connected, asynchronously set up batch folders in Drive
  if (typeof window !== 'undefined' && isGoogleDriveConnected()) {
    setupBatchDriveFolders(newBatch.className || newBatch.academicClass, newBatch.name)
      .then((driveInfo) => {
        updateBatch(newBatch.id, {
          driveFolderId: driveInfo.batchFolderId,
          driveFolderUrl: driveInfo.batchFolderUrl,
          studyMaterialsFolderId: driveInfo.studyMaterialsFolderId,
          studyMaterialsUrl: driveInfo.studyMaterialsUrl,
          homeworkFolderId: driveInfo.homeworkFolderId,
          homeworkUrl: driveInfo.homeworkUrl,
          testPapersFolderId: driveInfo.testPapersFolderId,
          testPapersUrl: driveInfo.testPapersUrl,
          doubtsFolderId: driveInfo.doubtsFolderId,
          doubtsUrl: driveInfo.doubtsUrl,
          feeReceiptsFolderId: driveInfo.feeReceiptsFolderId,
          feeReceiptsUrl: driveInfo.feeReceiptsUrl,
          commonClassResourcesUrl: driveInfo.commonClassResourcesUrl,
        });
      })
      .catch((e) => console.warn('Background Drive folder creation skipped:', e));
  }

  return { success: true, batchItem: newBatch };
}

export function updateBatch(id: string, updates: Partial<BatchItem>): { success: boolean; batchItem?: BatchItem; error?: string } {
  const batches = getBatches();
  const index = batches.findIndex((b) => b.id === id);
  if (index === -1) {
    return { success: false, error: 'Batch not found.' };
  }

  const existing = batches[index];
  const merged: BatchItem = {
    ...existing,
    ...updates,
    id: existing.id,
    updatedAt: new Date().toISOString(),
  };

  // Check capacity status
  if (merged.studentIds.length >= merged.capacity) {
    merged.status = 'full';
  } else if (merged.status === 'full') {
    merged.status = 'active';
  }

  batchesStore.update(batches => {
    batches[index] = merged;
    return batches;
  });

  api.put(`/batches/${id}`, {
    name: merged.name,
    grade: merged.academicClass,
    timing: `${merged.startTime} - ${merged.endTime}`,
    days: (merged.days || []).join(', '),
    max_students: merged.capacity,
    class_id: merged.classId,
    invite_code: merged.inviteCode,
  }).catch((err) => console.warn('Could not update batch in Express API:', err));

  return { success: true, batchItem: merged };
}

export async function syncBatchWithGoogleDrive(batchId: string): Promise<{ success: boolean; batch?: BatchItem; error?: string }> {
  const batches = getBatches();
  const batch = batches.find(b => b.id === batchId);
  if (!batch) return { success: false, error: 'Batch not found.' };

  try {
    const driveInfo = await setupBatchDriveFolders(batch.className || batch.academicClass, batch.name);
    const updated = updateBatch(batchId, {
      driveFolderId: driveInfo.batchFolderId,
      driveFolderUrl: driveInfo.batchFolderUrl,
      studyMaterialsFolderId: driveInfo.studyMaterialsFolderId,
      studyMaterialsUrl: driveInfo.studyMaterialsUrl,
      homeworkFolderId: driveInfo.homeworkFolderId,
      homeworkUrl: driveInfo.homeworkUrl,
      testPapersFolderId: driveInfo.testPapersFolderId,
      testPapersUrl: driveInfo.testPapersUrl,
      doubtsFolderId: driveInfo.doubtsFolderId,
      doubtsUrl: driveInfo.doubtsUrl,
      feeReceiptsFolderId: driveInfo.feeReceiptsFolderId,
      feeReceiptsUrl: driveInfo.feeReceiptsUrl,
      commonClassResourcesUrl: driveInfo.commonClassResourcesUrl,
    });
    return updated;
  } catch (err: any) {
    console.error('Failed to sync batch with Google Drive:', err);
    return { success: false, error: err?.message || 'Failed to sync with Google Drive.' };
  }
}

export async function syncAllBatchesWithGoogleDrive(): Promise<{ success: boolean; count: number; error?: string }> {
  const batches = getBatches();
  let count = 0;
  for (const b of batches) {
    const res = await syncBatchWithGoogleDrive(b.id);
    if (res.success) count++;
  }
  return { success: true, count };
}

export function deleteBatch(id: string): { success: boolean; error?: string } {
  const batches = getBatches();
  const batch = batches.find((b) => b.id === id);
  if (!batch) {
    return { success: false, error: 'Batch not found.' };
  }

  // Remove from batches store
  batchesStore.update((all) => all.filter((b) => b.id !== id));

  // Unlink from parent class
  const classes = getClasses();
  const parentClass = classes.find((c) => c.batchIds?.includes(id));
  if (parentClass) {
    updateClass(parentClass.id, {
      batchIds: parentClass.batchIds.filter((bid) => bid !== id),
    });
  }

  // Mark pending deletion so concurrent syncs cannot resurrect it
  pendingDeletedBatchIds.add(id);

  // Asynchronously delete via Express API
  api.delete(`/batches/${id}`)
    .catch((err) => console.warn('Failed to delete batch in Express API:', err))
    .finally(() => {
      pendingDeletedBatchIds.delete(id);
    });

  return { success: true };
}

/**
 * Add existing students from Step 3 into a batch
 */
export function addStudentsToBatch(
  batchId: string,
  studentIdsToAdd: string[]
): { success: boolean; addedCount: number; error?: string } {
  const batch = getBatchById(batchId);
  if (!batch) {
    return { success: false, addedCount: 0, error: 'Batch not found.' };
  }

  const currentIds = batch.studentIds || [];
  const newUniqueIds = studentIdsToAdd.filter((id) => !currentIds.includes(id));

  if (newUniqueIds.length === 0) {
    return { success: true, addedCount: 0 };
  }

  // Check capacity
  if (currentIds.length + newUniqueIds.length > batch.capacity) {
    const remainingSpots = Math.max(0, batch.capacity - currentIds.length);
    return {
      success: false,
      addedCount: 0,
      error: `Batch capacity exceeded. This batch has ${remainingSpots} spot(s) remaining (Capacity: ${batch.capacity}, Current: ${currentIds.length}). Increase capacity to add all ${newUniqueIds.length} students.`,
    };
  }

  const updatedIds = [...currentIds, ...newUniqueIds];

  // Update students in Step 3 student store to sync batchId & batchName
  const allStudents = getAllStudents();
  newUniqueIds.forEach((sId) => {
    const student = allStudents.find((s) => s.id === sId);
    if (student) {
      // Remove from old batch if exists
      if (student.batchId && student.batchId !== batch.id) {
        const oldBatch = getBatchById(student.batchId);
        if (oldBatch) {
          const oldBatchUpdatedIds = (oldBatch.studentIds || []).filter(id => id !== sId);
          updateBatch(oldBatch.id, {
            studentIds: oldBatchUpdatedIds,
            status: oldBatchUpdatedIds.length < oldBatch.capacity && oldBatch.status === 'full' ? 'active' : oldBatch.status,
          });
        }
      }

      updateStudent(sId, {
        batchId: batch.id,
        batchName: batch.name,
      });
    }
  });

  updateBatch(batchId, {
    studentIds: updatedIds,
    status: updatedIds.length >= batch.capacity ? 'full' : 'active',
  });

  return { success: true, addedCount: newUniqueIds.length };
}

/**
 * Remove a student from a batch (does NOT delete the student profile!)
 */
export function removeStudentFromBatch(
  batchId: string,
  studentId: string
): { success: boolean; error?: string } {
  const batch = getBatchById(batchId);
  if (!batch) {
    return { success: false, error: 'Batch not found.' };
  }

  const updatedIds = (batch.studentIds || []).filter((id) => id !== studentId);

  // Update student in Step 3 student store to clear batch association
  updateStudent(studentId, {
    batchId: '',
    batchName: 'Unassigned',
  });

  updateBatch(batchId, {
    studentIds: updatedIds,
    status: updatedIds.length < batch.capacity && batch.status === 'full' ? 'active' : batch.status,
  });

  return { success: true };
}

// -----------------------------------------------------------------------------
// JOIN BATCH (STUDENT DRIVEN)
// -----------------------------------------------------------------------------

/**
 * Normalizes batch codes or invite codes:
 * - strips leading/trailing spaces
 * - converts any unicode hyphen/en-dash/em-dash to standard ASCII '-'
 * - removes all internal whitespace
 * - converts to uppercase
 */
export function normalizeBatchCode(code: string): string {
  if (!code) return '';
  return code
    .trim()
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .replace(/\s+/g, '')
    .toUpperCase();
}

/**
 * Robust matcher for finding a batch by code or invite code:
 * Matches:
 * - Exact normalized inviteCode (e.g. 'INV-3947')
 * - Exact normalized batch code (e.g. 'B-0693')
 * - En-dash / Em-dash input (e.g. 'INV–3947' -> 'INV-3947')
 * - Alphanumeric match ignoring hyphens (e.g. 'INV3947', 'B0693')
 * - Numeric suffix only (e.g. '3947', '0693')
 */
export function findBatchByCode(batches: BatchItem[], rawInput: string): BatchItem | undefined {
  if (!rawInput || !rawInput.trim() || !Array.isArray(batches)) return undefined;
  const clean = normalizeBatchCode(rawInput);
  if (!clean) return undefined;
  const alphaNum = clean.replace(/[^A-Z0-9]/g, '');

  return batches.find((b) => {
    const invite = normalizeBatchCode(b.inviteCode || '');
    const code = normalizeBatchCode(b.code || '');
    const inviteAlpha = invite.replace(/[^A-Z0-9]/g, '');
    const codeAlpha = code.replace(/[^A-Z0-9]/g, '');

    // 1. Direct match on normalized strings
    if (clean === invite || clean === code) return true;

    // 2. Pure alphanumeric match (ignoring dashes/spaces)
    if (alphaNum && (alphaNum === inviteAlpha || alphaNum === codeAlpha)) return true;

    // 3. Numeric suffix match (e.g. 3947 matches INV-3947, 0693 matches B-0693)
    if (/^\d{3,6}$/.test(alphaNum)) {
      if (inviteAlpha.endsWith(alphaNum) || codeAlpha.endsWith(alphaNum)) return true;
    }

    return false;
  });
}

export function joinBatchWithCode(studentId: string, inviteCode: string): { success: boolean; batch?: any; error?: string } {
  if (!inviteCode || !inviteCode.trim()) {
    return { success: false, error: 'Please enter a valid invite code.' };
  }
  
  const batches = getBatches();
  const batch = findBatchByCode(batches, inviteCode);
  
  if (!batch) {
    return { success: false, error: 'Invalid invite code. No such batch exists.' };
  }
  
  if (batch.status === 'suspended') {
    return { success: false, error: 'This batch is currently suspended and not accepting new students.' };
  }
  
  const currentIds = batch.studentIds || [];
  if (currentIds.includes(studentId)) {
    return { success: false, error: `You are already enrolled in ${batch.name}.` };
  }
  
  if (currentIds.length >= batch.capacity) {
    return { success: false, error: `Batch ${batch.name} is currently full.` };
  }
  
  // Add the student using the existing helper
  const addResult = addStudentsToBatch(batch.id, [studentId]);
  if (!addResult.success) {
    return { success: false, error: addResult.error };
  }
  
  return { success: true, batch };
}

// -----------------------------------------------------------------------------
// SCHEDULE CONFLICT DETECTION
// -----------------------------------------------------------------------------

export function detectScheduleConflict(candidate: {
  date: string;
  startTime: string;
  endTime: string;
  batchId?: string;
  excludeScheduleId?: string;
}): ScheduleConflict {
  const candStart = timeStringToMinutes(candidate.startTime);
  const candEnd = timeStringToMinutes(candidate.endTime);

  if (candEnd <= candStart) {
    return {
      hasConflict: true,
      message: 'End time must be after start time.',
    };
  }

  const schedules = getSchedules();

  for (const item of schedules) {
    // Skip self when editing
    if (candidate.excludeScheduleId && item.id === candidate.excludeScheduleId) {
      continue;
    }

    // Skip cancelled items
    if (item.status === 'cancelled') {
      continue;
    }

    // Check same date
    if (item.date !== candidate.date) {
      continue;
    }

    const itemStart = timeStringToMinutes(item.startTime);
    const itemEnd = timeStringToMinutes(item.endTime);

    // Overlap condition: startA < endB && endA > startB
    const isOverlapping = candStart < itemEnd && candEnd > itemStart;

    if (isOverlapping) {
      // 1. Check Batch Conflict (Same batch cannot have two classes simultaneously)
      if (candidate.batchId && item.batchId === candidate.batchId) {
        return {
          hasConflict: true,
          type: 'batch',
          conflictingItem: item,
          message: `Batch Conflict: "${item.batchName}" is already scheduled for ${item.className} from ${item.startTime} to ${item.endTime} on ${item.date}.`,
        };
      }

      // 2. Teacher Conflict (Teacher is scheduled for another class at this time)
      return {
        hasConflict: true,
        type: 'teacher',
        conflictingItem: item,
        message: `Schedule Conflict: You already have a class scheduled during this time (${item.className} — ${item.batchName}, ${item.startTime} – ${item.endTime} in $).`,
      };
    }
  }

  return { hasConflict: false };
}

// -----------------------------------------------------------------------------
// SCHEDULES API
// -----------------------------------------------------------------------------

export function getSchedules(): ScheduleItem[] {
  const activeTeacherId = getActiveTeacherId();
  const all = schedulesStore.get();
  if (!activeTeacherId) return all;
  return all.filter((s) => isOwnedByActiveTeacher(s.teacherId));
}

export function getSchedulesRaw(): ScheduleItem[] {
  return schedulesStore.get();
}

export function getScheduleById(id: string): ScheduleItem | undefined {
  return getSchedules().find((s) => s.id === id);
}

export function getSchedulesForDate(dateStr: string): ScheduleItem[] {
  const schedules = getSchedules();
  return schedules
    .filter((s) => s.date === dateStr)
    .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));
}

export function getSchedulesForRange(startDate: string, endDate: string): ScheduleItem[] {
  const schedules = getSchedules();
  return schedules
    .filter((s) => s.date >= startDate && s.date <= endDate)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime);
    });
}

/**
 * Determine live status based on date and time
 */
export function calculateScheduleStatus(item: ScheduleItem): ScheduleStatusType {
  if (item.status === 'cancelled') return 'cancelled';
  if (item.status === 'rescheduled') return 'rescheduled';

  const todayStr = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (item.date < todayStr) {
    return 'completed';
  }

  if (item.date > todayStr) {
    return 'upcoming';
  }

  // Today
  const startMin = timeStringToMinutes(item.startTime);
  const endMin = timeStringToMinutes(item.endTime);

  if (currentMinutes < startMin) {
    return 'upcoming';
  } else if (currentMinutes >= startMin && currentMinutes <= endMin) {
    return 'in-progress';
  } else {
    return 'completed';
  }
}

export function createSchedule(
  data: Partial<ScheduleItem>,
  options?: { ignoreConflicts?: boolean }
): { success: boolean; scheduleItem?: ScheduleItem; conflict?: ScheduleConflict; error?: string } {
  if (!data.classId || !data.batchId) {
    return { success: false, error: 'Class and Batch selection are required.' };
  }
  if (!data.date || !data.startTime || !data.endTime) {
    return { success: false, error: 'Date, Start Time, and End Time are required.' };
  }

  // Check conflicts
  if (!options?.ignoreConflicts) {
    const conflict = detectScheduleConflict({
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      batchId: data.batchId,
    });
    if (conflict.hasConflict) {
      return { success: false, conflict, error: conflict.message };
    }
  }

  const schedules = getSchedules();
  const classes = getClasses();
  const batches = getBatches();

  const matchedClass = classes.find((c) => c.id === data.classId);
  const matchedBatch = batches.find((b) => b.id === data.batchId);

  const startMin = timeStringToMinutes(data.startTime);
  const endMin = timeStringToMinutes(data.endTime);
  const duration = Math.max(15, endMin - startMin);

  const id = generateSafeId("sch");
  const now = new Date().toISOString();

  const newSchedule: ScheduleItem = {
    id,
    classId: data.classId,
    className: matchedClass?.name || data.className || 'Class Mathematics',
    batchId: data.batchId,
    batchName: matchedBatch?.name || data.batchName || 'Default Batch',
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    durationMinutes: duration,
    topic: data.topic?.trim() || '',
    notes: data.notes?.trim() || '',
    recurrence: data.recurrence || { type: 'none' },
    status: data.status || 'upcoming',
    isExtraClass: Boolean(data.isExtraClass),
    extraClassReason: data.extraClassReason?.trim() || undefined,
    colorTheme: matchedClass?.colorTheme || 'indigo',
    createdAt: now,
    updatedAt: now,
  };

  schedulesStore.update(schedules => {
    const updated = [...schedules, newSchedule];
    return updated;
  });

  api.post('/schedules', newSchedule)
    .catch((err) => console.warn('Could not save schedule to Express API:', err));

  return { success: true, scheduleItem: newSchedule };
}

export interface MonthlyRolloverPreview {
  sourceMonth: string; // "YYYY-MM"
  targetMonth: string; // "YYYY-MM"
  regularTemplateCount: number;
  excludedExtraCount: number;
  excludedCancelledCount: number;
  sessionsToCreate: number;
  sessionsAlreadyExisting: number;
}

function buildMonthlyRoutinePlan(sourceMonth: string, targetMonth: string) {
  const allSchedules = getSchedules();
  const sourceItems = allSchedules.filter((s) => s.date.startsWith(`${sourceMonth}-`));

  let excludedExtraCount = 0;
  let excludedCancelledCount = 0;

  // Extract unique weekly routine slots from regular (non-extra, non-cancelled) classes
  const templateMap = new Map<string, { item: ScheduleItem; dayOfWeek: number }>();

  sourceItems.forEach((item) => {
    if (item.isExtraClass) {
      excludedExtraCount += 1;
      return;
    }
    if (item.status === 'cancelled') {
      excludedCancelledCount += 1;
      return;
    }
    const [y, m, d] = item.date.split('-').map(Number);
    const dayOfWeek = new Date(y, m - 1, d).getDay();
    const key = `${item.batchId}|${dayOfWeek}|${item.startTime}|${item.endTime}`;
    if (!templateMap.has(key)) {
      templateMap.set(key, { item, dayOfWeek });
    }
  });

  const existingTargetKeys = new Set(
    allSchedules
      .filter((s) => s.date.startsWith(`${targetMonth}-`))
      .map((s) => `${s.batchId}|${s.date}|${s.startTime}`)
  );

  const [targetYear, targetMonthNum] = targetMonth.split('-').map(Number);
  const daysInTargetMonth = new Date(targetYear, targetMonthNum, 0).getDate();

  const itemsToCreate: ScheduleItem[] = [];
  let sessionsAlreadyExisting = 0;
  const now = new Date().toISOString();

  for (let day = 1; day <= daysInTargetMonth; day += 1) {
    const dt = new Date(targetYear, targetMonthNum - 1, day);
    const dow = dt.getDay();
    const dateStr = `${targetYear}-${String(targetMonthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    templateMap.forEach(({ item, dayOfWeek }) => {
      if (dayOfWeek !== dow) return;
      const targetKey = `${item.batchId}|${dateStr}|${item.startTime}`;
      if (existingTargetKeys.has(targetKey)) {
        sessionsAlreadyExisting += 1;
        return;
      }

      itemsToCreate.push({
        id: generateSafeId('sch'),
        teacherId: item.teacherId,
        classId: item.classId,
        className: item.className,
        batchId: item.batchId,
        batchName: item.batchName,
        date: dateStr,
        startTime: item.startTime,
        endTime: item.endTime,
        durationMinutes: item.durationMinutes,
        room: item.room,
        topic: item.topic || '',
        notes: item.notes || '',
        recurrence: item.recurrence?.type && item.recurrence.type !== 'none'
          ? item.recurrence
          : { type: 'weekly' },
        status: 'upcoming',
        isExtraClass: false,
        colorTheme: item.colorTheme || 'indigo',
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  return {
    preview: {
      sourceMonth,
      targetMonth,
      regularTemplateCount: templateMap.size,
      excludedExtraCount,
      excludedCancelledCount,
      sessionsToCreate: itemsToCreate.length,
      sessionsAlreadyExisting,
    } as MonthlyRolloverPreview,
    itemsToCreate,
  };
}

export function previewMonthlyRoutineRollover(
  sourceMonth: string,
  targetMonth: string
): MonthlyRolloverPreview {
  return buildMonthlyRoutinePlan(sourceMonth, targetMonth).preview;
}

export function copyRoutineToMonth(
  sourceMonth: string,
  targetMonth: string
): { success: boolean; createdCount: number; skippedCount: number; excludedExtraCount: number } {
  const { preview, itemsToCreate } = buildMonthlyRoutinePlan(sourceMonth, targetMonth);

  if (itemsToCreate.length > 0) {
    schedulesStore.update((existing) => [...existing, ...itemsToCreate]);
    itemsToCreate.forEach((sch) => {
      api.post('/schedules', sch)
        .catch((err) => console.warn('Could not save rolled-over schedule to Express API:', err));
    });
  }

  return {
    success: true,
    createdCount: itemsToCreate.length,
    skippedCount: preview.sessionsAlreadyExisting,
    excludedExtraCount: preview.excludedExtraCount,
  };
}

export function updateSchedule(
  id: string,
  updates: Partial<ScheduleItem>,
  options?: { ignoreConflicts?: boolean }
): { success: boolean; scheduleItem?: ScheduleItem; conflict?: ScheduleConflict; error?: string } {
  const schedules = getSchedules();
  const index = schedules.findIndex((s) => s.id === id);
  if (index === -1) {
    return { success: false, error: 'Schedule entry not found.' };
  }

  const existing = schedules[index];
  const targetDate = updates.date || existing.date;
  const targetStart = updates.startTime || existing.startTime;
  const targetEnd = updates.endTime || existing.endTime;
  const targetBatch = updates.batchId || existing.batchId;

  // Check conflicts if time/date/batch changed
  if (!options?.ignoreConflicts) {
    const conflict = detectScheduleConflict({
      date: targetDate,
      startTime: targetStart,
      endTime: targetEnd,
      batchId: targetBatch,
      excludeScheduleId: id,
    });
    if (conflict.hasConflict) {
      return { success: false, conflict, error: conflict.message };
    }
  }

  const startMin = timeStringToMinutes(targetStart);
  const endMin = timeStringToMinutes(targetEnd);
  const duration = Math.max(15, endMin - startMin);

  const merged: ScheduleItem = {
    ...existing,
    ...updates,
    id: existing.id,
    date: targetDate,
    startTime: targetStart,
    endTime: targetEnd,
    durationMinutes: duration,
    updatedAt: new Date().toISOString(),
  };

  schedulesStore.update(schedules => {
    schedules[index] = merged;
    return schedules;
  });

  api.put(`/schedules/${id}`, merged)
    .catch((err) => console.warn('Could not update schedule in Express API:', err));

  return { success: true, scheduleItem: merged };
}

/**
 * Cancel class session with reason and notes (remains in history)
 */
export function cancelSchedule(
  id: string,
  reason: 'Personal reason' | 'Holiday' | 'Student request' | 'Teacher unavailable' | 'Other',
  note?: string
): { success: boolean; error?: string } {
  const schedules = getSchedules();
  const index = schedules.findIndex((s) => s.id === id);
  if (index === -1) {
    return { success: false, error: 'Schedule entry not found.' };
  }

  const cancelledSchedule = {
    ...schedules[index],
    status: 'cancelled' as const,
    cancellation: {
      cancelledAt: new Date().toISOString(),
      reason,
      note: note?.trim(),
    },
    updatedAt: new Date().toISOString(),
  };

  schedulesStore.update(schedules => {
    schedules[index] = cancelledSchedule;
    return schedules;
  });

  api.put(`/schedules/${id}`, cancelledSchedule)
    .catch((err) => console.warn('Could not cancel schedule in Express API:', err));

  return { success: true };
}

/**
 * Reschedule class session to new Date & Time (keeps history)
 */
export function rescheduleClass(
  id: string,
  newDate: string,
  newStartTime: string,
  newEndTime: string,
  reason?: string
): { success: boolean; scheduleItem?: ScheduleItem; conflict?: ScheduleConflict; error?: string } {
  const schedules = getSchedules();
  const index = schedules.findIndex((s) => s.id === id);
  if (index === -1) {
    return { success: false, error: 'Schedule entry not found.' };
  }

  const existing = schedules[index];

  // Conflict check for new timing
  const conflict = detectScheduleConflict({
    date: newDate,
    startTime: newStartTime,
    endTime: newEndTime,
    batchId: existing.batchId,
    excludeScheduleId: id,
  });

  if (conflict.hasConflict) {
    return { success: false, conflict, error: conflict.message };
  }

  const startMin = timeStringToMinutes(newStartTime);
  const endMin = timeStringToMinutes(newEndTime);
  const duration = Math.max(15, endMin - startMin);

  let updatedSchedule: ScheduleItem | undefined;
  schedulesStore.update(schedules => {
    schedules[index] = {
      ...existing,
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      durationMinutes: duration,
      status: 'rescheduled',
      reschedule: {
        rescheduledAt: new Date().toISOString(),
        originalDate: existing.date,
        originalStartTime: existing.startTime,
        originalEndTime: existing.endTime,
        reason: reason?.trim(),
      },
      updatedAt: new Date().toISOString(),
    };
    updatedSchedule = schedules[index];
    return schedules;
  });

  if (updatedSchedule) {
    api.put(`/schedules/${id}`, updatedSchedule)
      .catch((err) => console.warn('Could not reschedule class in Express API:', err));
  }

  return { success: true, scheduleItem: updatedSchedule };
}

// -----------------------------------------------------------------------------
// STATISTICS & NEXT CLASS
// -----------------------------------------------------------------------------

export function getTeachingStats(): ClassStats {
  const classes = getClasses();
  const schedules = getSchedules();
  const todayStr = new Date().toISOString().split('T')[0];

  // Calculate current week start (Monday) and end (Sunday)
  const now = new Date();
  const day = now.getDay();
  const diffToMon = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diffToMon));
  const mondayStr = monday.toISOString().split('T')[0];

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const sundayStr = sunday.toISOString().split('T')[0];

  const totalClasses = classes.length;
  const activeClasses = classes.filter((c) => c.status === 'active').length;
  const todayClasses = schedules.filter((s) => s.date === todayStr && s.status !== 'cancelled').length;
  const thisWeekClasses = schedules.filter(
    (s) => s.date >= mondayStr && s.date <= sundayStr && s.status !== 'cancelled'
  ).length;

  return {
    totalClasses,
    activeClasses,
    todayClasses,
    thisWeekClasses,
  };
}

export interface NextClassCountdown {
  item: ScheduleItem;
  countdownText: string;
  isToday: boolean;
  isInProgress: boolean;
}

export function getNextUpcomingClass(): NextClassCountdown | null {
  const schedules = getSchedules();
  const todayStr = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Find non-cancelled schedules today
  const todayClasses = schedules
    .filter((s) => s.date === todayStr && s.status !== 'cancelled')
    .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));

  // Check if any is currently in progress
  for (const item of todayClasses) {
    const sMin = timeStringToMinutes(item.startTime);
    const eMin = timeStringToMinutes(item.endTime);
    if (currentMinutes >= sMin && currentMinutes <= eMin) {
      const remaining = eMin - currentMinutes;
      return {
        item,
        countdownText: `In progress (${remaining}m remaining)`,
        isToday: true,
        isInProgress: true,
      };
    }
  }

  // Check next upcoming today
  for (const item of todayClasses) {
    const sMin = timeStringToMinutes(item.startTime);
    if (sMin > currentMinutes) {
      const diff = sMin - currentMinutes;
      const h = Math.floor(diff / 60);
      const m = diff % 60;
      const countdown = h > 0 ? `${h}h ${m}m` : `${m}m`;
      return {
        item,
        countdownText: `Starts in ${countdown}`,
        isToday: true,
        isInProgress: false,
      };
    }
  }

  // Look for next upcoming class in future dates
  const futureClasses = schedules
    .filter((s) => s.date > todayStr && s.status !== 'cancelled')
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime);
    });

  if (futureClasses.length > 0) {
    const nextItem = futureClasses[0];
    return {
      item: nextItem,
      countdownText: `Scheduled for ${nextItem.date}`,
      isToday: false,
      isInProgress: false,
    };
  }

  return null;
}

// Automatically subscribe to student store so if a student is added/edited in Step 3, batches can sync
if (typeof window !== 'undefined') {
  subscribeToStudentStore(() => {
    batchesStore.update(batches => syncBatchStudentAssignments(batches));
  });
}

export function getBatchName(batchId: string): string | undefined {
  return batchesStore.get().find(b => b.id === batchId)?.name;
}
