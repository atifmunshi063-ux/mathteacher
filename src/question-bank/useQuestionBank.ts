/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { QuestionBankItem, QuestionBankFilters, QuestionBankStats } from './types';
import {
  getAllQuestions,
  getFilteredQuestions,
  getQuestionBankStats,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  subscribeToQuestionBank,
  incrementQuestionUsage,
} from './questionBankService';

export function useQuestionBank(initialFilters?: Partial<QuestionBankFilters>) {
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [filteredQuestions, setFilteredQuestions] = useState<QuestionBankItem[]>([]);
  const [stats, setStats] = useState<QuestionBankStats>({
    total: 0,
    mcq: 0,
    short: 0,
    long: 0,
    numerical: 0,
    proof: 0,
    easy: 0,
    medium: 0,
    hard: 0,
  });

  const [filters, setFilters] = useState<QuestionBankFilters>({
    search: '',
    classLevel: 'all',
    type: 'all',
    difficulty: 'all',
    chapter: 'all',
    ...initialFilters,
  });

  const refreshState = () => {
    setQuestions(getAllQuestions());
    setFilteredQuestions(getFilteredQuestions(filters));
    setStats(getQuestionBankStats());
  };

  useEffect(() => {
    // Initial fetch
    refreshState();

    // Subscribe to store changes
    const unsubscribe = subscribeToQuestionBank(() => {
      setQuestions(getAllQuestions());
      setFilteredQuestions(getFilteredQuestions(filters));
      setStats(getQuestionBankStats());
    });

    return unsubscribe;
  }, []); // Only run once for subscription

  // Re-apply filters when filters change
  useEffect(() => {
    setFilteredQuestions(getFilteredQuestions(filters));
  }, [filters]);

  const handleUpdateFilters = (newFilters: Partial<QuestionBankFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const handleAddQuestion = (data: Omit<QuestionBankItem, 'id' | 'usageCount'>) => {
    return addQuestion(data);
  };

  const handleUpdateQuestion = (id: string, updates: Partial<Omit<QuestionBankItem, 'id'>>) => {
    return updateQuestion(id, updates);
  };

  const handleDeleteQuestion = (id: string) => {
    return deleteQuestion(id);
  };

  return {
    questions,
    filteredQuestions,
    stats,
    filters,
    updateFilters: handleUpdateFilters,
    addQuestion: handleAddQuestion,
    updateQuestion: handleUpdateQuestion,
    deleteQuestion: handleDeleteQuestion,
    incrementUsage: incrementQuestionUsage,
  };
}
