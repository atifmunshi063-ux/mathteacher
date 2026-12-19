/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Assignment,
  AssignmentTemplate,
  HomeworkFilters,
  HomeworkSortOption,
  HomeworkStats,
  QuestionBankItem,
} from './types';
import { AssignmentService, assignmentsStore, templatesStore } from './assignmentService';

const DEFAULT_FILTERS: HomeworkFilters = {
  search: '',
  classLevel: 'all',
  batchId: 'all',
  type: 'all',
  status: 'all',
  priority: 'all',
  chapter: 'all',
  dateRange: 'all',
};

export function useHomework() {
  const [filters, setFilters] = useState<HomeworkFilters>(DEFAULT_FILTERS);
  const [sortOption, setSortOption] = useState<HomeworkSortOption>('due_soonest');
  const [assignments, setAssignments] = useState<Assignment[]>(() =>
    AssignmentService.filterAssignments(DEFAULT_FILTERS, 'due_soonest')
  );
  const [stats, setStats] = useState<HomeworkStats>(() => AssignmentService.getStats());
  const [templates, setTemplates] = useState<AssignmentTemplate[]>(() => AssignmentService.getTemplates());
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshData = useCallback(() => {
    const filtered = AssignmentService.filterAssignments(filters, sortOption);
    const currentStats = AssignmentService.getStats();
    const tmpls = AssignmentService.getTemplates();
    setAssignments(filtered);
    setStats(currentStats);
    setTemplates(tmpls);
  }, [filters, sortOption]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    AssignmentService.syncWithBackend().then(() => {
      refreshData();
    }).catch(() => {});

    const unsub1 = assignmentsStore.subscribe(() => {
      refreshData();
    });
    const unsub2 = templatesStore.subscribe(() => {
      refreshData();
    });

    return () => {
      unsub1();
      unsub2();
    };
  }, [refreshData]);

  const updateFilter = useCallback((key: keyof HomeworkFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const createAssignment = useCallback(
    (payload: any) => {
      const created = AssignmentService.createAssignment(payload);
      refreshData();
      return created;
    },
    [refreshData]
  );

  const updateAssignment = useCallback(
    (assignment: Assignment) => {
      const updated = AssignmentService.updateAssignment(assignment);
      refreshData();
      return updated;
    },
    [refreshData]
  );

  const duplicateAssignment = useCallback(
    (id: string) => {
      const copy = AssignmentService.duplicateAssignment(id);
      refreshData();
      return copy;
    },
    [refreshData]
  );

  const archiveAssignment = useCallback(
    (id: string) => {
      const ok = AssignmentService.archiveAssignment(id);
      refreshData();
      return ok;
    },
    [refreshData]
  );

  const restoreAssignment = useCallback(
    (id: string) => {
      const ok = AssignmentService.restoreAssignment(id);
      refreshData();
      return ok;
    },
    [refreshData]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      const ok = AssignmentService.deleteAssignmentPermanent(id);
      refreshData();
      return ok;
    },
    [refreshData]
  );

  const recordStudentMarks = useCallback(
    (assignmentId: string, studentId: string, marks: number, feedback?: string) => {
      const res = AssignmentService.recordAssignmentMarks(assignmentId, studentId, marks, feedback);
      refreshData();
      return res;
    },
    [refreshData]
  );

  const updateStudentStatus = useCallback(
    (assignmentId: string, studentId: string, updates: any) => {
      const res = AssignmentService.updateStudentSubmission(assignmentId, studentId, updates);
      refreshData();
      return res;
    },
    [refreshData]
  );

  return {
    assignments,
    allAssignments: AssignmentService.getAssignments(),
    stats,
    templates,
    filters,
    sortOption,
    isLoading,
    setSortOption,
    updateFilter,
    resetFilters,
    refreshData,
    createAssignment,
    updateAssignment,
    duplicateAssignment,
    archiveAssignment,
    restoreAssignment,
    deleteAssignment,
    recordStudentMarks,
    updateStudentStatus,
  };
}
