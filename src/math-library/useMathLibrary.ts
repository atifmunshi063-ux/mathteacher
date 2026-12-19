/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  MathContent,
  MathChapter,
  MathTopic,
  ContentFilterState,
  LibraryStats,
} from './types';
import { mathLibraryService } from './mathLibraryService';

export const DEFAULT_FILTERS: ContentFilterState = {
  search: '',
  type: 'all',
  classLevel: 'all',
  chapterId: 'all',
  topicId: 'all',
  difficulty: 'all',
  tag: 'all',
  favoritesOnly: false,
  importantOnly: false,
  showArchived: false,
  sortBy: 'recently_added',
};

export function useMathLibrary(initialFilters: Partial<ContentFilterState> = {}) {
  const [version, setVersion] = useState(0);
  const [filters, setFilters] = useState<ContentFilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });

  useEffect(() => {
    const unsubscribe = mathLibraryService.subscribe(() => {
      setVersion((v) => v + 1);
    });
    return unsubscribe;
  }, []);

  const stats: LibraryStats = useMemo(() => {
    return mathLibraryService.getStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const chapters: MathChapter[] = useMemo(() => {
    return mathLibraryService.getChapters(filters.showArchived);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, filters.showArchived]);

  const topics: MathTopic[] = useMemo(() => {
    return mathLibraryService.getTopics(filters.chapterId, filters.showArchived);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, filters.chapterId, filters.showArchived]);

  const tags: string[] = useMemo(() => {
    return mathLibraryService.getAllTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const filteredContent: MathContent[] = useMemo(() => {
    return mathLibraryService.filterAndSearch(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, filters]);

  // Mutations wrappers
  const createContent = useCallback((data: Parameters<typeof mathLibraryService.createContent>[0]) => {
    return mathLibraryService.createContent(data);
  }, []);

  const updateContent = useCallback((id: string, updates: Parameters<typeof mathLibraryService.updateContent>[1]) => {
    return mathLibraryService.updateContent(id, updates);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    return mathLibraryService.toggleFavorite(id);
  }, []);

  const toggleImportant = useCallback((id: string) => {
    return mathLibraryService.toggleImportant(id);
  }, []);

  const archiveContent = useCallback((id: string) => {
    return mathLibraryService.archiveContent(id);
  }, []);

  const restoreContent = useCallback((id: string) => {
    return mathLibraryService.restoreContent(id);
  }, []);

  const duplicateContent = useCallback((id: string) => {
    return mathLibraryService.duplicateContent(id);
  }, []);

  const recordUsage = useCallback((id: string) => {
    mathLibraryService.recordUsage(id);
  }, []);

  const bulkArchive = useCallback((ids: string[]) => {
    return mathLibraryService.bulkArchive(ids);
  }, []);

  const bulkMarkImportant = useCallback((ids: string[], important: boolean) => {
    return mathLibraryService.bulkMarkImportant(ids, important);
  }, []);

  const bulkAddTag = useCallback((ids: string[], tag: string) => {
    return mathLibraryService.bulkAddTag(ids, tag);
  }, []);

  const bulkRemoveTag = useCallback((ids: string[], tag: string) => {
    return mathLibraryService.bulkRemoveTag(ids, tag);
  }, []);

  const createChapter = useCallback((data: Parameters<typeof mathLibraryService.createChapter>[0]) => {
    return mathLibraryService.createChapter(data);
  }, []);

  const updateChapter = useCallback((id: string, updates: Parameters<typeof mathLibraryService.updateChapter>[1]) => {
    return mathLibraryService.updateChapter(id, updates);
  }, []);

  const archiveChapter = useCallback((id: string) => {
    return mathLibraryService.archiveChapter(id);
  }, []);

  const restoreChapter = useCallback((id: string) => {
    return mathLibraryService.restoreChapter(id);
  }, []);

  const createTopic = useCallback((data: Parameters<typeof mathLibraryService.createTopic>[0]) => {
    return mathLibraryService.createTopic(data);
  }, []);

  const updateTopic = useCallback((id: string, updates: Parameters<typeof mathLibraryService.updateTopic>[1]) => {
    return mathLibraryService.updateTopic(id, updates);
  }, []);

  const archiveTopic = useCallback((id: string) => {
    return mathLibraryService.archiveTopic(id);
  }, []);

  const restoreTopic = useCallback((id: string) => {
    return mathLibraryService.restoreTopic(id);
  }, []);

  const getContentById = useCallback((id: string) => {
    return mathLibraryService.getContentById(id);
  }, []);

  const getRelatedContent = useCallback((item: MathContent) => {
    return mathLibraryService.getRelatedContent(item);
  }, []);

  const exportCSV = useCallback((items: MathContent[]) => {
    return mathLibraryService.exportCSV(items);
  }, []);

  return {
    filters,
    setFilters,
    stats,
    chapters,
    topics,
    tags,
    filteredContent,
    createContent,
    updateContent,
    toggleFavorite,
    toggleImportant,
    archiveContent,
    restoreContent,
    duplicateContent,
    recordUsage,
    bulkArchive,
    bulkMarkImportant,
    bulkAddTag,
    bulkRemoveTag,
    createChapter,
    updateChapter,
    archiveChapter,
    restoreChapter,
    createTopic,
    updateTopic,
    archiveTopic,
    restoreTopic,
    getContentById,
    getRelatedContent,
    exportCSV,
  };
}
