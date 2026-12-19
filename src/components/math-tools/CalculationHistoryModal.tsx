/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  History,
  Bookmark,
  Trash2,
  Copy,
  Check,
  Search,
  ArrowUpRight,
  Edit2,
  FileText,
} from 'lucide-react';
import { MathCalculation, MathSavedCalculation } from '../../services/math/types';
import { MathHistoryService } from '../../services/math/mathHistoryService';

interface CalculationHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCalculation: (calc: { toolId: string; input: string }) => void;
  initialTab?: 'history' | 'saved';
}

export const CalculationHistoryModal: React.FC<CalculationHistoryModalProps> = ({
  isOpen,
  onClose,
  onSelectCalculation,
  initialTab = 'history',
}) => {
  const [activeTab, setActiveTab] = useState<'history' | 'saved'>(initialTab);
  const [history, setHistory] = useState<MathCalculation[]>([]);
  const [saved, setSaved] = useState<MathSavedCalculation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  useEffect(() => {
    if (isOpen) {
      setHistory(MathHistoryService.getHistory());
      setSaved(MathHistoryService.getSavedCalculations());
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDeleteHistory = (id: string) => {
    MathHistoryService.deleteHistoryItem(id);
    setHistory(MathHistoryService.getHistory());
  };

  const handleClearHistory = () => {
    if (window.confirm('Clear all calculation history?')) {
      MathHistoryService.clearHistory();
      setHistory([]);
    }
  };

  const handleDeleteSaved = (id: string) => {
    MathHistoryService.deleteSavedCalculation(id);
    setSaved(MathHistoryService.getSavedCalculations());
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      MathHistoryService.renameSavedCalculation(id, editTitle.trim());
      setSaved(MathHistoryService.getSavedCalculations());
    }
    setEditingId(null);
  };

  const filteredHistory = history.filter(
    (h) =>
      h.toolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.input.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.result.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSaved = saved.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.toolName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.input.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div
      id="calculation-history-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              {activeTab === 'history' ? <History className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeTab === 'history' ? 'Calculation History' : 'Saved Calculations'}
              </h3>
              <p className="text-xs text-slate-500">
                {activeTab === 'history'
                  ? 'Recent computations from your math workbench'
                  : 'Teacher saved solutions, problems, and notes'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls & Search */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              History ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'saved'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Saved ({saved.length})
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search computations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-400"
              />
            </div>

            {activeTab === 'history' && history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg whitespace-nowrap"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {activeTab === 'history' ? (
            filteredHistory.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No calculation history found.
              </div>
            ) : (
              filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded font-mono">
                      {item.toolName}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                    <span className="font-semibold text-slate-500">In:</span> {item.input}
                  </div>

                  <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-850 p-2 rounded border border-slate-100 dark:border-slate-800">
                    {item.result}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCalculation({ toolId: item.toolId, input: item.input });
                        onClose();
                      }}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
                    >
                      <span>Re-open in Tool</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.result)}
                        title="Copy result"
                        className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(item.id)}
                        title="Delete from history"
                        className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : filteredSaved.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No saved calculations yet. Use &ldquo;Save to Calculations&rdquo; on any result card to preserve it for future class use.
            </div>
          ) : (
            filteredSaved.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/40 bg-amber-50/20 dark:bg-amber-950/10 hover:border-amber-300 transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  {editingId === item.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800 flex-1 outline-none font-semibold text-slate-800 dark:text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRename(item.id)}
                        className="px-2 py-1 text-xs font-semibold rounded bg-amber-600 text-white"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditTitle(item.title);
                        }}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <span className="text-[10px] text-slate-400 font-mono">
                    {item.toolName}
                  </span>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                  <span className="font-semibold text-slate-500">Input:</span> {item.input}
                </div>

                <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-800">
                  {item.result}
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCalculation({ toolId: item.toolId, input: item.input });
                      onClose();
                    }}
                    className="text-amber-700 dark:text-amber-400 font-semibold hover:underline flex items-center gap-1"
                  >
                    <span>Load Calculation</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.result)}
                      title="Copy result"
                      className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      title="Delete saved calculation"
                      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
