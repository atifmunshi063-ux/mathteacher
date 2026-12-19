/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BookOpen,
  Plus,
  Zap,
  Calendar,
  Sparkles,
  Search,
  Filter,
  Grid,
  List,
  RotateCcw,
  Clock,
  AlertTriangle,
  Archive,
  Printer,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
} from 'lucide-react';
import { Assignment, AssignmentTemplate } from '../../homework/types';
import { useHomework } from '../../homework/useHomework';
import { HomeworkStatsBar } from './HomeworkStatsBar';
import { AssignmentCard } from './AssignmentCard';
import { AssignmentDetailView } from './AssignmentDetailView';
import { AssignmentEditorModal } from './AssignmentEditorModal';
import { QuickCreateModal } from './QuickCreateModal';
import { PrintableAssignmentModal } from './PrintableAssignmentModal';
import { AssignmentTemplateModal } from './AssignmentTemplateModal';
import { HomeworkCalendarView } from './HomeworkCalendarView';

interface HomeworkLandingViewProps {
  initialAssignmentId?: string | null;
}

export const HomeworkLandingView: React.FC<HomeworkLandingViewProps> = ({
  initialAssignmentId,
}) => {
  const {
    assignments,
    allAssignments,
    stats,
    filters,
    sortOption,
    setSortOption,
    updateFilter,
    resetFilters,
    createAssignment,
    updateAssignment,
    duplicateAssignment,
    archiveAssignment,
    restoreAssignment,
  } = useHomework();

  // Navigation State
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    initialAssignmentId || null
  );

  // View presentation mode
  const [activeTab, setActiveTab] = useState<'all' | 'due_soon' | 'overdue' | 'calendar' | 'archived'>('all');
  const [displayMode, setDisplayMode] = useState<'grid' | 'table'>('grid');

  // Modal States
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printingAssignment, setPrintingAssignment] = useState<Assignment | null>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  // Handle Tab Switch
  const handleTabChange = (tab: 'all' | 'due_soon' | 'overdue' | 'calendar' | 'archived') => {
    setActiveTab(tab);
    if (tab === 'all') updateFilter('status', 'all');
    else if (tab === 'due_soon') updateFilter('status', 'Due Soon');
    else if (tab === 'overdue') updateFilter('status', 'Overdue');
    else if (tab === 'archived') updateFilter('status', 'Archived');
  };

  const handleEdit = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setIsEditorOpen(true);
  };

  const handlePrint = (assignment: Assignment) => {
    setPrintingAssignment(assignment);
    setIsPrintModalOpen(true);
  };

  const handleUseTemplate = (template: AssignmentTemplate) => {
    setEditingAssignment({
      id: '',
      assignmentCode: '',
      title: `${template.name}`,
      description: '',
      type: template.type,
      classId: template.classLevel.toLowerCase().replace(/\s+/g, '_'),
      className: `${template.classLevel} Mathematics`,
      targetType: 'batch',
      studentIds: [],
      difficulty: template.difficulty || 'Medium',
      questions: [],
      attachments: [],
      instructions: template.instructions,
      assignedDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      expectedMarks: template.defaultMarks,
      estimatedTime: template.estimatedTime,
      priority: 'Normal',
      status: 'Active',
      solution: {},
      studentSubmissions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setIsEditorOpen(true);
  };

  // If a specific assignment is opened in detail view:
  if (selectedAssignmentId) {
    return (
      <div className="space-y-6">
        <AssignmentDetailView
          assignmentId={selectedAssignmentId}
          onBack={() => setSelectedAssignmentId(null)}
          onEdit={(a) => handleEdit(a)}
          onDuplicate={(id) => duplicateAssignment(id)}
          onPrint={(a) => handlePrint(a)}
          onArchive={(id) => archiveAssignment(id)}
          onRestore={(id) => restoreAssignment(id)}
        />

        {/* Re-use modals if triggered from detail view */}
        <AssignmentEditorModal
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingAssignment(null);
          }}
          onSave={(a) => {
            if (editingAssignment?.id) {
              updateAssignment(a);
            } else {
              createAssignment(a);
            }
          }}
          initialAssignment={editingAssignment}
        />

        <PrintableAssignmentModal
          isOpen={isPrintModalOpen}
          onClose={() => {
            setIsPrintModalOpen(false);
            setPrintingAssignment(null);
          }}
          assignment={printingAssignment}
        />
      </div>
    );
  }

  const isFiltersActive =
    filters.search !== '' ||
    filters.classLevel !== 'all' ||
    filters.batchId !== 'all' ||
    filters.type !== 'all' ||
    filters.priority !== 'all' ||
    filters.dateRange !== 'all';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Homework & Assignments
            </h1>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {assignments.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage classwork, homework, problem sets, and mathematical assignments for all batches.
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-2xs transition-all"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Templates</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuickCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 shadow-2xs transition-all"
          >
            <Zap className="w-4 h-4 text-amber-600" />
            <span>+ Quick Create</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingAssignment(null);
              setIsEditorOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Assignment</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Bar */}
      <HomeworkStatsBar
        stats={stats}
        currentStatusFilter={filters.status}
        onSelectStatusFilter={(st) => updateFilter('status', st)}
      />

      {/* Main View Tabs (All, Due Soon, Overdue, Calendar, Archived) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleTabChange('all')}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>All Assignments</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('due_soon')}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'due_soon'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Due Soon</span>
            {stats.dueSoon > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                {stats.dueSoon}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('overdue')}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'overdue'
                ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            <span>Overdue</span>
            {stats.overdue > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                {stats.overdue}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('calendar')}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'calendar'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Calendar View</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('archived')}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'archived'
                ? 'border-slate-600 text-slate-800 dark:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Archived</span>
          </button>
        </div>

        {/* View Switcher: Grid vs Table */}
        {activeTab !== 'calendar' && (
          <div className="flex items-center gap-1 pb-1">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`p-1.5 rounded-lg text-xs ${
                displayMode === 'grid'
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Card Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              className={`p-1.5 rounded-lg text-xs ${
                displayMode === 'table'
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Compact Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* CALENDAR VIEW */}
      {activeTab === 'calendar' ? (
        <HomeworkCalendarView
          assignments={allAssignments}
          onSelectAssignment={(id) => setSelectedAssignmentId(id)}
          onCreateForDate={(dateStr) => {
            setEditingAssignment({
              id: '',
              assignmentCode: '',
              title: '',
              description: '',
              type: 'Homework',
              classId: 'class_10',
              className: 'Class 10 Mathematics',
              targetType: 'batch',
              studentIds: [],
              difficulty: 'Medium',
              questions: [],
              attachments: [],
              instructions: '1. Complete in homework notebook.\n2. Show all algebraic steps.',
              assignedDate: new Date().toISOString().split('T')[0],
              dueDate: dateStr,
              expectedMarks: 10,
              estimatedTime: '45 minutes',
              priority: 'Normal',
              status: 'Active',
              solution: {},
              studentSubmissions: {},
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
            setIsEditorOpen(true);
          }}
        />
      ) : (
        <>
          {/* Search, Filter and Sort Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by title, HW code, topic, question text, or batch..."
                  value={filters.search}
                  onChange={(e) => updateFilter('search', e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Sort option */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Sort by:</span>
                <select
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as any)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 font-medium"
                >
                  <option value="due_soonest">Due Date: Soonest First</option>
                  <option value="due_latest">Due Date: Latest First</option>
                  <option value="newest">Created: Newest First</option>
                  <option value="oldest">Created: Oldest First</option>
                  <option value="highest_marks">Total Marks: High to Low</option>
                  <option value="lowest_marks">Total Marks: Low to High</option>
                  <option value="priority">Priority: High First</option>
                  <option value="most_questions">Questions Count</option>
                </select>
              </div>
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-1 text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Filters:</span>
              </div>

              {/* Class Filter */}
              <select
                value={filters.classLevel}
                onChange={(e) => updateFilter('classLevel', e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="all">All Classes</option>
                <option value="Class 10">Class 10</option>
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 8">Class 8</option>
              </select>

              {/* Assignment Type Filter */}
              <select
                value={filters.type}
                onChange={(e) => updateFilter('type', e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="all">All Types</option>
                <option value="Homework">Homework</option>
                <option value="Classwork">Classwork</option>
                <option value="Practice Set">Practice Set</option>
                <option value="Worksheet">Worksheet</option>
                <option value="Revision">Revision</option>
                <option value="Project">Project</option>
              </select>

              {/* Priority Filter */}
              <select
                value={filters.priority}
                onChange={(e) => updateFilter('priority', e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="all">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Normal">Normal</option>
                <option value="Low">Low</option>
              </select>

              {/* Date Range Filter */}
              <select
                value={filters.dateRange}
                onChange={(e) => updateFilter('dateRange', e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="all">All Deadlines</option>
                <option value="today">Due Today</option>
                <option value="this_week">Due This Week</option>
                <option value="this_month">Due This Month</option>
                <option value="overdue">Overdue Deadlines</option>
              </select>

              {isFiltersActive && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-auto text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Assignment Content List */}
          {assignments.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No assignments match your criteria
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {isFiltersActive
                  ? 'Try clearing active search filters to see all available homework assignments.'
                  : 'Start by creating your first homework problem set or assignment.'}
              </p>
              {isFiltersActive ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl"
                >
                  Clear All Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
                >
                  + Create First Assignment
                </button>
              )}
            </div>
          ) : displayMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assignments.map((assignment) => (
                <AssignmentCard
                  key={assignment.id}
                  assignment={assignment}
                  onView={(id) => setSelectedAssignmentId(id)}
                  onEdit={(a) => handleEdit(a)}
                  onDuplicate={(id) => duplicateAssignment(id)}
                  onArchive={(id) => archiveAssignment(id)}
                  onRestore={(id) => restoreAssignment(id)}
                  onPrint={(a) => handlePrint(a)}
                />
              ))}
            </div>
          ) : (
            /* Compact Table View */
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold">
                      <th className="py-3 px-4 w-28">Code</th>
                      <th className="py-3 px-4">Title & Type</th>
                      <th className="py-3 px-4">Class & Batch</th>
                      <th className="py-3 px-4 w-28">Due Date</th>
                      <th className="py-3 px-4 w-28">Status</th>
                      <th className="py-3 px-4 w-32">Submissions</th>
                      <th className="py-3 px-4 w-20 text-right">Marks</th>
                      <th className="py-3 px-4 w-28 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {assignments.map((a) => {
                      const totalSubs = Object.keys(a.studentSubmissions || {}).length;
                      const checkedSubs = Object.values(a.studentSubmissions || {}).filter(
                        (s) => s.status === 'Checked'
                      ).length;

                      return (
                        <tr
                          key={a.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                            {a.assignmentCode}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              onClick={() => setSelectedAssignmentId(a.id)}
                              className="font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 cursor-pointer block truncate max-w-xs"
                            >
                              {a.title}
                            </span>
                            <span className="text-[10px] text-slate-400">{a.type}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            <div>{a.className}</div>
                            {a.batchName && (
                              <div className="text-[11px] text-slate-400">{a.batchName}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono">{a.dueDate}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {a.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-mono">
                            {checkedSubs} / {totalSubs} checked
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold">
                            {a.expectedMarks} pts
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedAssignmentId(a.id)}
                              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              Review &rarr;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Editor Modal */}
      <AssignmentEditorModal
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingAssignment(null);
        }}
        onSave={(a) => {
          if (editingAssignment?.id) {
            updateAssignment(a);
          } else {
            createAssignment(a);
          }
        }}
        initialAssignment={editingAssignment}
      />

      {/* Quick Create Modal */}
      <QuickCreateModal
        isOpen={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
        onCreated={(a) => {
          // New assignment created
        }}
      />

      {/* Printable Sheet Modal */}
      <PrintableAssignmentModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintingAssignment(null);
        }}
        assignment={printingAssignment}
      />

      {/* Template Modal */}
      <AssignmentTemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onUseTemplate={handleUseTemplate}
      />
    </div>
  );
};
