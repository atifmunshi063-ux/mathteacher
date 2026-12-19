/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Student } from '../students/types';
import { getAllStudents, subscribeToStudentStore } from '../students/service';
import { useAuth } from '../context/AuthContext';

import { UserRole } from '../types';

interface StudentContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  activeStudent: Student | null;
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  allActiveStudents: Student[];
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export const StudentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const isStudentUser = user?.role === 'STUDENT' || user?.role === 'student';
  const isTeacherUser = user?.role === 'TEACHER' || user?.role === 'teacher';
  const isParentUser = user?.role === 'PARENT' || user?.role === 'parent';

  const [role, setRoleState] = useState<UserRole>(() => {
    return isParentUser ? 'parent' : isStudentUser ? 'student' : 'teacher';
  });

  // Synchronize role whenever authenticated user changes
  useEffect(() => {
    if (user) {
      if (isTeacherUser) {
        setRoleState('teacher');
      } else if (isParentUser) {
        setRoleState('parent');
      } else if (isStudentUser) {
        setRoleState('student');
      }
    }
  }, [user, isTeacherUser, isStudentUser, isParentUser]);

  const [students, setStudents] = useState<Student[]>(() => getAllStudents());

  useEffect(() => {
    return subscribeToStudentStore(() => {
      setStudents(getAllStudents());
    });
  }, []);

  const allActiveStudents = useMemo(() => {
    return students.filter((s) => s.status === 'active');
  }, [students]);

  const [activeStudentId, setActiveStudentIdState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const savedId = localStorage.getItem('mathteacher_active_student_id');
      if (savedId) return savedId;
    }
    return allActiveStudents[0]?.id || '';
  });

  // Automatically ensure logged-in student user is provisioned in the roster
  useEffect(() => {
    if (isStudentUser && user) {
      const currentList = getAllStudents();
      const userEmail = user.email?.toLowerCase().trim();
      const userName = user.name?.toLowerCase().trim();

      const existing = currentList.find(
        (s) =>
          (user.student_id && (s.studentId === user.student_id || s.id === user.student_id)) ||
          (user.id && s.id === user.id) ||
          (userEmail && s.email && s.email.toLowerCase().trim() === userEmail) ||
          (userName && s.name && s.name.toLowerCase().trim() === userName)
      );

      if (!existing) {
        const studentIdCode = user.student_id || `MT-${new Date().getFullYear()}-${(user.name || 'STU').slice(0, 3).toUpperCase()}${String(currentList.length + 1).padStart(2, '0')}`;
        const autoStudent: Student = {
          id: user.student_id || user.id || `std_${Date.now()}`,
          studentId: studentIdCode,
          name: user.name || 'Student',
          rollNumber: String(currentList.length + 1).padStart(2, '0'),
          className: 'Class 10',
          batchId: '',
          batchName: 'Unassigned Batch',
          email: user.email || '',
          phone: '',
          gender: 'Male',
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          notesList: [],
        };
        const nextList = [...currentList, autoStudent];
        try {
          localStorage.setItem('mathteacher_students_data_v3', JSON.stringify(nextList));
        } catch (e) {
          console.error('Failed to store student record', e);
        }
        setStudents(nextList);
        setActiveStudentIdState(autoStudent.id);
      } else if (!activeStudentId || activeStudentId !== existing.id) {
        setActiveStudentIdState(existing.id);
      }
    }
  }, [user, isStudentUser]);

  // Determine effective role
  const effectiveRole: UserRole = isTeacherUser
    ? (role === 'student' ? 'student' : 'teacher')
    : isStudentUser
    ? 'student'
    : role;

  const effectiveStudentId: string =
    (isStudentUser || isParentUser) && user?.student_id
      ? user.student_id
      : activeStudentId;

  const activeStudent = useMemo(() => {
    // 1. If student or parent user is logged in, strictly prioritize their authenticated student record
    if ((isStudentUser || isParentUser) && user) {
      if (user.student_id) {
        const found = students.find((s) => s.studentId === user.student_id || s.id === user.student_id);
        if (found) return found;
      }
      if (isStudentUser && user.id) {
        const found = students.find((s) => s.id === user.id);
        if (found) return found;
      }
      if (user.email) {
        const uEmail = user.email.toLowerCase().trim();
        const found = students.find((s) => s.email && s.email.toLowerCase().trim() === uEmail);
        if (found) return found;
      }
      if (user.name) {
        const uName = user.name.toLowerCase().trim();
        const found = students.find((s) => s.name && s.name.toLowerCase().trim() === uName);
        if (found) return found;
      }

      // Fallback synthetic student record for the active session
      const fallbackId = user.student_id || user.id || `std_${Date.now()}`;
      return {
        id: fallbackId,
        studentId: user.student_id || `MT-${new Date().getFullYear()}-${(user.name || 'STU').slice(0, 3).toUpperCase()}01`,
        name: user.name || 'Student',
        rollNumber: '01',
        className: 'Class 10',
        batchId: '',
        batchName: 'Unassigned Batch',
        email: user.email || '',
        phone: '',
        gender: 'Male',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        notesList: [],
      } as Student;
    }

    // 2. If teacher is selecting or previewing a specific student
    if (effectiveStudentId) {
      const found = students.find((s) => s.id === effectiveStudentId || s.studentId === effectiveStudentId);
      if (found) return found;
    }

    // 3. Fallback preview student for teacher
    if (effectiveRole === 'student') {
      if (allActiveStudents.length > 0) {
        return allActiveStudents[0];
      }
      return {
        id: 'preview_student_demo',
        studentId: 'MT-2026-DEMO',
        name: 'Preview Student',
        rollNumber: '01',
        className: 'Class 10',
        batchId: '',
        batchName: 'General Batch',
        email: 'preview@example.com',
        phone: '9876543210',
        gender: 'Male',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        notesList: [],
      } as Student;
    }

    return allActiveStudents[0] || null;
  }, [students, effectiveStudentId, allActiveStudents, user, isStudentUser, effectiveRole]);

  const setRole = (newRole: UserRole) => {
    setRoleState(newRole);
    if (typeof window !== 'undefined') {
      localStorage.setItem('mathteacher_user_role', newRole);
    }
  };

  const setActiveStudentId = (id: string) => {
    if (isStudentUser || isParentUser) return; // Locked to user.student_id to prevent IDOR / spoofing
    setActiveStudentIdState(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('mathteacher_active_student_id', id);
    }
  };

  return (
    <StudentContext.Provider
      value={{
        role: effectiveRole,
        setRole,
        activeStudent,
        activeStudentId: effectiveStudentId,
        setActiveStudentId,
        allActiveStudents,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
};

export const useStudentContext = () => {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudentContext must be used within a StudentProvider');
  return ctx;
};
