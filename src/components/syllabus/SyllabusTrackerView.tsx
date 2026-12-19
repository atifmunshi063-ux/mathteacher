/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Filter, 
  CheckCircle2, 
  Circle, 
  PlayCircle,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { useSyllabus } from '../../syllabus/useSyllabus';
import { CompletionStatus } from '../../syllabus/types';
import { Button } from '../common/Button';

export const SyllabusTrackerView: React.FC = () => {
  const { 
    filteredChapters, 
    stats, 
    filters, 
    updateFilters, 
    updateTopicStatus,
    addChapter,
    addTopic,
    deleteChapter,
    deleteTopic
  } = useSyllabus();

  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [newChapterName, setNewChapterName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [activeChapterForTopic, setActiveChapterForTopic] = useState<string | null>(null);

  const toggleChapter = (id: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getStatusIcon = (status: CompletionStatus) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'in-progress': return <PlayCircle className="w-4 h-4 text-amber-500" />;
      case 'not-started': return <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600" />;
    }
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterName.trim()) return;
    addChapter({
      name: newChapterName.trim(),
      classLevel: filters.classLevel,
      order: filteredChapters.length + 1
    });
    setNewChapterName('');
  };

  const handleAddTopic = (e: React.FormEvent, chapterId: string) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    addTopic(chapterId, newTopicName.trim());
    setNewTopicName('');
    setActiveChapterForTopic(null);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Module I • Step 3
            </span>
            <span className="text-xs text-slate-400">Curriculum Tracking</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Syllabus Tracker
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track completion progress for topics across different academic classes.
          </p>
        </div>
      </div>

      {/* Class Selector & Stats */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="flex-1 w-full md:w-auto">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Select Class Level
          </label>
          <select
            value={filters.classLevel}
            onChange={(e) => updateFilters({ classLevel: e.target.value })}
            className="w-full md:w-64 px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="Class 8">Class 8</option>
            <option value="Class 9">Class 9</option>
            <option value="Class 10">Class 10</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12">Class 12</option>
          </select>
        </div>

        <div className="flex items-center gap-6 w-full md:w-auto border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 pt-4 md:pt-0 md:pl-6">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Overall Progress</span>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-black font-mono text-indigo-600">{stats.overallProgress}%</span>
              <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${stats.overallProgress}%` }}
                />
              </div>
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Topics Completed</span>
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">
              {stats.completedTopics} <span className="text-sm text-slate-400 font-medium">/ {stats.totalTopics}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Add Chapter & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleAddChapter} className="flex w-full sm:w-auto gap-2">
          <input
            type="text"
            value={newChapterName}
            onChange={(e) => setNewChapterName(e.target.value)}
            placeholder="Add new chapter..."
            className="flex-1 sm:w-64 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
          <Button type="submit" variant="primary" disabled={!newChapterName.trim()}>
            <Plus className="w-4 h-4" />
          </Button>
        </form>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search syllabus..."
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
      </div>

      {/* Chapters List */}
      <div className="space-y-4">
        {filteredChapters.length > 0 ? (
          filteredChapters.map((chapter, index) => {
            const isExpanded = expandedChapters[chapter.id] !== false; // Default true
            const chapterCompletedTopics = chapter.topics.filter(t => t.status === 'completed').length;
            const chapterProgress = chapter.topics.length > 0 
              ? Math.round((chapterCompletedTopics / chapter.topics.length) * 100) 
              : 0;

            return (
              <div key={chapter.id} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all">
                {/* Chapter Header */}
                <div 
                  className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  onClick={() => toggleChapter(chapter.id)}
                >
                  <div className="flex items-center gap-3">
                    <button className="text-slate-400">
                      {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400 font-mono">CH {index + 1}</span>
                        <h3 className="font-bold text-slate-900 dark:text-slate-100">{chapter.name}</h3>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-500">{chapter.topics.length} Topics</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-500">{chapterProgress}% Completed</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                      <div 
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${chapterProgress}%` }}
                      />
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteChapter(chapter.id); }}
                      className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Topics List */}
                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-4">
                    {chapter.topics.length > 0 ? (
                      <div className="space-y-2 mb-4">
                        {chapter.topics.map((topic) => (
                          <div key={topic.id} className="flex items-center justify-between p-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
                            <div className="flex items-center gap-3">
                              <select 
                                value={topic.status}
                                onChange={(e) => updateTopicStatus(chapter.id, topic.id, e.target.value as CompletionStatus)}
                                className={`text-xs font-medium bg-transparent border-0 focus:ring-0 cursor-pointer ${
                                  topic.status === 'completed' ? 'text-emerald-600' :
                                  topic.status === 'in-progress' ? 'text-amber-600' :
                                  'text-slate-500'
                                }`}
                              >
                                <option value="not-started">Not Started</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                              <span className={`text-sm font-medium ${topic.status === 'completed' ? 'text-slate-900 dark:text-slate-100 line-through decoration-slate-300 dark:decoration-slate-700' : 'text-slate-900 dark:text-slate-100'}`}>
                                {topic.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              {topic.completedDate && (
                                <span className="text-[10px] text-slate-400 font-mono hidden sm:block">
                                  Done: {new Date(topic.completedDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                                </span>
                              )}
                              <button 
                                onClick={() => deleteTopic(chapter.id, topic.id)}
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic mb-4">No topics added yet.</p>
                    )}
                    
                    {/* Add Topic Input */}
                    {activeChapterForTopic === chapter.id ? (
                      <form onSubmit={(e) => handleAddTopic(e, chapter.id)} className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={newTopicName}
                          onChange={(e) => setNewTopicName(e.target.value)}
                          placeholder="Topic name..."
                          className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                        <Button type="submit" variant="primary" size="sm" disabled={!newTopicName.trim()}>Save</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => setActiveChapterForTopic(null)}>Cancel</Button>
                      </form>
                    ) : (
                      <button 
                        onClick={() => setActiveChapterForTopic(chapter.id)}
                        className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Topic
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900">
            <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No chapters found</p>
            <p className="text-xs text-slate-500 mt-1">Try changing your filters or adding a new chapter.</p>
          </div>
        )}
      </div>
    </div>
  );
};
