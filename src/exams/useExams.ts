/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import {
  QuestionPaperItem,
  ExamFilters,
  ExamStats,
} from './types';
import {
  getAllQuestionPapers,
  getExamById,
  getFilteredExams,
  getExamStats,
  createExamPaper,
  updateExamPaper,
  deleteExamPaper,
  publishExam,
  completeExam,
  cancelExam,
  subscribeToExams,
  syncExamsWithBackend,
} from './examService';

export function useExams() {
  const [papers, setPapers] = useState<QuestionPaperItem[]>(() => getAllQuestionPapers());
  const [stats, setStats] = useState<ExamStats>(() => getExamStats());

  const refresh = useCallback(() => {
    setPapers(getAllQuestionPapers());
    setStats(getExamStats());
  }, []);

  useEffect(() => {
    syncExamsWithBackend().then(() => refresh());

    const unsubscribe = subscribeToExams(() => {
      refresh();
    });

    const handleStorage = () => refresh();
    window.addEventListener('storage', handleStorage);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorage);
    };
  }, [refresh]);

  const handleCreate = useCallback(
    (data: Omit<QuestionPaperItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const result = createExamPaper(data);
      refresh();
      return result;
    },
    [refresh]
  );

  const handleUpdate = useCallback(
    (id: string, updates: Partial<Omit<QuestionPaperItem, 'id' | 'createdAt'>>) => {
      const result = updateExamPaper(id, updates);
      refresh();
      return result;
    },
    [refresh]
  );

  const handleDelete = useCallback(
    (id: string) => {
      const result = deleteExamPaper(id);
      refresh();
      return result;
    },
    [refresh]
  );

  return {
    papers,
    stats,
    refresh,
    createExam: handleCreate,
    updateExam: handleUpdate,
    deleteExam: handleDelete,
    publishExam,
    completeExam,
    cancelExam,
    getExamById,
    getFilteredExams,
  };
}
