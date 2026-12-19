/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Search, Filter, X, Plus, Check, FolderKanban, Sparkles } from 'lucide-react';
import { QuestionBankItem } from '../../homework/types';
import { getAllQuestions } from '../../question-bank/questionBankService';
import { MathMarkdown } from '../common/MathView';

interface QuestionBankSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectQuestion: (question: QuestionBankItem) => void;
  currentClassLevel?: string;
}

export const QuestionBankSelectorModal: React.FC<QuestionBankSelectorModalProps> = ({
  isOpen,
  onClose,
  onSelectQuestion,
  currentClassLevel,
}) => {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>(currentClassLevel || 'all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const allQuestions = useMemo(() => {
    return getAllQuestions();
  }, []);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((item) => {
      if (selectedClass !== 'all') {
        if (!item.classLevel.toLowerCase().includes(selectedClass.toLowerCase())) {
          return false;
        }
      }
      if (selectedType !== 'all') {
        if (item.type.toLowerCase() !== selectedType.toLowerCase()) {
          return false;
        }
      }
      if (selectedDifficulty !== 'all') {
        if (item.difficulty.toLowerCase() !== selectedDifficulty.toLowerCase()) {
          return false;
        }
      }
      if (search.trim() !== '') {
        const q = search.toLowerCase().trim();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.questionText.toLowerCase().includes(q) ||
          item.chapterName.toLowerCase().includes(q) ||
          item.topicName.toLowerCase().includes(q) ||
          item.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [allQuestions, search, selectedClass, selectedType, selectedDifficulty]);

  if (!isOpen) return null;

  const handleAdd = (q: QuestionBankItem) => {
    onSelectQuestion(q);
    setAddedIds((prev) => ({ ...prev, [q.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [q.id]: false }));
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <FolderKanban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Add Questions from Question Bank
              </h3>
              <p className="text-xs text-slate-500">
                Browse tested syllabus problems with verified LaTeX equations & answers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search equations, topics, chapters or tags (e.g. discriminant, limits, proof)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1 text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Filters:</span>
            </div>

            {/* Class Filter */}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Classes</option>
              <option value="Class 8">Class 8</option>
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
            </select>

            {/* Type Filter */}
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Types</option>
              <option value="Short">Short Answer</option>
              <option value="Long">Long Answer</option>
              <option value="Proof">Proof</option>
              <option value="Numerical">Numerical</option>
              <option value="MCQ">MCQ</option>
            </select>

            {/* Difficulty Filter */}
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <span className="text-slate-400 ml-auto font-mono text-[11px]">
              {filteredQuestions.length} found
            </span>
          </div>
        </div>

        {/* Questions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {filteredQuestions.length === 0 ? (
            <div className="text-center py-12">
              <FolderKanban className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No matching questions found
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search keywords or clearing filters
              </p>
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const isAdded = addedIds[q.id];
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-800 transition-colors shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50">
                          {q.classLevel}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {q.chapterName} • {q.topicName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            q.difficulty === 'Easy'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : q.difficulty === 'Medium'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          }`}
                        >
                          {q.difficulty}
                        </span>
                        <span className="text-[11px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {q.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(q)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                        isAdded
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added!</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to HW</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Rendered Math Question Text */}
                  <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50/80 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                    <MathMarkdown content={q.questionText} />
                  </div>

                  {/* Tags and formula */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
                    <div className="flex flex-wrap items-center gap-1">
                      {q.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[10px]">Used {q.usageCount || 0} times</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Clicking &quot;Add to HW&quot; links the question with assigned marks.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
