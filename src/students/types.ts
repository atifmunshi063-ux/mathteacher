/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type StudentStatus = 'active' | 'suspended' | 'archived';

export type GenderType = 'Male' | 'Female' | 'Other' | 'Prefer not to say';

export type PerformanceTier = 'Excellent' | 'Good' | 'Average' | 'Needs Attention';

export interface StudentNote {
  id: string;
  text: string;
  date: string;
  author: string;
}

export interface Student {
  teacherId?: string;
  id: string; // Unique internal ID
  studentId: string; // Formatted Teacher ID, e.g., "MT-2026-001"
  name: string;
  photoUrl?: string;
  email?: string;
  phone: string;
  rollNumber: string;
  className: string; // "Class 8" | "Class 9" | "Class 10" | "Class 11" | "Class 12"
  batchId: string;
  batchName: string;
  dateOfBirth?: string;
  gender?: GenderType;
  address?: string;
  parentName?: string;
  parentRelationship?: string; // "Father" | "Mother" | "Guardian"
  parentPhone?: string;
  parentEmail?: string;
  admissionDate?: string;
  status: StudentStatus;
  notes?: string;
  notesList?: StudentNote[];
  performanceTier?: PerformanceTier;
  createdAt: string;
  updatedAt: string;
}

export interface Batch {
  id: string;
  name: string;
  className: string;
  timing: string;
  studentCount?: number;
}

export interface StudentFilters {
  search: string;
  className: string;
  batchId: string;
  status: 'all' | 'active' | 'suspended' | 'archived';
  gender: 'all' | GenderType;
  performance: 'all' | PerformanceTier;
}

export interface StudentStats {
  total: number;
  active: number;
  suspended: number;
  archived: number;
  batchesCount: number;
}

export interface StudentFormData {
  name: string;
  studentId: string;
  rollNumber: string;
  className: string;
  batchId: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  gender: GenderType;
  address: string;
  parentName: string;
  parentRelationship: string;
  parentPhone: string;
  parentEmail: string;
  admissionDate: string;
  photoUrl: string;
  notes: string;
}

export interface ValidationErrorMap {
  [key: string]: string;
}
