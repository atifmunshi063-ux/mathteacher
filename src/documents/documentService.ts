import { generateSafeId } from "../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DocumentItem, DocumentFilters, DocumentStats } from './types';
import { createLocalStore } from '../lib/createStore';
import { api, hasStoredToken } from '../lib/api';

const STORAGE_KEY = 'mathteacher_documents_v2';

const SEED_DATA: DocumentItem[] = [];

const docStore = createLocalStore<DocumentItem>(STORAGE_KEY, SEED_DATA);

// ─── Backend Sync ────────────────────────────────────────────
export async function syncDocumentsWithBackend(): Promise<DocumentItem[]> {
  if (!hasStoredToken()) return docStore.get();
  try {
    const live = await api.get<any[]>('/documents');
    if (Array.isArray(live)) {
      const mapped: DocumentItem[] = live.map((b: any) => {
        let parsedTags: string[] = [];
        if (Array.isArray(b.tags)) {
          parsedTags = b.tags;
        } else if (typeof b.tags === 'string') {
          try {
            parsedTags = JSON.parse(b.tags);
          } catch {
            parsedTags = [];
          }
        }

        return {
          id: b.id,
          title: b.title || '',
          type: b.type || 'PDF',
          classLevel: b.classLevel || b.class_level || 'Class 10',
          category: b.category || 'Study Material',
          url: b.url || undefined,
          fileSize: b.fileSize || undefined,
          description: b.description || undefined,
          tags: parsedTags,
          uploadedAt: b.uploadedAt || b.created_at || new Date().toISOString(),
          isPinned: !!b.isPinned,
          viewCount: Number(b.viewCount) || 0,
        };
      });
      docStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync documents from backend API:', err);
  }
  return docStore.get();
}

if (typeof window !== 'undefined') {
  syncDocumentsWithBackend();
}

export const subscribeToDocuments = docStore.subscribe;

export function getAllDocuments(): DocumentItem[] {
  return docStore.get();
}

export function getFilteredDocuments(filters: DocumentFilters): DocumentItem[] {
  let docs = getAllDocuments();

  if (filters.classLevel && filters.classLevel !== 'all') {
    docs = docs.filter((d) => d.classLevel === filters.classLevel);
  }
  if (filters.category && filters.category !== 'all') {
    docs = docs.filter((d) => d.category === filters.category);
  }
  if (filters.type && filters.type !== 'all') {
    docs = docs.filter((d) => d.type === filters.type);
  }
  if (filters.subject && filters.subject !== 'all') {
    docs = docs.filter((d) => d.subject === filters.subject);
  }
  if (filters.chapter && filters.chapter !== 'all') {
    docs = docs.filter((d) => d.chapter === filters.chapter);
  }
  if (filters.batchId && filters.batchId !== 'all') {
    docs = docs.filter((d) => !d.batchId || d.batchId === filters.batchId);
  }
  if (filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    docs = docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q)) ||
        (d.chapter && d.chapter.toLowerCase().includes(q)) ||
        (d.topic && d.topic.toLowerCase().includes(q)) ||
        (d.tags && d.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }

  // Pinned first, then by date
  return docs.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
  });
}

export function getDocumentStats(): DocumentStats {
  const all = getAllDocuments();
  return {
    total: all.length,
    pdf: all.filter((d) => d.type === 'PDF').length,
    image: all.filter((d) => d.type === 'Image').length,
    link: all.filter((d) => d.type === 'Link').length,
    other: all.filter((d) => !['PDF', 'Image', 'Link'].includes(d.type)).length,
  };
}

export function addDocument(data: Omit<DocumentItem, 'id' | 'uploadedAt'>): DocumentItem {
  const newDoc: DocumentItem = {
    ...data,
    id: generateSafeId('doc'),
    uploadedAt: new Date().toISOString(),
    viewCount: 0,
    isPinned: false,
  };
  docStore.update((prev) => [newDoc, ...prev]);
  api.post('/documents', newDoc)
    .catch((err) => console.warn('Could not save document via backend API:', err));
  return newDoc;
}

export function updateDocument(id: string, updates: Partial<Omit<DocumentItem, 'id' | 'uploadedAt'>>): void {
  docStore.update((prev) =>
    prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
  );
  api.put(`/documents/${id}`, updates)
    .catch((err) => console.warn('Could not update document via backend API:', err));
}

export function deleteDocument(id: string): void {
  docStore.update((prev) => prev.filter((d) => d.id !== id));
  api.delete(`/documents/${id}`)
    .catch((err) => console.error('Failed to delete document via backend API:', err));
}

export function togglePinDocument(id: string): void {
  const current = docStore.get().find(d => d.id === id);
  if (!current) return;
  const isPinned = !current.isPinned;
  docStore.update((prev) => prev.map(d => d.id === id ? { ...d, isPinned } : d));
  api.put(`/documents/${id}`, { isPinned })
    .catch(() => {});
}

export function incrementViewCount(id: string): void {
  const current = docStore.get().find(d => d.id === id);
  if (!current) return;
  const viewCount = (current.viewCount ?? 0) + 1;
  docStore.update((prev) => prev.map(d => d.id === id ? { ...d, viewCount } : d));
  api.put(`/documents/${id}`, { viewCount })
    .catch(() => {});
}
