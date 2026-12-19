/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { DocumentItem, DocumentFilters, DocumentStats } from './types';
import {
  getAllDocuments,
  getFilteredDocuments,
  getDocumentStats,
  subscribeToDocuments,
  addDocument,
  updateDocument,
  deleteDocument,
  syncDocumentsWithBackend,
  togglePinDocument,
  incrementViewCount,
} from './documentService';

export function useDocuments(initialFilters?: Partial<DocumentFilters>) {
  const [documents, setDocuments] = useState<DocumentItem[]>(() => getAllDocuments());
  const [stats, setStats] = useState<DocumentStats>(() => getDocumentStats());
  
  const [filters, setFilters] = useState<DocumentFilters>({
    classLevel: 'all',
    category: 'all',
    type: 'all',
    search: '',
    ...initialFilters,
  });

  const filteredDocuments = useMemo(() => {
    return getFilteredDocuments(filters);
  }, [filters, documents]);

  useEffect(() => {
    syncDocumentsWithBackend().then(() => {
      setDocuments(getAllDocuments());
      setStats(getDocumentStats());
    }).catch(() => {});

    // Subscribe to store changes
    const unsubscribe = subscribeToDocuments(() => {
      setDocuments(getAllDocuments());
      setStats(getDocumentStats());
    });

    return unsubscribe;
  }, []); 

  const handleUpdateFilters = (newFilters: Partial<DocumentFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  return {
    documents,
    filteredDocuments,
    stats,
    filters,
    updateFilters: handleUpdateFilters,
    addDocument,
    updateDocument,
    deleteDocument,
    togglePinDocument,
    incrementViewCount,
  };
}
