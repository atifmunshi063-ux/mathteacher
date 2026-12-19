/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  FolderOpen,
  Search,
  FileText,
  ExternalLink,
  Sigma,
  Calculator,
  Video,
  Pin,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { useDocuments } from '../documents/useDocuments';
import { useMathLibrary } from '../math-library/useMathLibrary';
import { MathContent } from '../math-library/types';
import { useStudentContext } from './StudentContext';
import { MathMarkdown } from '../components/common/MathView';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

interface StudentMaterialsViewProps {
  onOpenCalculator?: () => void;
}

export const StudentMaterialsView: React.FC<StudentMaterialsViewProps> = ({
  onOpenCalculator,
}) => {
  const { activeStudent } = useStudentContext();
  const { documents, incrementViewCount } = useDocuments();
  const { filteredContent } = useMathLibrary();

  const [activeTab, setActiveTab] = useState<'notes' | 'formulas'>('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filtered study materials
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchSearch =
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchCategory =
        selectedCategory === 'all' || doc.category === selectedCategory;

      const matchClass =
        !activeStudent?.className ||
        !doc.classLevel ||
        doc.classLevel === 'All' ||
        doc.classLevel.includes(activeStudent.className);

      const matchBatch = 
        !doc.batchId || 
        (activeStudent?.batchId && doc.batchId === activeStudent.batchId);

      return matchSearch && matchCategory && matchClass && matchBatch;
    }).sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
    });
  }, [documents, searchQuery, selectedCategory, activeStudent]);

  // Categories extracted from documents
  const categories = useMemo(() => {
    const set = new Set<string>();
    documents.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [documents]);

  // Filtered formulas
  const mathFormulas = useMemo(() => {
    return filteredContent.filter((item: MathContent) => {
      const query = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.body?.toLowerCase().includes(query) ||
        item.topicId?.toLowerCase().includes(query)
      );
    });
  }, [filteredContent, searchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
              Student Resource Hub
            </span>
            <span className="text-xs text-slate-400">Class {activeStudent?.className || '10'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Study Materials & Formula Library
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Download lecture notes, practice worksheets, and access instant LaTeX mathematical formulas.
          </p>
        </div>

        {/* Tab Switcher & Calculator trigger */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'notes'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Notes & PDFs ({filteredDocuments.length})
            </button>
            <button
              onClick={() => setActiveTab('formulas')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'formulas'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Sigma className="w-3.5 h-3.5" />
              Math Formulas ({mathFormulas.length})
            </button>
          </div>

          {onOpenCalculator && (
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenCalculator}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
            >
              <Calculator className="w-3.5 h-3.5 mr-1.5" />
              Calculator
            </Button>
          )}
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'notes'
                ? 'Search notes by chapter, topic, or title...'
                : 'Search formulas (e.g. Quadratic, Pythagorean, Limits)...'
            }
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {activeTab === 'notes' && categories.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 text-xs rounded-lg font-bold shrink-0 transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 text-xs rounded-lg font-bold shrink-0 transition-colors ${
                  selectedCategory === cat
                    ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tab Content: Study Notes & PDFs */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.length === 0 ? (
            <div className="col-span-full py-16 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <FolderOpen className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No Study Materials Found
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No materials match your search or filter. Sir will upload chapter lecture notes and assignments here soon.
              </p>
            </div>
          ) : (
            filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${doc.type === 'Video' ? 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-950/60 dark:text-purple-400 dark:border-purple-900/60' : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/60'}`}>
                      {doc.type === 'Video' ? <Video className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {doc.category && (
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {doc.category}
                        </span>
                      )}
                      <Badge variant="indigo" size="sm">
                        {doc.type}
                      </Badge>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1 flex items-center gap-1.5">
                    {doc.isPinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-500" />}
                    {doc.title}
                  </h3>

                  {doc.subject && (
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium mt-1.5 flex-wrap">
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{doc.subject}</span>
                      {doc.chapter && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{doc.chapter}</span>
                        </>
                      )}
                      {doc.topic && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded line-clamp-1 flex-1">{doc.topic}</span>
                        </>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-500 line-clamp-2 mt-2 min-h-[32px]">
                    {doc.description || 'Lecture material and practice notes provided by Faculty.'}
                  </p>

                  {/* Tags */}
                  {doc.tags && doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {doc.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono text-[11px] flex items-center gap-2">
                    {doc.fileSize || (doc.type === 'Video' ? 'Video Link' : 'Link')}
                    <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {doc.viewCount || 0}</span>
                  </span>

                  <a
                    href={doc.videoUrl || doc.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => incrementViewCount(doc.id)}
                    className="inline-flex items-center gap-1.5 font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                  >
                    <span>{doc.type === 'Video' ? 'Watch Video' : 'Download / Open'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Content: Mathematical Formulas & Theorems */}
      {activeTab === 'formulas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mathFormulas.length === 0 ? (
            <div className="col-span-full py-16 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <Sigma className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No Formulas Found
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try searching for algebra, quadratic, trigonometric identities, or calculus.
              </p>
            </div>
          ) : (
            mathFormulas.map((item: MathContent) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                      <Sigma className="w-4 h-4" />
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h3>
                  </div>
                  <Badge variant="indigo" size="sm">
                    {item.type.toUpperCase()}
                  </Badge>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-500">{item.description}</p>
                )}

                {/* KaTeX / Math Formula Container */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 overflow-x-auto text-sm text-slate-900 dark:text-slate-100">
                  <MathMarkdown content={item.formulaDetails?.formula || item.body} />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
