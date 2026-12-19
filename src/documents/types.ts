/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DocumentType = 'PDF' | 'Image' | 'Word' | 'Excel' | 'Link' | 'Video' | 'Other';

export type ResourceSubject =
  | 'Mathematics'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'English'
  | 'History'
  | 'Geography'
  | 'Computer Science'
  | 'General';

export interface DocumentItem {
  id: string;
  title: string;
  type: DocumentType;
  classLevel: string;
  category: string;
  subject?: ResourceSubject;
  chapter?: string;
  topic?: string;
  batchId?: string;
  url?: string;
  videoUrl?: string;
  fileSize?: string;
  uploadedAt: string;
  description?: string;
  tags?: string[];
  isPinned?: boolean;
  viewCount?: number;
  uploaderName?: string;
}

export interface DocumentFilters {
  classLevel: string;
  category: string;
  type: string;
  search: string;
  subject?: string;
  chapter?: string;
  batchId?: string;
}

export interface DocumentStats {
  total: number;
  pdf: number;
  image: number;
  link: number;
  other: number;
}
