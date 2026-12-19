import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, Batch, StudentStats, ValidationErrorMap } from './types';
import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';
import { INITIAL_STUDENTS, INITIAL_BATCHES } from './data';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const STUDENTS_STORAGE_KEY = 'mathteacher_students_data_v3';
const BATCHES_STORAGE_KEY = 'mathteacher_batches_data_v3';

const studentsStore = createLocalStore<Student>(STUDENTS_STORAGE_KEY, INITIAL_STUDENTS);
const batchesStore = createLocalStore<Batch>(BATCHES_STORAGE_KEY, INITIAL_BATCHES);

export const subscribeToStudentStore = studentsStore.subscribe;

/**
 * Synchronize students with authenticated Backend API
 */
export async function syncStudentsWithBackend(): Promise<Student[]> {
  if (!hasStoredToken()) return studentsStore.get();
  try {
    const backendStudents = await api.get<any[]>('/students');
    if (Array.isArray(backendStudents)) {
      const existing = studentsStore.get();
      const mapped: Student[] = backendStudents.map((d: any) => {
        const prev = existing.find((e) => e.id === d.id);
        return {
          id: d.id,
          teacherId: d.teacher_id || d.teacherId || prev?.teacherId || undefined,
          studentId: d.student_id || d.studentId || (d.roll_number ? `MT-2026-${String(d.roll_number).padStart(3, '0')}` : d.id),
          name: d.name || '',
          rollNumber: d.roll_number || d.rollNumber || '',
          className: d.class_name || d.className || 'Class 10',
          batchId: d.batch_id || d.batchId || '',
          batchName: d.batch_name || d.batchName || 'General Batch',
          phone: d.phone || '',
          email: d.email || undefined,
          parentName: d.parent_name || d.parentName || undefined,
          parentPhone: d.parent_phone || d.parentPhone || undefined,
          parentEmail: d.parent_email || d.parentEmail || undefined,
          parentRelationship: d.parent_relationship || d.parentRelationship || 'Guardian',
          dateOfBirth: d.date_of_birth || d.dateOfBirth || undefined,
          gender: d.gender || 'Male',
          address: d.address || undefined,
          admissionDate: d.joined_date || d.admissionDate || new Date().toISOString().split('T')[0],
          status: d.status || 'active',
          notes: d.notes || undefined,
          notesList: prev?.notesList || [],
          performanceTier: prev?.performanceTier || undefined,
          createdAt: d.joined_date || d.created_at || prev?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as Student;
      });

      const map = new Map<string, Student>();
      existing.forEach((item) => map.set(item.id, item));
      mapped.forEach((item) => map.set(item.id, item));
      const merged = Array.from(map.values());

      studentsStore.set(merged);
      return merged;
    }
  } catch (err) {
    console.warn('Could not sync students with Backend API:', err);
  }

  return studentsStore.get();
}

/**
 * Get all students from store
 */
export function getAllStudents(): Student[] {
  const activeTeacherId = getActiveTeacherId();
  const all = studentsStore.get();
  if (!activeTeacherId) return all;
  return all.filter((s) => isOwnedByActiveTeacher(s.teacherId));
}

export function getAllStudentsRaw(): Student[] {
  return studentsStore.get();
}

/**
 * Get all batches
 */
export function getAllBatches(): Batch[] {
  return batchesStore.get();
}

/**
 * Get student by internal ID
 */
export function getStudentById(id: string): Student | undefined {
  const students = getAllStudents();
  return students.find((s) => s.id === id);
}

/**
 * Get student by Teacher Student ID (e.g. MT-2026-001)
 */
export function getStudentByStudentId(studentId: string): Student | undefined {
  const students = getAllStudents();
  const searchId = studentId.trim().toUpperCase();
  return students.find((s) => s.studentId.trim().toUpperCase() === searchId);
}

/**
 * Calculate dynamic student statistics
 */
export function getStudentStats(): StudentStats {
  const students = getAllStudents();
  const batches = getAllBatches();

  const total = students.length;
  const active = students.filter((s) => s.status === 'active').length;
  const suspended = students.filter((s) => s.status === 'suspended').length;
  const archived = students.filter((s) => s.status === 'archived').length;

  return {
    total,
    active,
    suspended,
    archived,
    batchesCount: batches.length,
  };
}

/**
 * Generate next formatted Student ID, e.g. "MT-2026-087"
 */
export function generateNextStudentId(): string {
  const students = getAllStudents();
  const currentYear = new Date().getFullYear();
  let maxSeq = 0;

  students.forEach((s) => {
    const match = s.studentId.match(/MT-\\d{4}-(\\d+)/i);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  });

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `MT-${currentYear}-${nextSeq}`;
}

/**
 * Validate student form payload
 */
export function validateStudentData(
  data: Partial<Student>,
  isEdit: boolean = false,
  currentId?: string
): ValidationErrorMap {
  const errors: ValidationErrorMap = {};
  const students = getAllStudents();

  // Name
  if (!data.name || !data.name.trim()) {
    errors.name = 'Full Name is required.';
  } else if (data.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  // Student ID
  if (!data.studentId || !data.studentId.trim()) {
    errors.studentId = 'Student ID is required.';
  } else {
    const formattedId = data.studentId.trim().toUpperCase();
    const duplicate = students.find(
      (s) => s.studentId.toUpperCase() === formattedId && (!isEdit || s.id !== currentId)
    );
    if (duplicate) {
      errors.studentId = `Student ID "${formattedId}" is already assigned to ${duplicate.name}.`;
    }
  }

  // Roll Number
  if (!data.rollNumber || !data.rollNumber.trim()) {
    errors.rollNumber = 'Roll number is required.';
  } else {
    // Check duplicate roll number within same class and batch
    const roll = data.rollNumber.trim();
    if (roll === '0' || roll === '00') {
      errors.rollNumber = 'Roll number cannot be 0 or 00.';
    }
    const className = data.className;
    const batchId = data.batchId;
    if (className && batchId) {
      const duplicateRoll = students.find(
        (s) =>
          s.rollNumber === roll &&
          s.className === className &&
          s.batchId === batchId &&
          s.status === 'active' &&
          (!isEdit || s.id !== currentId)
      );
      if (duplicateRoll) {
        errors.rollNumber = `Roll ${roll} is already in use by ${duplicateRoll.name} in this Class & Batch.`;
      }
    }
  }

  // Class
  if (!data.className || !data.className.trim()) {
    errors.className = 'Class selection is required.';
  }

  // Batch
  if (!data.batchId || !data.batchId.trim()) {
    errors.batchId = 'Batch selection is required.';
  }

  // Phone
  if (!data.phone || !data.phone.trim()) {
    errors.phone = 'Phone number is required.';
  } else {
    const cleanPhone = data.phone.replace(/[\\s\\-\\(\\)\\+]/g, '');
    if (cleanPhone.length < 7) {
      errors.phone = 'Please provide a valid phone number (at least 7 digits).';
    }
  }

  // Email (optional, but validated if present)
  if (data.email && data.email.trim()) {
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    if (!emailRegex.test(data.email.trim())) {
      errors.email = 'Please provide a valid email address.';
    }
  }

  // Parent Email (optional, validated if present)
  if (data.parentEmail && data.parentEmail.trim()) {
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    if (!emailRegex.test(data.parentEmail.trim())) {
      errors.parentEmail = 'Please provide a valid parent email address.';
    }
  }

  return errors;
}

/**
 * Create a new student record
 */
export function createStudent(
  data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>
): { success: boolean; student?: Student; error?: string } {
  const errors = validateStudentData(data, false);
  if (Object.keys(errors).length > 0) {
    const firstErr = Object.values(errors)[0];
    return { success: false, error: firstErr };
  }

  const students = getAllStudentsRaw();
  const activeTeacherId = getActiveTeacherId();
  const newId = generateSafeId("std");
  const now = new Date().toISOString();

  const newStudent: Student = {
    ...data,
    id: newId,
    teacherId: data.teacherId || activeTeacherId || undefined,
    studentId: data.studentId.trim().toUpperCase(),
    name: data.name.trim(),
    rollNumber: data.rollNumber.trim(),
    phone: data.phone.trim(),
    email: data.email ? data.email.trim() : undefined,
    status: data.status || 'active',
    notesList: data.notes
      ? [
          {
            id: `note_${Date.now()}`,
            text: data.notes,
            date: new Date().toISOString().split('T')[0],
            author: 'Mathematics Faculty',
          },
        ]
      : [],
    createdAt: now,
    updatedAt: now,
  };

  const updated = [newStudent, ...students];
  studentsStore.set(updated);

  // Persist to Backend API
  api.post('/students', {
    ...newStudent,
    roll_number: newStudent.rollNumber,
    parent_phone: newStudent.parentPhone || '',
    batch_id: newStudent.batchId || null,
  }).catch((err) => console.warn('Could not save student via Backend API:', err));

  return { success: true, student: newStudent };
}

/**
 * Update an existing student record
 */
export function updateStudent(
  id: string,
  updates: Partial<Student>
): { success: boolean; student?: Student; error?: string } {
  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found in registry.' };
  }

  const existing = students[index];
  const merged: Student = {
    ...existing,
    ...updates,
    studentId: existing.studentId, // Do not change studentId accidentally during standard edit
    updatedAt: new Date().toISOString(),
  };

  const errors = validateStudentData(merged, true, id);
  if (Object.keys(errors).length > 0) {
    const firstErr = Object.values(errors)[0];
    return { success: false, error: firstErr };
  }

  students[index] = merged;
  studentsStore.set(students);

  // Update via Backend API
  api.put(`/students/${id}`, {
    ...merged,
    roll_number: merged.rollNumber,
    parent_phone: merged.parentPhone || '',
    batch_id: merged.batchId || null,
  }).catch((err) => console.warn('Could not update student via Backend API:', err));

  return { success: true, student: merged };
}

/**
 * Archive a student (soft delete)
 */
export function archiveStudent(id: string): { success: boolean; error?: string } {
  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found.' };
  }

  students[index] = {
    ...students[index],
    status: 'archived',
    updatedAt: new Date().toISOString(),
  };

  studentsStore.set(students);
  api.put(`/students/${id}`, { status: 'archived', updatedAt: new Date().toISOString() })
    .catch((err) => console.warn('Could not archive student via Backend API:', err));
  return { success: true };
}

/**
 * Restore an archived student
 */
export function restoreStudent(id: string): { success: boolean; error?: string } {
  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found.' };
  }

  students[index] = {
    ...students[index],
    status: 'active',
    updatedAt: new Date().toISOString(),
  };

  studentsStore.set(students);
  api.put(`/students/${id}`, { status: 'active', updatedAt: new Date().toISOString() })
    .catch((err) => console.warn('Could not restore student via Backend API:', err));
  return { success: true };
}

/**
 * Suspend a student's learning portal access
 */
export function suspendStudent(
  id: string,
  reason?: string
): { success: boolean; student?: Student; error?: string } {
  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found in registry.' };
  }

  const existing = students[index];
  const now = new Date().toISOString();
  const suspensionNote = reason
    ? {
        id: `note_${Date.now()}`,
        text: `Account Suspended: ${reason}`,
        date: now.split('T')[0],
        author: 'Mathematics Faculty',
      }
    : null;

  const merged: Student = {
    ...existing,
    status: 'suspended',
    notesList: suspensionNote ? [suspensionNote, ...(existing.notesList || [])] : existing.notesList,
    updatedAt: now,
  };

  students[index] = merged;
  studentsStore.set(students);

  api.put(`/students/${id}`, {
    status: 'suspended',
    notesList: merged.notesList || [],
    updatedAt: now,
  }).catch((err) => console.warn('Could not suspend student via Backend API:', err));

  return { success: true, student: merged };
}

/**
 * Unsuspend / Reactivate a student's learning portal access
 */
export function unsuspendStudent(
  id: string
): { success: boolean; student?: Student; error?: string } {
  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found in registry.' };
  }

  const existing = students[index];
  const now = new Date().toISOString();
  const reactivateNote = {
    id: `note_${Date.now()}`,
    text: 'Account Reactivated / Unsuspended by Mathematics Faculty.',
    date: now.split('T')[0],
    author: 'Mathematics Faculty',
  };

  const merged: Student = {
    ...existing,
    status: 'active',
    notesList: [reactivateNote, ...(existing.notesList || [])],
    updatedAt: now,
  };

  students[index] = merged;
  studentsStore.set(students);

  api.put(`/students/${id}`, {
    status: 'active',
    notesList: merged.notesList || [],
    updatedAt: now,
  }).catch((err) => console.warn('Could not unsuspend student via Backend API:', err));

  return { success: true, student: merged };
}

/**
 * Delete a student permanently (Requires explicit safety confirmation in UI)
 */
export function deleteStudentPermanently(id: string): { success: boolean; error?: string } {
  const students = getAllStudents();
  const filtered = students.filter((s) => s.id !== id);

  if (filtered.length === students.length) {
    return { success: false, error: 'Student not found.' };
  }

  studentsStore.set(filtered);
  api.delete(`/students/${id}`).catch((err) => console.warn('Could not delete student via Backend API:', err));
  return { success: true };
}

/**
 * Bulk archive students
 */
export function bulkArchiveStudents(ids: string[]): { success: boolean; count: number } {
  const idSet = new Set(ids);
  const students = getAllStudents();
  let count = 0;

  const updated = students.map((s) => {
    if (idSet.has(s.id) && s.status !== 'archived') {
      count++;
      const merged = {
        ...s,
        status: 'archived' as const,
        updatedAt: new Date().toISOString(),
      };

      api.put(`/students/${s.id}`, { status: 'archived', updatedAt: merged.updatedAt })
        .catch((err) => console.warn('Could not bulk archive student via Backend API:', err));

      return merged;
    }
    return s;
  });

  studentsStore.set(updated);
  return { success: true, count };
}

/**
 * Bulk update class
 */
export function bulkUpdateClass(
  ids: string[],
  newClass: string
): { success: boolean; count: number } {
  const idSet = new Set(ids);
  const students = getAllStudents();
  let count = 0;

  const updated = students.map((s) => {
    if (idSet.has(s.id)) {
      count++;
      const merged = {
        ...s,
        className: newClass,
        updatedAt: new Date().toISOString(),
      };

      api.put(`/students/${s.id}`, { className: newClass, updatedAt: merged.updatedAt })
        .catch((err) => console.warn('Could not bulk update class via Backend API:', err));

      return merged;
    }
    return s;
  });

  studentsStore.set(updated);
  return { success: true, count };
}

/**
 * Bulk update batch
 */
export function bulkUpdateBatch(
  ids: string[],
  newBatchId: string,
  newBatchName: string
): { success: boolean; count: number } {
  const idSet = new Set(ids);
  const students = getAllStudents();
  let count = 0;

  const updated = students.map((s) => {
    if (idSet.has(s.id)) {
      count++;
      const merged = {
        ...s,
        batchId: newBatchId,
        batchName: newBatchName,
        updatedAt: new Date().toISOString(),
      };

      api.put(`/students/${s.id}`, {
        batch_id: newBatchId,
        updatedAt: merged.updatedAt,
      }).catch((err) => console.warn('Could not bulk update batch via Backend API:', err));

      return merged;
    }
    return s;
  });

  studentsStore.set(updated);
  return { success: true, count };
}

/**
 * Add a teacher note to student
 */
export function addStudentNote(
  id: string,
  noteText: string,
  author: string = 'Mathematics Faculty'
): { success: boolean; student?: Student; error?: string } {
  if (!noteText.trim()) {
    return { success: false, error: 'Note content cannot be empty.' };
  }

  const students = getAllStudents();
  const index = students.findIndex((s) => s.id === id);

  if (index === -1) {
    return { success: false, error: 'Student not found.' };
  }

  const student = students[index];
  const newNote = {
    id: `note_${Date.now()}`,
    text: noteText.trim(),
    date: new Date().toISOString().split('T')[0],
    author,
  };

  const existingNotes = student.notesList || [];
  const updatedStudent: Student = {
    ...student,
    notes: noteText.trim(),
    notesList: [newNote, ...existingNotes],
    updatedAt: new Date().toISOString(),
  };

  students[index] = updatedStudent;
  studentsStore.set(students);

  api.put(`/students/${id}`, {
    notesList: updatedStudent.notesList,
    updatedAt: updatedStudent.updatedAt,
  }).catch((err) => console.warn('Could not save note via Backend API:', err));

  return { success: true, student: updatedStudent };
}

/**
 * Generate CSV string representation
 */
export function exportStudentsToCSV(studentsToExport?: Student[]): string {
  const list = studentsToExport || getAllStudents();
  const headers = [
    'Student Name',
    'Student ID',
    'Roll Number',
    'Class',
    'Batch',
    'Phone',
    'Email',
    'Parent Name',
    'Parent Phone',
    'Parent Email',
    'Gender',
    'Date of Birth',
    'Admission Date',
    'Status',
  ];

  const escapeCSV = (val?: string | number) => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = list.map((s) => [
    escapeCSV(s.name),
    escapeCSV(s.studentId),
    escapeCSV(s.rollNumber),
    escapeCSV(s.className),
    escapeCSV(s.batchName),
    escapeCSV(s.phone),
    escapeCSV(s.email || ''),
    escapeCSV(s.parentName || ''),
    escapeCSV(s.parentPhone || ''),
    escapeCSV(s.parentEmail || ''),
    escapeCSV(s.gender || ''),
    escapeCSV(s.dateOfBirth || ''),
    escapeCSV(s.admissionDate || ''),
    escapeCSV(s.status),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\\n');
}

/**
 * Client-side browser download helper
 */
export function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Import students from CSV text
 */
export function importStudentsFromCSV(csvText: string): {
  importedCount: number;
  errors: string[];
} {
  const lines = csvText.split(/\\r?\\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { importedCount: 0, errors: ['CSV file is empty or missing headers.'] };
  }

  // Parse header
  const headerLine = lines[0];
  const headers = headerLine.split(',').map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());

  const colIdx = {
    name: headers.findIndex((h) => h.includes('name') && !h.includes('parent')),
    studentId: headers.findIndex((h) => h.includes('id')),
    roll: headers.findIndex((h) => h.includes('roll')),
    className: headers.findIndex((h) => h.includes('class')),
    batch: headers.findIndex((h) => h.includes('batch')),
    phone: headers.findIndex((h) => h.includes('phone') && !h.includes('parent')),
    email: headers.findIndex((h) => h.includes('email') && !h.includes('parent')),
    parentName: headers.findIndex((h) => h.includes('parent') && h.includes('name')),
    parentPhone: headers.findIndex((h) => h.includes('parent') && h.includes('phone')),
    parentEmail: headers.findIndex((h) => h.includes('parent') && h.includes('email')),
  };

  const batches = getAllBatches();
  const errors: string[] = [];
  const validStudents: Student[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    const tokens: string[] = [];
    let insideQuote = false;
    let current = '';

    for (let c = 0; c < rawLine.length; c++) {
      const char = rawLine[c];
      if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === ',' && !insideQuote) {
        tokens.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    tokens.push(current.trim());

    const cleanTokens = tokens.map((t) => t.replace(/^"|"$/g, '').trim());

    const name = colIdx.name !== -1 ? cleanTokens[colIdx.name] : cleanTokens[0];
    const roll = colIdx.roll !== -1 ? cleanTokens[colIdx.roll] : cleanTokens[2];
    const className = colIdx.className !== -1 ? cleanTokens[colIdx.className] : 'Class 10';
    const rawBatch = colIdx.batch !== -1 ? cleanTokens[colIdx.batch] : '';
    const phone = colIdx.phone !== -1 ? cleanTokens[colIdx.phone] : '+91 9876543210';
    const email = colIdx.email !== -1 ? cleanTokens[colIdx.email] : '';
    const parentName = colIdx.parentName !== -1 ? cleanTokens[colIdx.parentName] : '';
    const parentPhone = colIdx.parentPhone !== -1 ? cleanTokens[colIdx.parentPhone] : '';

    if (!name || !roll) {
      errors.push(`Row ${i + 1}: Missing student name or roll number.`);
      continue;
    }

    // Match batch
    const matchedBatch =
      batches.find(
        (b) =>
          b.name.toLowerCase().includes(rawBatch.toLowerCase()) ||
          b.id.toLowerCase().includes(rawBatch.toLowerCase())
      ) || batches[0];

    const studentId =
      colIdx.studentId !== -1 && cleanTokens[colIdx.studentId]
        ? cleanTokens[colIdx.studentId]
        : `MT-${new Date().getFullYear()}-${String(100 + i).padStart(3, '0')}`;

    const activeTeacherId = getActiveTeacherId();
    const student: Student = {
      id: `std_import_${Date.now()}_${i}`,
      studentId: studentId.toUpperCase(),
      teacherId: activeTeacherId || undefined,
      name,
      rollNumber: roll,
      className: className || 'Class 10',
      batchId: matchedBatch.id,
      batchName: matchedBatch.name,
      phone: phone || '+91 9876543210',
      email: email || undefined,
      parentName: parentName || undefined,
      parentPhone: parentPhone || undefined,
      parentRelationship: 'Guardian',
      status: 'active',
      admissionDate: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    validStudents.push(student);
  }

  if (validStudents.length > 0) {
    const existing = getAllStudents();
    const activeTeacherId = getActiveTeacherId();
    studentsStore.set([...validStudents, ...existing]);

    // Persist all imported students to Backend API
    validStudents.forEach((newStudent) => {
      api.post('/students', {
        ...newStudent,
        roll_number: newStudent.rollNumber,
        parent_phone: newStudent.parentPhone || '',
        batch_id: newStudent.batchId || null,
      }).catch((err) => console.warn('Could not save imported student via Backend API:', err));
    });
  }

  return {
    importedCount: validStudents.length,
    errors,
  };
}

/**
 * Reset student database to original seed
 */
export function resetStudentDatabaseToDefault() {
  studentsStore.set([...INITIAL_STUDENTS]);
}
