/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { Student, Batch, StudentStats, StudentFilters } from './types';
import {
  getAllStudents,
  getAllBatches,
  getStudentStats,
  subscribeToStudentStore,
  createStudent as apiCreateStudent,
  updateStudent as apiUpdateStudent,
  archiveStudent as apiArchiveStudent,
  restoreStudent as apiRestoreStudent,
  suspendStudent as apiSuspendStudent,
  unsuspendStudent as apiUnsuspendStudent,
  deleteStudentPermanently as apiDeleteStudent,
  bulkArchiveStudents as apiBulkArchive,
  bulkUpdateClass as apiBulkUpdateClass,
  bulkUpdateBatch as apiBulkUpdateBatch,
  addStudentNote as apiAddNote,
  syncStudentsWithBackend,
} from './service';
export { getAllStudents } from './service';

const INITIAL_FILTERS: StudentFilters = {
  search: '',
  className: 'all',
  batchId: 'all',
  status: 'active', // default to active students
  gender: 'all',
  performance: 'all',
};

export function useStudents() {
  const [students, setStudents] = useState<Student[]>(() => getAllStudents());
  const [batches, setBatches] = useState<Batch[]>(() => getAllBatches());
  const [stats, setStats] = useState<StudentStats>(() => getStudentStats());
  const [filters, setFilters] = useState<StudentFilters>(INITIAL_FILTERS);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Subscribe to changes from service
  useEffect(() => {
    const handleUpdate = () => {
      setStudents(getAllStudents());
      setBatches(getAllBatches());
      setStats(getStudentStats());
    };

    syncStudentsWithBackend().then(() => {
      handleUpdate();
    });

    const unsubscribe = subscribeToStudentStore(handleUpdate);
    return () => {
      unsubscribe();
    };
  }, []);

  // Update a single filter field
  const updateFilter = useCallback(
    <K extends keyof StudentFilters>(key: K, value: StudentFilters[K]) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  // Reset all filters
  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setSelectedStudentIds([]);
  }, []);

  // Filtered and searched students
  const debouncedSearch = useDebounce(filters.search, 300);
  
  const filteredStudents = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return students.filter((student) => {
      // Status filter
      if (filters.status !== 'all' && student.status !== filters.status) {
        return false;
      }

      // Class filter
      if (filters.className !== 'all' && student.className !== filters.className) {
        return false;
      }

      // Batch filter
      if (filters.batchId !== 'all' && student.batchId !== filters.batchId) {
        return false;
      }

      // Gender filter
      if (filters.gender !== 'all' && student.gender !== filters.gender) {
        return false;
      }

      // Search across name, student ID, roll number, phone, parent name, email
      if (query) {
        const matchName = student.name.toLowerCase().includes(query);
        const matchId = student.studentId.toLowerCase().includes(query);
        const matchRoll = student.rollNumber.toLowerCase().includes(query);
        const matchPhone = student.phone.toLowerCase().includes(query);
        const matchEmail = (student.email || '').toLowerCase().includes(query);
        const matchParentName = (student.parentName || '').toLowerCase().includes(query);
        const matchParentPhone = (student.parentPhone || '').toLowerCase().includes(query);

        if (
          !matchName &&
          !matchId &&
          !matchRoll &&
          !matchPhone &&
          !matchEmail &&
          !matchParentName &&
          !matchParentPhone
        ) {
          return false;
        }
      }

      return true;
    });
  }, [students, filters.className, filters.batchId, filters.status, filters.gender, debouncedSearch]);

  // Selection helpers
  const toggleSelectStudent = useCallback((id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selectAll = useCallback(() => {
    setSelectedStudentIds(filteredStudents.map((s) => s.id));
  }, [filteredStudents]);

  const clearSelection = useCallback(() => {
    setSelectedStudentIds([]);
  }, []);

  const isAllSelected = useMemo(() => {
    return (
      filteredStudents.length > 0 &&
      filteredStudents.every((s) => selectedStudentIds.includes(s.id))
    );
  }, [filteredStudents, selectedStudentIds]);

  return {
    students,
    batches,
    stats,
    filters,
    filteredStudents,
    selectedStudentIds,
    isLoading,
    isAllSelected,
    updateFilter,
    resetFilters,
    toggleSelectStudent,
    selectAll,
    clearSelection,
    refresh: syncStudentsWithBackend,
    addStudent: apiCreateStudent,
    createStudent: apiCreateStudent,
    updateStudent: apiUpdateStudent,
    archiveStudent: apiArchiveStudent,
    restoreStudent: apiRestoreStudent,
    suspendStudent: apiSuspendStudent,
    unsuspendStudent: apiUnsuspendStudent,
    deleteStudent: apiDeleteStudent,
    bulkArchive: apiBulkArchive,
    bulkUpdateClass: apiBulkUpdateClass,
    bulkUpdateBatch: apiBulkUpdateBatch,
    addNote: apiAddNote,
  };
}
