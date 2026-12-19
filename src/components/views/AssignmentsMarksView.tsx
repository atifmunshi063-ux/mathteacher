/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, FileSpreadsheet, Award } from 'lucide-react';
import { HomeworkLandingView } from '../homework/HomeworkLandingView';
import { ExamsLandingView } from '../exams/ExamsLandingView';
import { ResultsLandingView } from '../results/ResultsLandingView';

type AssignmentsMarksTab = 'homework' | 'exams' | 'marks';

interface AssignmentsMarksViewProps {
  initialTab?: AssignmentsMarksTab;
}

export const AssignmentsMarksView: React.FC<AssignmentsMarksViewProps> = ({
  initialTab = 'homework',
}) => {
  const [activeTab, setActiveTab] = useState<AssignmentsMarksTab>(initialTab);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4">
        {initialTab === 'homework' ? (
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80">
                Practice
              </span>
              <span className="text-xs text-slate-400">Regular Assignments</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              Homework
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage student homework problem sets and worksheets.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80">
                Evaluations
              </span>
              <span className="text-xs text-slate-400">Assessments & Grading</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              Exams & Marks
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage question papers, term assessments, and marks gradebook.
            </p>
          </div>
        )}

        {/* Removed Tab Switcher entirely as they are now separate modules */}
        {initialTab === 'marks' && (
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab('exams')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'exams'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exams</span>
            </button>
  
            <button
              onClick={() => setActiveTab('marks')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'marks'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Marks & Gradebook</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Panels */}
      <div className="min-h-[500px]">
        {initialTab === 'homework' && <HomeworkLandingView />}
        {initialTab === 'marks' && activeTab === 'exams' && <ExamsLandingView />}
        {initialTab === 'marks' && activeTab === 'marks' && <ResultsLandingView />}
      </div>
    </div>
  );
};
