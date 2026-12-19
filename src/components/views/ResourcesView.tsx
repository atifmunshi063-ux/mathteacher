/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  FolderOpen,
  FileText,
  Sigma,
  BookOpen,
  PenLine,
} from 'lucide-react';
import { DocumentsView } from '../documents/DocumentsView';
import { MathLibraryView } from '../math-library/MathLibraryView';
import { NotesView } from './NotesView';
import { useAuth } from '../../context/AuthContext';
import { useStudentContext } from '../../student-portal/StudentContext';

type ResourceTab = 'materials' | 'formulas' | 'notes';

interface ResourcesViewProps {
  initialTab?: ResourceTab;
  onOpenCalculator?: () => void;
}

export const ResourcesView: React.FC<ResourcesViewProps> = ({
  initialTab = 'materials',
  onOpenCalculator,
}) => {
  const { user } = useAuth();
  const { role } = useStudentContext();
  const isStudent = role === 'student' || user?.role === 'STUDENT' || user?.role === 'student';
  const [activeTab, setActiveTab] = useState<ResourceTab>(() => {
    if (isStudent && initialTab === 'notes') return 'formulas';
    return initialTab;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header with Navigation Pills */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
              {isStudent ? 'Learning Resources' : 'Teacher Resources'}
            </span>
            <span className="text-xs text-slate-400">Content Hub</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Resources & Materials
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Unified repository for study materials, PDF worksheets, formula sheets, and pedagogical notes.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            onClick={() => setActiveTab('materials')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'materials'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Study Materials & PDFs</span>
          </button>

          <button
            onClick={() => setActiveTab('formulas')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'formulas'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sigma className="w-4 h-4" />
            <span>Formula Sheets</span>
          </button>

          {!isStudent && (
            <button
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <PenLine className="w-4 h-4" />
              <span>Teacher Notes</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="min-h-[500px]">
        {activeTab === 'materials' && <DocumentsView />}
        {activeTab === 'formulas' && <MathLibraryView isFormulaDedicatedTab onOpenCalculator={onOpenCalculator} />}
        {activeTab === 'notes' && !isStudent && <NotesView />}
      </div>
    </div>
  );
};
