/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  MathChapter,
  MathTopic,
  MathClassLevel,
} from '../../math-library/types';
import { Button } from '../common/Button';
import {
  X,
  Folder,
  Layers,
  Plus,
  Trash2,
  Edit2,
  ChevronRight,
  BookOpen,
  Archive,
  Check,
} from 'lucide-react';

interface ChapterManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  chapters: MathChapter[];
  topics: MathTopic[];
  onCreateChapter: (data: Omit<MathChapter, 'id' | 'createdAt' | 'updatedAt' | 'order'>) => MathChapter;
  onUpdateChapter: (id: string, updates: Partial<MathChapter>) => void;
  onArchiveChapter: (id: string) => void;
  onRestoreChapter: (id: string) => void;
  onCreateTopic: (data: Omit<MathTopic, 'id' | 'createdAt' | 'updatedAt' | 'order'>) => MathTopic;
  onUpdateTopic: (id: string, updates: Partial<MathTopic>) => void;
  onArchiveTopic: (id: string) => void;
  onRestoreTopic: (id: string) => void;
  defaultChapterId?: string;
}

export const ChapterManagerModal: React.FC<ChapterManagerModalProps> = ({
  isOpen,
  onClose,
  chapters,
  topics,
  onCreateChapter,
  onUpdateChapter,
  onArchiveChapter,
  onRestoreChapter,
  onCreateTopic,
  onUpdateTopic,
  onArchiveTopic,
  onRestoreTopic,
  defaultChapterId,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    defaultChapterId || chapters[0]?.id || ''
  );

  // New chapter state
  const [isAddingChapter, setIsAddingChapter] = useState(false);
  const [newChapName, setNewChapName] = useState('');
  const [newChapLevel, setNewChapLevel] = useState<MathClassLevel>('Class 10');
  const [newChapDesc, setNewChapDesc] = useState('');

  // Edit chapter state
  const [editingChapId, setEditingChapId] = useState<string | null>(null);
  const [editChapName, setEditChapName] = useState('');
  const [editChapLevel, setEditChapLevel] = useState<MathClassLevel>('Class 10');
  const [editChapDesc, setEditChapDesc] = useState('');

  // New topic state
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');

  // Edit topic state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicDesc, setEditTopicDesc] = useState('');

  if (!isOpen) return null;

  const activeChapter = chapters.find((ch) => ch.id === selectedChapterId) || chapters[0];
  const activeTopics = activeChapter ? topics.filter((t) => t.chapterId === activeChapter.id) : [];

  const handleSaveNewChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapName.trim()) return;
    const created = onCreateChapter({
      name: newChapName.trim(),
      classLevel: newChapLevel,
      description: newChapDesc.trim(),
      status: 'active',
    });
    setNewChapName('');
    setNewChapDesc('');
    setIsAddingChapter(false);
    if (created?.id) {
      setSelectedChapterId(created.id);
    }
  };

  const handleStartEditChapter = (ch: MathChapter) => {
    setEditingChapId(ch.id);
    setEditChapName(ch.name);
    setEditChapLevel(ch.classLevel);
    setEditChapDesc(ch.description);
  };

  const handleSaveEditChapter = () => {
    if (!editingChapId || !editChapName.trim()) return;
    onUpdateChapter(editingChapId, {
      name: editChapName.trim(),
      classLevel: editChapLevel,
      description: editChapDesc.trim(),
    });
    setEditingChapId(null);
  };

  const handleSaveNewTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim() || !activeChapter) return;
    onCreateTopic({
      chapterId: activeChapter.id,
      name: newTopicName.trim(),
      description: newTopicDesc.trim(),
      status: 'active',
    });
    setNewTopicName('');
    setNewTopicDesc('');
    setIsAddingTopic(false);
  };

  const handleStartEditTopic = (t: MathTopic) => {
    setEditingTopicId(t.id);
    setEditTopicName(t.name);
    setEditTopicDesc(t.description);
  };

  const handleSaveEditTopic = () => {
    if (!editingTopicId || !editTopicName.trim()) return;
    onUpdateTopic(editingTopicId, {
      name: editTopicName.trim(),
      description: editTopicDesc.trim(),
    });
    setEditingTopicId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/60">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Folder className="w-5 h-5 text-indigo-600" />
              Chapter & Topic Hierarchy Management
            </h3>
            <p className="text-xs text-slate-400">
              Organize syllabus structure across Class 8 to College Mathematics
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Body: Left Chapters, Right Topics */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left: Chapters List (5 cols) */}
          <div className="md:col-span-5 border-r border-slate-100 dark:border-slate-800 flex flex-col bg-slate-50/40 dark:bg-slate-900/40 overflow-hidden">
            <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
                Chapters ({chapters.length})
              </span>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsAddingChapter(!isAddingChapter)}
                className="text-xs py-1"
              >
                <Plus className="w-3 h-3 mr-1" /> Add Chapter
              </Button>
            </div>

            {/* Add Chapter Inline Form */}
            {isAddingChapter && (
              <form onSubmit={handleSaveNewChapter} className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20 border-b border-indigo-100 dark:border-indigo-900 space-y-2">
                <input
                  type="text"
                  required
                  placeholder="Chapter name (e.g. Conic Sections)"
                  value={newChapName}
                  onChange={(e) => setNewChapName(e.target.value)}
                  className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <div className="flex gap-2">
                  <select
                    value={newChapLevel}
                    onChange={(e) => setNewChapLevel(e.target.value as MathClassLevel)}
                    className="flex-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Class 8">Class 8</option>
                    <option value="Class 9">Class 9</option>
                    <option value="Class 10">Class 10</option>
                    <option value="Class 11">Class 11</option>
                    <option value="Class 12">Class 12</option>
                    <option value="College">College</option>
                    <option value="General">General</option>
                  </select>
                  <Button type="submit" size="sm" variant="primary" className="text-xs py-1">
                    Save
                  </Button>
                </div>
              </form>
            )}

            {/* Chapter Items List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {chapters.map((ch) => {
                const isSelected = selectedChapterId === ch.id;
                const isEditing = editingChapId === ch.id;
                const topicCount = topics.filter((t) => t.chapterId === ch.id).length;

                return (
                  <div
                    key={ch.id}
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`p-3 cursor-pointer transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800/90 border-l-4 border-indigo-600 shadow-2xs'
                        : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex-1 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={editChapName}
                          onChange={(e) => setEditChapName(e.target.value)}
                          className="w-full px-2 py-0.5 text-xs rounded border border-indigo-400 bg-white dark:bg-slate-900"
                        />
                        <div className="flex items-center gap-1">
                          <select
                            value={editChapLevel}
                            onChange={(e) => setEditChapLevel(e.target.value as MathClassLevel)}
                            className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="Class 8">Class 8</option>
                            <option value="Class 9">Class 9</option>
                            <option value="Class 10">Class 10</option>
                            <option value="Class 11">Class 11</option>
                            <option value="Class 12">Class 12</option>
                            <option value="College">College</option>
                            <option value="General">General</option>
                          </select>
                          <Button size="sm" variant="primary" onClick={handleSaveEditChapter} className="text-[10px] py-0.5 px-2">
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingChapId(null)} className="text-[10px] py-0.5 px-2">
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {ch.name}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            {ch.classLevel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {topicCount} topics • {ch.description || 'No description'}
                        </p>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-1 opacity-70 hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleStartEditChapter(ch)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                          title="Edit Chapter"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        {ch.status === 'archived' ? (
                          <button
                            type="button"
                            onClick={() => onRestoreChapter(ch.id)}
                            className="text-[10px] text-emerald-600 font-semibold"
                          >
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onArchiveChapter(ch.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Archive Chapter"
                          >
                            <Archive className="w-3 h-3" />
                          </button>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Topics under Selected Chapter (7 cols) */}
          <div className="md:col-span-7 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
            {activeChapter ? (
              <>
                <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/40">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-600" />
                      Topics in "{activeChapter.name}"
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Level: {activeChapter.classLevel}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsAddingTopic(!isAddingTopic)}
                    className="text-xs py-1"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add Topic
                  </Button>
                </div>

                {/* Add Topic Inline Form */}
                {isAddingTopic && (
                  <form onSubmit={handleSaveNewTopic} className="p-3 bg-slate-50 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      required
                      placeholder="Topic name (e.g. Parabola Standard Equations)"
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Brief topic summary (optional)"
                      value={newTopicDesc}
                      onChange={(e) => setNewTopicDesc(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setIsAddingTopic(false)} className="text-xs py-1">
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" variant="primary" className="text-xs py-1">
                        Save Topic
                      </Button>
                    </div>
                  </form>
                )}

                {/* Topics List */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2">
                  {activeTopics.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 italic">
                      No topics added under this chapter yet. Click "Add Topic" above to get started.
                    </div>
                  ) : (
                    activeTopics.map((top, idx) => {
                      const isEditing = editingTopicId === top.id;
                      return (
                        <div key={top.id} className="p-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors flex items-center justify-between gap-3">
                          {isEditing ? (
                            <div className="flex-1 space-y-1">
                              <input
                                type="text"
                                value={editTopicName}
                                onChange={(e) => setEditTopicName(e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-indigo-400 bg-white dark:bg-slate-900"
                              />
                              <input
                                type="text"
                                value={editTopicDesc}
                                onChange={(e) => setEditTopicDesc(e.target.value)}
                                className="w-full px-2 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                              <div className="flex gap-1 justify-end">
                                <Button size="sm" variant="outline" onClick={() => setEditingTopicId(null)} className="text-[10px] py-0.5 px-2">
                                  Cancel
                                </Button>
                                <Button size="sm" variant="primary" onClick={handleSaveEditTopic} className="text-[10px] py-0.5 px-2">
                                  Save
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-1 rounded">
                                  #{idx + 1}
                                </span>
                                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                                  {top.name}
                                </span>
                              </div>
                              {top.description && (
                                <p className="text-[11px] text-slate-400 truncate mt-0.5 pl-5">
                                  {top.description}
                                </p>
                              )}
                            </div>
                          )}

                          {!isEditing && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEditTopic(top)}
                                className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                                title="Edit Topic"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              {top.status === 'archived' ? (
                                <button
                                  type="button"
                                  onClick={() => onRestoreTopic(top.id)}
                                  className="text-[10px] text-emerald-600 font-semibold"
                                >
                                  Restore
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onArchiveTopic(top.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                  title="Archive Topic"
                                >
                                  <Archive className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-slate-400">
                Select a chapter on the left or create one.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/60">
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
