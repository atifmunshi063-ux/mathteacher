/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CompletionStatus = 'not-started' | 'in-progress' | 'completed';

export interface TopicItem {
  id: string;
  name: string;
  status: CompletionStatus;
  weightage?: number;
  completedDate?: string;
}

export interface ChapterItem {
  id: string;
  classLevel: string;
  name: string;
  topics: TopicItem[];
  order: number;
  targetCompletionDate?: string;
}

export interface SyllabusFilters {
  classLevel: string;
  status: string;
  search: string;
}

export interface SyllabusStats {
  totalChapters: number;
  completedChapters: number;
  totalTopics: number;
  completedTopics: number;
  overallProgress: number;
}
