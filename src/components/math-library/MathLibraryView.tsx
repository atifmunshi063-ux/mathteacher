/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  MathContent,
  MathChapter,
  MathTopic,
  ContentFilterState,
  LibraryStats,
} from '../../math-library/types';
import { CONTENT_TYPE_CONFIG } from './mathConfig';
import { MathContentCard } from './MathContentCard';
import { ContentEditorModal } from './ContentEditorModal';
import { ChapterManagerModal } from './ChapterManagerModal';
import { ContentDetailView } from './ContentDetailView';
import { useMathLibrary } from '../../math-library/useMathLibrary';
import { Button } from '../common/Button';
import {
  Search,
  Filter,
  Plus,
  Sigma,
  Compass,
  Layers,
  Folder,
  Star,
  Flame,
  LayoutGrid,
  List,
  FolderTree,
  Download,
  Upload,
  Archive,
  RefreshCw,
  Sparkles,
  ChevronDown,
  X,
  FileText,
  Zap,
  HelpCircle,
  ArrowUpDown,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStudentContext } from '../../student-portal/StudentContext';

interface MathLibraryViewProps {
  initialContentId?: string | null;
  onOpenCalculator?: () => void;
  isFormulaDedicatedTab?: boolean;
}

export const MathLibraryView: React.FC<MathLibraryViewProps> = ({
  initialContentId,
  onOpenCalculator,
  isFormulaDedicatedTab = false,
}) => {
  const { user } = useAuth();
  const { role } = useStudentContext();
  const isStudent = role === 'student' || user?.role === 'STUDENT' || user?.role === 'student';

  const {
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
  } = useMathLibrary(
    isFormulaDedicatedTab ? { type: 'formula' } : {}
  );

  // View mode preference stored in state (grid, list, chapter)
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'chapter'>('grid');

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [isBulkTagOpen, setIsBulkTagOpen] = useState(false);

  // Active detailed content view
  const [activeContentId, setActiveContentId] = useState<string | null>(
    initialContentId || null
  );

  // Modals state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<MathContent | null>(null);
  const [editorDefaultType, setEditorDefaultType] = useState<
    'concept' | 'formula' | 'theorem' | 'trick' | 'example' | 'important-question' | 'teaching-note'
  >('concept');
  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false);
  const [chapterModalDefaultId, setChapterModalDefaultId] = useState<string | undefined>(undefined);

  // Import Modal state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Handle opening add modal with preselected type
  const handleOpenAdd = (type: typeof editorDefaultType) => {
    setEditingContent(null);
    setEditorDefaultType(type);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (content: MathContent) => {
    setEditingContent(content);
    setEditorDefaultType(content.type);
    setIsEditorOpen(true);
  };

  const handleOpenDetail = (content: MathContent) => {
    recordUsage(content.id);
    setActiveContentId(content.id);
  };

  // Bulk action handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredContent.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredContent.map((c) => c.id));
    }
  };

  const handleBulkArchive = () => {
    if (confirm(`Archive ${selectedIds.length} selected math items?`)) {
      bulkArchive(selectedIds);
      setSelectedIds([]);
    }
  };

  const handleBulkMarkImportant = (important: boolean) => {
    bulkMarkImportant(selectedIds, important);
    setSelectedIds([]);
  };

  const handleBulkAddTag = () => {
    if (!bulkTagInput.trim()) return;
    bulkAddTag(selectedIds, bulkTagInput.trim());
    setBulkTagInput('');
    setIsBulkTagOpen(false);
    setSelectedIds([]);
  };

  const handleExportCSV = () => {
    const itemsToExport =
      selectedIds.length > 0
        ? filteredContent.filter((c) => selectedIds.includes(c.id))
        : filteredContent;
    const csvContent = exportCSV(itemsToExport);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `math_library_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Simple CSV Import Parser
  const handleRunImport = () => {
    if (!importText.trim()) return;
    try {
      const lines = importText.trim().split('\n');
      if (lines.length < 2) {
        setImportStatus('Invalid CSV format: Missing rows');
        return;
      }
      let successCount = 0;
      // Skip header line
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2) {
          const [title, type, classLevel, chapterName, topicName, difficulty, body, tagStr] = parts;
          createContent({
            title: title || `Imported Item ${i}`,
            type: (type as any) || 'concept',
            classLevel: (classLevel as any) || 'Class 10',
            chapterId: chapters[0]?.id || '',
            topicId: topics[0]?.id || '',
            difficulty: (difficulty as any) || 'Medium',
            description: body || title,
            body: body || title,
            tags: tagStr ? tagStr.split(';').map((t) => t.trim()) : ['Imported'],
            attachments: [],
            isFavorite: false,
            isImportant: false,
            status: 'active',
          });
          successCount++;
        }
      }
      setImportStatus(`Successfully imported ${successCount} content items!`);
      setTimeout(() => {
        setIsImportModalOpen(false);
        setImportStatus(null);
        setImportText('');
      }, 1500);
    } catch (e) {
      setImportStatus('Failed to parse CSV. Check format.');
    }
  };

  // If viewing single content detail
  if (activeContentId) {
    const activeItem = getContentById(activeContentId);
    if (activeItem) {
      const activeChap = chapters.find((ch) => ch.id === activeItem.chapterId);
      const activeTop = topics.find((t) => t.id === activeItem.topicId);
      const related = getRelatedContent(activeItem);

      return (
        <ContentDetailView
          content={activeItem}
          chapter={activeChap}
          topic={activeTop}
          relatedContent={related}
          onBack={() => setActiveContentId(null)}
          onEdit={isStudent ? undefined : () => handleOpenEdit(activeItem)}
          onDuplicate={isStudent ? undefined : () => duplicateContent(activeItem.id)}
          onToggleFavorite={() => toggleFavorite(activeItem.id)}
          onToggleImportant={() => toggleImportant(activeItem.id)}
          onArchive={() => {
            archiveContent(activeItem.id);
            setActiveContentId(null);
          }}
          onRestore={() => restoreContent(activeItem.id)}
          onSelectRelated={(rel) => handleOpenDetail(rel)}
        />
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header & Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              ∫
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {isFormulaDedicatedTab ? 'Formulas & Identities' : 'Mathematics Library'}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isFormulaDedicatedTab
              ? 'Quick reference equation sheet and printable mathematical identities.'
              : 'Your organized mathematics knowledge workspace.'}
          </p>
        </div>

        {/* Top Actions Buttons - Hidden for students */}
        {!isStudent && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setChapterModalDefaultId(undefined);
                setIsChapterModalOpen(true);
              }}
              className="text-xs py-1.5"
            >
              <Folder className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              Chapters & Topics
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOpenAdd('formula')}
              className="text-xs py-1.5"
            >
              <Sigma className="w-3.5 h-3.5 mr-1 text-indigo-600" />
              Add Formula
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOpenAdd('theorem')}
              className="text-xs py-1.5"
            >
              <Compass className="w-3.5 h-3.5 mr-1 text-purple-600" />
              Add Theorem
            </Button>

            <Button
              size="sm"
              variant="primary"
              onClick={() => handleOpenAdd('concept')}
              className="text-xs py-1.5 font-bold shadow-xs"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Content
            </Button>
          </div>
        )}
      </div>

      {/* 2. Library Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Content */}
        <div
          onClick={() => setFilters({ ...filters, type: 'all' })}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            filters.type === 'all' && !filters.favoritesOnly && !filters.importantOnly
              ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-medium">Total Content</span>
            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
            {stats.totalContent}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">In knowledge library</span>
        </div>

        {/* Formulas */}
        <div
          onClick={() => setFilters({ ...filters, type: 'formula' })}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            filters.type === 'formula'
              ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-800'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400 mb-1">
            <span className="font-semibold">Formulas</span>
            <Sigma className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {stats.formulas}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">Identities & rules</span>
        </div>

        {/* Theorems */}
        <div
          onClick={() => setFilters({ ...filters, type: 'theorem' })}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            filters.type === 'theorem'
              ? 'bg-purple-50/70 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-purple-600 dark:text-purple-400 mb-1">
            <span className="font-semibold">Theorems</span>
            <Compass className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
            {stats.theorems}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">Statements & proofs</span>
        </div>

        {/* Examples */}
        <div
          onClick={() => setFilters({ ...filters, type: 'example' })}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            filters.type === 'example'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 mb-1">
            <span className="font-semibold">Examples</span>
            <FileText className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {stats.examples}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">Solved problem sets</span>
        </div>

        {/* Important Questions */}
        <div
          onClick={() => setFilters({ ...filters, type: 'important-question' })}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
            filters.type === 'important-question'
              ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
              : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-rose-600 dark:text-rose-400 mb-1">
            <span className="font-semibold">Important Questions</span>
            <Star className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
            {stats.importantQuestions}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">Exam preparation</span>
        </div>

        {/* Topics */}
        <div
          onClick={() => {
            setChapterModalDefaultId(undefined);
            setIsChapterModalOpen(true);
          }}
          className="p-3.5 rounded-xl border bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-teal-600 dark:text-teal-400 mb-1">
            <span className="font-semibold">Topics & Chapters</span>
            <Layers className="w-3.5 h-3.5 text-teal-500" />
          </div>
          <span className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 font-mono">
            {stats.topics}
          </span>
          <span className="block text-[10px] text-slate-400 mt-0.5">
            Across {chapters.length} chapters
          </span>
        </div>
      </div>

      {/* 3. Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setFilters({ ...filters, type: 'all', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            filters.type === 'all' && !filters.favoritesOnly && !filters.importantOnly
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-2xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          All Content ({stats.totalContent})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'concept', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'concept'
              ? 'bg-blue-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          📘 Concepts ({stats.concepts})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'formula', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'formula'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          🧮 Formulas ({stats.formulas})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'theorem', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'theorem'
              ? 'bg-purple-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          📐 Theorems ({stats.theorems})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'trick', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'trick'
              ? 'bg-amber-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          ⚡ Tricks ({stats.tricks})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'example', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'example'
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          ✍️ Examples ({stats.examples})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'important-question', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'important-question'
              ? 'bg-rose-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          ⭐ Important Questions ({stats.importantQuestions})
        </button>

        <button
          onClick={() => setFilters({ ...filters, type: 'teaching-note', favoritesOnly: false, importantOnly: false })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
            filters.type === 'teaching-note'
              ? 'bg-teal-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          📝 Teaching Notes ({stats.teachingNotes})
        </button>

        <button
          onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ml-auto ${
            filters.favoritesOnly
              ? 'bg-amber-500 text-white'
              : 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
          }`}
        >
          <Star className="w-3 h-3 fill-current" />
          Favorites ({stats.favorites})
        </button>

        <button
          onClick={() => setFilters({ ...filters, importantOnly: !filters.importantOnly })}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
            filters.importantOnly
              ? 'bg-rose-600 text-white'
              : 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
          }`}
        >
          <Flame className="w-3 h-3 fill-current" />
          Important ({stats.important})
        </button>
      </div>

      {/* 4. Global Search & Multidimensional Filters Row */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search by title, formula (quadratic, sin, matrix), theorem, question, keywords..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
            {filters.search && (
              <button
                onClick={() => setFilters({ ...filters, search: '' })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* View mode switcher */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700 self-end md:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('chapter')}
              className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                viewMode === 'chapter'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
              title="Chapter View"
            >
              <FolderTree className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          {/* Class Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Class / Level
            </label>
            <select
              value={filters.classLevel}
              onChange={(e) => setFilters({ ...filters, classLevel: e.target.value as any })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850"
            >
              <option value="all">All Classes</option>
              <option value="Class 8">Class 8</option>
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
              <option value="College">College</option>
              <option value="General">General</option>
            </select>
          </div>

          {/* Chapter Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Chapter
            </label>
            <select
              value={filters.chapterId}
              onChange={(e) => setFilters({ ...filters, chapterId: e.target.value, topicId: 'all' })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 truncate"
            >
              <option value="all">All Chapters</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          {/* Topic Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Topic
            </label>
            <select
              value={filters.topicId}
              onChange={(e) => setFilters({ ...filters, topicId: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 truncate"
            >
              <option value="all">All Topics</option>
              {topics.map((top) => (
                <option key={top.id} value={top.id}>
                  {top.name}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Difficulty
            </label>
            <select
              value={filters.difficulty}
              onChange={(e) => setFilters({ ...filters, difficulty: e.target.value as any })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850"
            >
              <option value="all">All Levels</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          {/* Tag Filter */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Tag
            </label>
            <select
              value={filters.tag}
              onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 truncate"
            >
              <option value="all">All Tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
              Sort By
            </label>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as any })}
              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850"
            >
              <option value="recently_added">Recently Added</option>
              <option value="recently_updated">Recently Updated</option>
              <option value="alphabetical">Alphabetical (A-Z)</option>
              <option value="class">Class / Level</option>
              <option value="difficulty">Difficulty</option>
              <option value="usage">Most Used</option>
            </select>
          </div>
        </div>

        {/* Search Results Count and Export/Import Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {filteredContent.length} results found
            </span>
            {filters.showArchived && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                Viewing Archived
              </span>
            )}
            <button
              onClick={() => setFilters({ ...filters, showArchived: !filters.showArchived })}
              className="text-[11px] text-slate-400 hover:text-indigo-600 transition-colors"
            >
              {filters.showArchived ? 'Hide Archived' : 'Show Archived'}
            </button>
          </div>

          {!isStudent && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="text-[11px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium transition-colors cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Import CSV
              </button>
              <button
                onClick={handleExportCSV}
                className="text-[11px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5. Bulk Action Toolbar (appears when items selected) */}
      {selectedIds.length > 0 && (
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between flex-wrap gap-2 text-xs shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="font-bold text-indigo-950 dark:text-indigo-200">
              {selectedIds.length} items selected
            </span>
            <button
              onClick={handleSelectAll}
              className="text-[11px] text-indigo-600 hover:underline font-medium"
            >
              {selectedIds.length === filteredContent.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkMarkImportant(true)}
              className="text-xs py-1"
            >
              <Flame className="w-3 h-3 mr-1 text-rose-500" /> Mark Important
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsBulkTagOpen(!isBulkTagOpen)}
              className="text-xs py-1"
            >
              Add Tag
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCSV}
              className="text-xs py-1"
            >
              Export Selected
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleBulkArchive}
              className="text-xs py-1 text-rose-600 hover:border-rose-300"
            >
              <Archive className="w-3 h-3 mr-1" /> Archive Selected
            </Button>
          </div>

          {isBulkTagOpen && (
            <div className="w-full flex items-center gap-2 pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60">
              <input
                type="text"
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
                placeholder="Enter tag to add (e.g. Revision)"
                className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <Button size="sm" variant="primary" onClick={handleBulkAddTag} className="text-xs py-1">
                Apply Tag
              </Button>
            </div>
          )}
        </div>
      )}

      {/* 6. Content Views: Grid, List, or Chapter */}
      {filteredContent.length === 0 ? (
        /* Empty State */
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-3">
          <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto text-xl font-bold font-mono">
            ∅
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
            {filters.search
              ? 'No content matches your search.'
              : filters.favoritesOnly
              ? "You haven't added any favorites yet."
              : 'Your mathematics library is empty.'}
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {filters.search
              ? 'Try adjusting your search keywords, class level or category filter to discover relevant math items.'
              : 'Add your first formula, theorem, shortcut or solved example to build your professional teaching repository.'}
          </p>
          <div className="pt-2 flex justify-center gap-2">
            {filters.search && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFilters({ ...filters, search: '', type: 'all' })}
              >
                Clear Search
              </Button>
            )}
            {!isStudent && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => handleOpenAdd('concept')}
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Content Now
              </Button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredContent.map((item) => {
            const chap = chapters.find((c) => c.id === item.chapterId);
            const top = topics.find((t) => t.id === item.topicId);
            return (
              <MathContentCard
                key={item.id}
                content={item}
                chapter={chap}
                topic={top}
                isSelected={selectedIds.includes(item.id)}
                onToggleSelect={() => handleToggleSelect(item.id)}
                onView={() => handleOpenDetail(item)}
                onEdit={isStudent ? undefined : () => handleOpenEdit(item)}
                onDuplicate={isStudent ? undefined : () => duplicateContent(item.id)}
                onToggleFavorite={() => toggleFavorite(item.id)}
                onToggleImportant={() => toggleImportant(item.id)}
                onArchive={isStudent ? undefined : () => archiveContent(item.id)}
                onRestore={isStudent ? undefined : () => restoreContent(item.id)}
              />
            );
          })}
        </div>
      ) : viewMode === 'list' ? (
        /* LIST VIEW */
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs divide-y divide-slate-100 dark:divide-slate-800">
          {filteredContent.map((item) => {
            const chap = chapters.find((c) => c.id === item.chapterId);
            const top = topics.find((t) => t.id === item.topicId);
            const tConfig = CONTENT_TYPE_CONFIG[item.type];
            const TIcon = tConfig.icon;

            return (
              <div
                key={item.id}
                className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => handleToggleSelect(item.id)}
                    className="w-3.5 h-3.5 rounded text-indigo-600 border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                  <div
                    onClick={() => handleOpenDetail(item)}
                    className="cursor-pointer min-w-0"
                  >
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold ${tConfig.badgeBg} ${tConfig.badgeText} ${tConfig.darkBadgeBg} ${tConfig.darkBadgeText}`}>
                        <TIcon className="w-2.5 h-2.5" />
                        {tConfig.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 font-semibold">
                        {item.classLevel}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        • {chap?.name} {top ? `→ ${top.name}` : ''}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-600 truncate">
                      {item.title}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleFavorite(item.id)}
                    className={`p-1 rounded ${
                      item.isFavorite ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${item.isFavorite ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    onClick={() => toggleImportant(item.id)}
                    className={`p-1 rounded ${
                      item.isImportant ? 'text-rose-500' : 'text-slate-300 hover:text-rose-400'
                    }`}
                  >
                    <Flame className={`w-3.5 h-3.5 ${item.isImportant ? 'fill-current' : ''}`} />
                  </button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenDetail(item)}
                    className="text-xs py-1"
                  >
                    View
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CHAPTER / TOPIC GROUPED VIEW */
        <div className="space-y-6">
          {chapters.map((chap) => {
            const chapContent = filteredContent.filter((c) => c.chapterId === chap.id);
            if (chapContent.length === 0 && filters.chapterId !== 'all' && filters.chapterId !== chap.id) {
              return null;
            }

            return (
              <div
                key={chap.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Folder className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {chap.name}
                      </h3>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {chap.classLevel} • {chapContent.length} items
                      </span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setChapterModalDefaultId(chap.id);
                      setIsChapterModalOpen(true);
                    }}
                    className="text-xs py-1"
                  >
                    Manage Topics
                  </Button>
                </div>

                {chapContent.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    No matching content items in this chapter for current filters.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {chapContent.map((item) => {
                      const top = topics.find((t) => t.id === item.topicId);
                      return (
                        <MathContentCard
                          key={item.id}
                          content={item}
                          chapter={chap}
                          topic={top}
                          isSelected={selectedIds.includes(item.id)}
                          onToggleSelect={() => handleToggleSelect(item.id)}
                          onView={() => handleOpenDetail(item)}
                          onEdit={isStudent ? undefined : () => handleOpenEdit(item)}
                          onDuplicate={isStudent ? undefined : () => duplicateContent(item.id)}
                          onToggleFavorite={() => toggleFavorite(item.id)}
                          onToggleImportant={() => toggleImportant(item.id)}
                          onArchive={isStudent ? undefined : () => archiveContent(item.id)}
                          onRestore={isStudent ? undefined : () => restoreContent(item.id)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      {isEditorOpen && (
        <ContentEditorModal
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          onSave={(data) => {
            if (editingContent) {
              updateContent(editingContent.id, data);
            } else {
              createContent(data);
            }
          }}
          initialData={editingContent}
          defaultType={editorDefaultType}
          chapters={chapters}
          topics={topics}
          onCreateChapter={() => {
            setIsEditorOpen(false);
            setIsChapterModalOpen(true);
          }}
          onCreateTopic={(chId) => {
            setIsEditorOpen(false);
            setChapterModalDefaultId(chId);
            setIsChapterModalOpen(true);
          }}
        />
      )}

      {/* Chapter & Topic Manager Modal */}
      {isChapterModalOpen && (
        <ChapterManagerModal
          isOpen={isChapterModalOpen}
          onClose={() => setIsChapterModalOpen(false)}
          chapters={chapters}
          topics={topics}
          onCreateChapter={createChapter}
          onUpdateChapter={updateChapter}
          onArchiveChapter={archiveChapter}
          onRestoreChapter={restoreChapter}
          onCreateTopic={createTopic}
          onUpdateTopic={updateTopic}
          onArchiveTopic={archiveTopic}
          onRestoreTopic={restoreTopic}
          defaultChapterId={chapterModalDefaultId}
        />
      )}

      {/* CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                Import Mathematics Content (CSV)
              </h3>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Paste standard CSV rows with columns:
              <br />
              <code className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 p-1 rounded block my-1">
                Title, Type, Class, Chapter, Topic, Difficulty, Content, Tags
              </code>
            </p>

            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Title,Type,Class,Chapter,Topic,Difficulty,Content,Tags&#10;Pythagorean Identity,formula,Class 10,Trigonometry,Identities,Easy,sin^2 x + cos^2 x = 1,Trig;Identity"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850"
            />

            {importStatus && (
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {importStatus}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsImportModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleRunImport}
              >
                Run Import
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
