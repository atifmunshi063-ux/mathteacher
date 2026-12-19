/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { ChapterItem, SyllabusFilters, SyllabusStats, CompletionStatus } from './types';
import {
  getAllChapters,
  getFilteredChapters,
  getSyllabusStats,
  subscribeToSyllabus,
  updateTopicStatus,
  addChapter,
  updateChapter,
  deleteChapter,
  addTopic,
  deleteTopic,
} from './syllabusService';

export function useSyllabus(initialFilters?: Partial<SyllabusFilters>) {
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [filteredChapters, setFilteredChapters] = useState<ChapterItem[]>([]);
  
  const [filters, setFilters] = useState<SyllabusFilters>({
    classLevel: 'Class 10',
    status: 'all',
    search: '',
    ...initialFilters,
  });

  const [stats, setStats] = useState<SyllabusStats>({
    totalChapters: 0,
    completedChapters: 0,
    totalTopics: 0,
    completedTopics: 0,
    overallProgress: 0,
  });

  const refreshState = () => {
    setChapters(getAllChapters());
    setFilteredChapters(getFilteredChapters(filters));
    setStats(getSyllabusStats(filters.classLevel));
  };

  useEffect(() => {
    // Initial fetch
    refreshState();

    // Subscribe to store changes
    const unsubscribe = subscribeToSyllabus(() => {
      setChapters(getAllChapters());
      setFilteredChapters(getFilteredChapters(filters));
      setStats(getSyllabusStats(filters.classLevel));
    });

    return unsubscribe;
  }, [filters]); 

  const handleUpdateFilters = (newFilters: Partial<SyllabusFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  return {
    chapters,
    filteredChapters,
    stats,
    filters,
    updateFilters: handleUpdateFilters,
    updateTopicStatus,
    addChapter,
    updateChapter,
    deleteChapter,
    addTopic,
    deleteTopic
  };
}
