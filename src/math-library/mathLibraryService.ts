import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MathContent,
  MathChapter,
  MathTopic,
  ContentFilterState,
  LibraryStats,
} from './types';
import { INITIAL_CHAPTERS, INITIAL_TOPICS, INITIAL_CONTENT } from './mathData';

const STORAGE_KEY_CONTENT = 'mathteacher_library_content_v1';
const STORAGE_KEY_CHAPTERS = 'mathteacher_library_chapters_v1';
const STORAGE_KEY_TOPICS = 'mathteacher_library_topics_v1';

class MathLibraryService {
  private contentList: MathContent[] = [];
  private chaptersList: MathChapter[] = [];
  private topicsList: MathTopic[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.init();
  }

  private init() {
    // 1. Content
    try {
      const storedContent = localStorage.getItem(STORAGE_KEY_CONTENT);
      if (storedContent) {
        this.contentList = JSON.parse(storedContent);
      } else {
        this.contentList = [...INITIAL_CONTENT];
        this.saveContent();
      }
    } catch {
      this.contentList = [...INITIAL_CONTENT];
    }

    // 2. Chapters
    try {
      const storedChapters = localStorage.getItem(STORAGE_KEY_CHAPTERS);
      if (storedChapters) {
        this.chaptersList = JSON.parse(storedChapters);
      } else {
        this.chaptersList = [...INITIAL_CHAPTERS];
        this.saveChapters();
      }
    } catch {
      this.chaptersList = [...INITIAL_CHAPTERS];
    }

    // 3. Topics
    try {
      const storedTopics = localStorage.getItem(STORAGE_KEY_TOPICS);
      if (storedTopics) {
        this.topicsList = JSON.parse(storedTopics);
      } else {
        this.topicsList = [...INITIAL_TOPICS];
        this.saveTopics();
      }
    } catch {
      this.topicsList = [...INITIAL_TOPICS];
    }
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private saveContent() {
    try {
      localStorage.setItem(STORAGE_KEY_CONTENT, JSON.stringify(this.contentList));
    } catch (e) {
      console.warn('Failed to save math content to localStorage:', e);
    }
    this.notify();
  }

  private saveChapters() {
    try {
      localStorage.setItem(STORAGE_KEY_CHAPTERS, JSON.stringify(this.chaptersList));
    } catch (e) {
      console.warn('Failed to save math chapters to localStorage:', e);
    }
    this.notify();
  }

  private saveTopics() {
    try {
      localStorage.setItem(STORAGE_KEY_TOPICS, JSON.stringify(this.topicsList));
    } catch (e) {
      console.warn('Failed to save math topics to localStorage:', e);
    }
    this.notify();
  }

  // --- Content Queries ---
  public getContent(includeArchived = false): MathContent[] {
    if (includeArchived) return [...this.contentList];
    return this.contentList.filter((c) => c.status !== 'archived');
  }

  public getContentById(id: string): MathContent | undefined {
    return this.contentList.find((c) => c.id === id);
  }

  public getChapters(includeArchived = false): MathChapter[] {
    const list = includeArchived ? this.chaptersList : this.chaptersList.filter((ch) => ch.status !== 'archived');
    return [...list].sort((a, b) => a.order - b.order);
  }

  public getChapterById(id: string): MathChapter | undefined {
    return this.chaptersList.find((ch) => ch.id === id);
  }

  public getTopics(chapterId?: string, includeArchived = false): MathTopic[] {
    let list = includeArchived ? this.topicsList : this.topicsList.filter((t) => t.status !== 'archived');
    if (chapterId && chapterId !== 'all') {
      list = list.filter((t) => t.chapterId === chapterId);
    }
    return [...list].sort((a, b) => a.order - b.order);
  }

  public getTopicById(id: string): MathTopic | undefined {
    return this.topicsList.find((t) => t.id === id);
  }

  public getStats(): LibraryStats {
    const active = this.contentList.filter((c) => c.status !== 'archived');
    const topicsActive = this.topicsList.filter((t) => t.status !== 'archived');

    return {
      totalContent: active.length,
      formulas: active.filter((c) => c.type === 'formula').length,
      theorems: active.filter((c) => c.type === 'theorem').length,
      examples: active.filter((c) => c.type === 'example').length,
      importantQuestions: active.filter((c) => c.type === 'important-question').length,
      topics: topicsActive.length,
      concepts: active.filter((c) => c.type === 'concept').length,
      tricks: active.filter((c) => c.type === 'trick').length,
      teachingNotes: active.filter((c) => c.type === 'teaching-note').length,
      favorites: active.filter((c) => c.isFavorite).length,
      important: active.filter((c) => c.isImportant).length,
    };
  }

  public getAllTags(): string[] {
    const set = new Set<string>();
    this.contentList.forEach((c) => {
      if (c.status !== 'archived') {
        c.tags?.forEach((t) => set.add(t));
      }
    });
    return Array.from(set).sort();
  }

  // --- Filtering & Searching ---
  public filterAndSearch(filters: ContentFilterState): MathContent[] {
    let results = this.getContent(filters.showArchived);

    // 1. Status Filter
    if (!filters.showArchived) {
      results = results.filter((c) => c.status !== 'archived');
    }

    // 2. Type Filter
    if (filters.type !== 'all') {
      results = results.filter((c) => c.type === filters.type);
    }

    // 3. Class Level
    if (filters.classLevel !== 'all') {
      results = results.filter((c) => c.classLevel === filters.classLevel);
    }

    // 4. Chapter
    if (filters.chapterId !== 'all') {
      results = results.filter((c) => c.chapterId === filters.chapterId);
    }

    // 5. Topic
    if (filters.topicId !== 'all') {
      results = results.filter((c) => c.topicId === filters.topicId);
    }

    // 6. Difficulty
    if (filters.difficulty !== 'all') {
      results = results.filter((c) => c.difficulty === filters.difficulty);
    }

    // 7. Tag
    if (filters.tag !== 'all') {
      results = results.filter((c) => c.tags?.includes(filters.tag));
    }

    // 8. Favorites Only
    if (filters.favoritesOnly) {
      results = results.filter((c) => c.isFavorite);
    }

    // 9. Important Only
    if (filters.importantOnly) {
      results = results.filter((c) => c.isImportant);
    }

    // 10. Global text search
    if (filters.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      results = results.filter((c) => {
        const titleMatch = c.title.toLowerCase().includes(q);
        const descMatch = c.description.toLowerCase().includes(q);
        const bodyMatch = c.body.toLowerCase().includes(q);
        const tagMatch = c.tags?.some((t) => t.toLowerCase().includes(q));
        const chapter = this.getChapterById(c.chapterId);
        const topic = this.getTopicById(c.topicId);
        const chapterMatch = chapter?.name.toLowerCase().includes(q);
        const topicMatch = topic?.name.toLowerCase().includes(q);

        // Sub-details match
        const formulaMatch = c.formulaDetails?.formula.toLowerCase().includes(q);
        const theoremMatch = c.theoremDetails?.statement.toLowerCase().includes(q);
        const questionMatch = c.questionDetails?.question.toLowerCase().includes(q);
        const trickMatch = c.trickDetails?.trickRule.toLowerCase().includes(q);

        return (
          titleMatch ||
          descMatch ||
          bodyMatch ||
          tagMatch ||
          chapterMatch ||
          topicMatch ||
          formulaMatch ||
          theoremMatch ||
          questionMatch ||
          trickMatch
        );
      });
    }

    // 11. Sorting
    results.sort((a, b) => {
      switch (filters.sortBy) {
        case 'recently_added':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'recently_updated':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case 'alphabetical':
          return a.title.localeCompare(b.title);
        case 'class':
          return a.classLevel.localeCompare(b.classLevel);
        case 'difficulty': {
          const rank = { Easy: 1, Medium: 2, Hard: 3, Advanced: 4 };
          return (rank[a.difficulty] || 0) - (rank[b.difficulty] || 0);
        }
        case 'usage':
          return (b.usageCount || 0) - (a.usageCount || 0);
        default:
          return 0;
      }
    });

    return results;
  }

  public getRelatedContent(item: MathContent, limit = 4): MathContent[] {
    return this.contentList
      .filter((c) => c.id !== item.id && c.status !== 'archived')
      .map((candidate) => {
        let score = 0;
        if (candidate.topicId === item.topicId) score += 5;
        if (candidate.chapterId === item.chapterId) score += 3;
        if (candidate.classLevel === item.classLevel) score += 2;
        const sharedTags = candidate.tags?.filter((t) => item.tags?.includes(t)) || [];
        score += sharedTags.length * 2;
        return { candidate, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.candidate);
  }

  // --- Content Mutations ---
  public createContent(data: Omit<MathContent, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): MathContent {
    const newContent: MathContent = {
      ...data,
      id: generateSafeId("cnt"),
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.contentList.unshift(newContent);
    this.saveContent();
    return newContent;
  }

  public updateContent(id: string, updates: Partial<MathContent>): MathContent | null {
    const index = this.contentList.findIndex((c) => c.id === id);
    if (index === -1) return null;

    this.contentList[index] = {
      ...this.contentList[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.saveContent();
    return this.contentList[index];
  }

  public toggleFavorite(id: string): boolean {
    const item = this.getContentById(id);
    if (!item) return false;
    item.isFavorite = !item.isFavorite;
    item.updatedAt = new Date().toISOString();
    this.saveContent();
    return item.isFavorite;
  }

  public toggleImportant(id: string): boolean {
    const item = this.getContentById(id);
    if (!item) return false;
    item.isImportant = !item.isImportant;
    item.updatedAt = new Date().toISOString();
    this.saveContent();
    return item.isImportant;
  }

  public archiveContent(id: string): boolean {
    const item = this.getContentById(id);
    if (!item) return false;
    item.status = 'archived';
    item.updatedAt = new Date().toISOString();
    this.saveContent();
    return true;
  }

  public restoreContent(id: string): boolean {
    const item = this.getContentById(id);
    if (!item) return false;
    item.status = 'active';
    item.updatedAt = new Date().toISOString();
    this.saveContent();
    return true;
  }

  public duplicateContent(id: string): MathContent | null {
    const original = this.getContentById(id);
    if (!original) return null;

    const duplicated: MathContent = {
      ...original,
      id: generateSafeId("cnt"),
      title: `${original.title} (Copy)`,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.contentList.unshift(duplicated);
    this.saveContent();
    return duplicated;
  }

  public recordUsage(id: string) {
    const item = this.getContentById(id);
    if (item) {
      item.usageCount = (item.usageCount || 0) + 1;
      item.lastUsedAt = new Date().toISOString();
      this.saveContent();
    }
  }

  // --- Bulk Operations ---
  public bulkArchive(ids: string[]): number {
    let count = 0;
    this.contentList.forEach((c) => {
      if (ids.includes(c.id)) {
        c.status = 'archived';
        c.updatedAt = new Date().toISOString();
        count++;
      }
    });
    if (count > 0) this.saveContent();
    return count;
  }

  public bulkMarkImportant(ids: string[], important: boolean): number {
    let count = 0;
    this.contentList.forEach((c) => {
      if (ids.includes(c.id)) {
        c.isImportant = important;
        c.updatedAt = new Date().toISOString();
        count++;
      }
    });
    if (count > 0) this.saveContent();
    return count;
  }

  public bulkAddTag(ids: string[], tag: string): number {
    let count = 0;
    const cleanTag = tag.trim();
    if (!cleanTag) return 0;

    this.contentList.forEach((c) => {
      if (ids.includes(c.id)) {
        if (!c.tags) c.tags = [];
        if (!c.tags.includes(cleanTag)) {
          c.tags.push(cleanTag);
          c.updatedAt = new Date().toISOString();
          count++;
        }
      }
    });
    if (count > 0) this.saveContent();
    return count;
  }

  public bulkRemoveTag(ids: string[], tag: string): number {
    let count = 0;
    this.contentList.forEach((c) => {
      if (ids.includes(c.id) && c.tags?.includes(tag)) {
        c.tags = c.tags.filter((t) => t !== tag);
        c.updatedAt = new Date().toISOString();
        count++;
      }
    });
    if (count > 0) this.saveContent();
    return count;
  }

  // --- Chapter Operations ---
  public createChapter(data: Omit<MathChapter, 'id' | 'createdAt' | 'updatedAt' | 'order'>): MathChapter {
    const maxOrder = this.chaptersList.reduce((max, ch) => Math.max(max, ch.order), 0);
    const newChapter: MathChapter = {
      ...data,
      id: generateSafeId("chap"),
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.chaptersList.push(newChapter);
    this.saveChapters();
    return newChapter;
  }

  public updateChapter(id: string, updates: Partial<MathChapter>): MathChapter | null {
    const index = this.chaptersList.findIndex((ch) => ch.id === id);
    if (index === -1) return null;
    this.chaptersList[index] = {
      ...this.chaptersList[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveChapters();
    return this.chaptersList[index];
  }

  public archiveChapter(id: string): boolean {
    const chapter = this.getChapterById(id);
    if (!chapter) return false;
    chapter.status = 'archived';
    chapter.updatedAt = new Date().toISOString();
    this.saveChapters();
    return true;
  }

  public restoreChapter(id: string): boolean {
    const chapter = this.getChapterById(id);
    if (!chapter) return false;
    chapter.status = 'active';
    chapter.updatedAt = new Date().toISOString();
    this.saveChapters();
    return true;
  }

  public reorderChapters(orderedIds: string[]) {
    orderedIds.forEach((id, index) => {
      const chapter = this.getChapterById(id);
      if (chapter) {
        chapter.order = index + 1;
      }
    });
    this.saveChapters();
  }

  // --- Topic Operations ---
  public createTopic(data: Omit<MathTopic, 'id' | 'createdAt' | 'updatedAt' | 'order'>): MathTopic {
    const chapterTopics = this.topicsList.filter((t) => t.chapterId === data.chapterId);
    const maxOrder = chapterTopics.reduce((max, t) => Math.max(max, t.order), 0);
    const newTopic: MathTopic = {
      ...data,
      id: generateSafeId("top"),
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.topicsList.push(newTopic);
    this.saveTopics();
    return newTopic;
  }

  public updateTopic(id: string, updates: Partial<MathTopic>): MathTopic | null {
    const index = this.topicsList.findIndex((t) => t.id === id);
    if (index === -1) return null;
    this.topicsList[index] = {
      ...this.topicsList[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveTopics();
    return this.topicsList[index];
  }

  public archiveTopic(id: string): boolean {
    const topic = this.getTopicById(id);
    if (!topic) return false;
    topic.status = 'archived';
    topic.updatedAt = new Date().toISOString();
    this.saveTopics();
    return true;
  }

  public restoreTopic(id: string): boolean {
    const topic = this.getTopicById(id);
    if (!topic) return false;
    topic.status = 'active';
    topic.updatedAt = new Date().toISOString();
    this.saveTopics();
    return true;
  }

  // --- Export Methods ---
  public exportCSV(items: MathContent[]): string {
    const headers = ['ID', 'Title', 'Type', 'Class', 'Chapter', 'Topic', 'Difficulty', 'Formula / Statement / Question', 'Tags', 'Favorite', 'Important', 'Usage Count'];
    const rows = items.map((item) => {
      const chapter = this.getChapterById(item.chapterId)?.name || '';
      const topic = this.getTopicById(item.topicId)?.name || '';
      const keyDetail = item.formulaDetails?.formula || item.theoremDetails?.statement || item.questionDetails?.question || item.trickDetails?.trickRule || item.description || '';

      return [
        item.id,
        `"${item.title.replace(/"/g, '""')}"`,
        item.type,
        item.classLevel,
        `"${chapter.replace(/"/g, '""')}"`,
        `"${topic.replace(/"/g, '""')}"`,
        item.difficulty,
        `"${keyDetail.replace(/"/g, '""')}"`,
        `"${item.tags.join(', ')}"`,
        item.isFavorite ? 'Yes' : 'No',
        item.isImportant ? 'Yes' : 'No',
        item.usageCount,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }
}

export const mathLibraryService = new MathLibraryService();
