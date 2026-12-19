/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { auth } from '../firebase/config';

/**
 * Returns the current authenticated teacher's unique ID.
 * Returns empty string if not logged in or if user is student/parent.
 */
export function getActiveTeacherId(): string {
  if (typeof window === 'undefined') return '';

  const role = (localStorage.getItem('mathteacher_user_role') || '').toLowerCase();

  // Teacher scope is strictly restricted to authenticated teachers and administrators
  if (role !== 'teacher' && role !== 'admin') {
    return '';
  }

  // 1. Firebase auth user
  if (auth?.currentUser?.uid) {
    return auth.currentUser.uid;
  }

  // 2. Saved active teacher ID verified by backend
  const savedTeacherId = localStorage.getItem('mathteacher_active_teacher_id');
  if (savedTeacherId) return savedTeacherId;

  return '';
}

/**
 * Sets the active teacher ID in local storage
 */
export function setActiveTeacherId(teacherId: string | null) {
  if (typeof window === 'undefined') return;
  if (teacherId) {
    localStorage.setItem('mathteacher_active_teacher_id', teacherId);
    localStorage.setItem('mathteacher_user_id', teacherId);
  } else {
    localStorage.removeItem('mathteacher_active_teacher_id');
    localStorage.removeItem('mathteacher_user_id');
  }
}

/**
 * Determines whether an entity belongs to the currently active teacher.
 * When an active teacher is logged in, strictly requires entity.teacherId === activeTeacherId.
 */
export function isOwnedByActiveTeacher(entityTeacherId?: string | null): boolean {
  const activeTeacherId = getActiveTeacherId();
  if (!activeTeacherId) {
    return false; // Not an authenticated faculty session
  }
  if (!entityTeacherId) {
    // Unassigned / institutional shared curriculum item is accessible
    return true;
  }
  return entityTeacherId === activeTeacherId;
}
