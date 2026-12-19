/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Users,
  GraduationCap,
  BookOpen,
  FileSpreadsheet,
  Bell,
  Calculator,
  Plus,
  CheckSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { NAVIGATION_ITEMS } from '../../data/dashboardData';
import { useStudents } from '../../students/useStudents';
import { useTeaching } from '../../teaching/useTeaching';
import { useHomework } from '../../homework/useHomework';
import { useExams } from '../../exams/useExams';
import { useNotices } from '../../notices/useNotices';
import { Badge } from './Badge';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (routeId: string) => void;
  onOpenCalculator: () => void;
}

type SearchCategory = 'all' | 'students' | 'batches' | 'homework' | 'exams' | 'notices' | 'actions';

interface UnifiedSearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: 'Student' | 'Batch' | 'Homework' | 'Exam' | 'Notice' | 'Action' | 'Module';
  categoryKey: SearchCategory;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  badge?: string;
  badgeVariant?: 'slate' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'purple' | 'blue';
  action: () => void;
}

const STATIC_QUICK_ACTIONS = [
  { id: 'act-student', label: 'Add New Student', category: 'Students', icon: Plus, route: 'students' },
  { id: 'act-attendance', label: 'Take Attendance', category: 'Attendance', icon: CheckSquare, route: 'attendance' },
  { id: 'act-exam', label: 'Create New Exam', category: 'Exams', icon: FileSpreadsheet, route: 'exams' },
  { id: 'act-homework', label: 'Assign Homework', category: 'Homework', icon: BookOpen, route: 'assignments-marks' },
  { id: 'act-calc', label: 'Open Calculator', category: 'Tools', icon: Calculator, isCalculator: true },
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenCalculator,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { students } = useStudents();
  const { batches } = useTeaching();
  const { allAssignments } = useHomework();
  const { papers: exams } = useExams();
  const { notices } = useNotices();

  // Build unified searchable index
  const allResults: UnifiedSearchResult[] = useMemo(() => {
    const list: UnifiedSearchResult[] = [];
    const q = query.trim().toLowerCase();

    // 1. Students
    students.forEach((s) => {
      const match =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.batchName && s.batchName.toLowerCase().includes(q)) ||
        (s.className && s.className.toLowerCase().includes(q));

      if (match) {
        list.push({
          id: `student_${s.id}`,
          title: s.name,
          subtitle: `Roll #${s.rollNumber || 'N/A'} • ${s.batchName || s.className || 'General'}`,
          category: 'Student',
          categoryKey: 'students',
          icon: Users,
          iconColor: 'text-indigo-600 dark:text-indigo-400',
          iconBg: 'bg-indigo-50 dark:bg-indigo-950/60',
          badge: s.status === 'active' ? 'Active' : s.status,
          badgeVariant: s.status === 'active' ? 'emerald' : 'slate',
          action: () => onNavigate('students'),
        });
      }
    });

    // 2. Batches
    batches.forEach((b) => {
      const match =
        !q ||
        b.name.toLowerCase().includes(q) ||
        (b.className && b.className.toLowerCase().includes(q)) ||
        (b.academicClass && b.academicClass.toLowerCase().includes(q)) ||
        (b.days && b.days.some((d) => d.toLowerCase().includes(q)));

      if (match) {
        const scheduleText = b.startTime ? `${b.startTime} - ${b.endTime}` : (b.days || []).join(', ');
        list.push({
          id: `batch_${b.id}`,
          title: b.name,
          subtitle: `${b.className || b.academicClass || 'Batch'} • ${scheduleText}`,
          category: 'Batch',
          categoryKey: 'batches',
          icon: GraduationCap,
          iconColor: 'text-blue-600 dark:text-blue-400',
          iconBg: 'bg-blue-50 dark:bg-blue-950/60',
          badge: b.board || 'Batch',
          badgeVariant: 'blue',
          action: () => onNavigate('classes'),
        });
      }
    });

    // 3. Homework / Problem Sets
    allAssignments.forEach((h) => {
      const match =
        !q ||
        h.title.toLowerCase().includes(q) ||
        (h.assignmentCode && h.assignmentCode.toLowerCase().includes(q)) ||
        (h.className && h.className.toLowerCase().includes(q));

      if (match) {
        list.push({
          id: `hw_${h.id}`,
          title: h.title,
          subtitle: `Due: ${h.dueDate || 'Soon'} • ${h.className || 'General'} • ${h.expectedMarks || 100} pts`,
          category: 'Homework',
          categoryKey: 'homework',
          icon: BookOpen,
          iconColor: 'text-amber-600 dark:text-amber-400',
          iconBg: 'bg-amber-50 dark:bg-amber-950/60',
          badge: h.status || 'Active',
          badgeVariant: 'amber',
          action: () => onNavigate('assignments-marks'),
        });
      }
    });

    // 4. Exams
    exams.forEach((e: any) => {
      const match =
        !q ||
        (e.title && e.title.toLowerCase().includes(q)) ||
        (e.academicClass && e.academicClass.toLowerCase().includes(q)) ||
        (e.paperCode && e.paperCode.toLowerCase().includes(q));

      if (match) {
        list.push({
          id: `exam_${e.id}`,
          title: e.title || 'Mathematics Examination',
          subtitle: `${e.scheduledDate || 'Date TBD'} • ${e.academicClass || ''} • Max: ${e.maximumMarks || 100}`,
          category: 'Exam',
          categoryKey: 'exams',
          icon: FileSpreadsheet,
          iconColor: 'text-rose-600 dark:text-rose-400',
          iconBg: 'bg-rose-50 dark:bg-rose-950/60',
          badge: e.status || 'Exam',
          badgeVariant: 'rose',
          action: () => onNavigate('exams'),
        });
      }
    });

    // 5. Notices
    notices.forEach((n) => {
      const match =
        !q ||
        n.title.toLowerCase().includes(q) ||
        (n.message && n.message.toLowerCase().includes(q)) ||
        (n.content && n.content.toLowerCase().includes(q));

      if (match) {
        const isUrgent = Boolean(n.isUrgent);
        list.push({
          id: `notice_${n.id}`,
          title: n.title,
          subtitle: `${isUrgent ? 'Urgent' : 'Notice'} • Audience: ${n.audienceType || 'All'}`,
          category: 'Notice',
          categoryKey: 'notices',
          icon: Bell,
          iconColor: 'text-purple-600 dark:text-purple-400',
          iconBg: 'bg-purple-50 dark:bg-purple-950/60',
          badge: isUrgent ? 'Urgent' : 'Notice',
          badgeVariant: isUrgent ? 'rose' : 'purple',
          action: () => onNavigate('notices'),
        });
      }
    });

    // 6. Quick Actions
    STATIC_QUICK_ACTIONS.forEach((act) => {
      const match = !q || act.label.toLowerCase().includes(q) || act.category.toLowerCase().includes(q);
      if (match) {
        list.push({
          id: act.id,
          title: act.label,
          subtitle: `Quick shortcut to ${act.category}`,
          category: 'Action',
          categoryKey: 'actions',
          icon: act.icon,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
          badge: 'Quick Action',
          badgeVariant: 'emerald',
          action: () => {
            if (act.isCalculator) onOpenCalculator();
            else onNavigate(act.route!);
          },
        });
      }
    });

    // 7. Navigation Modules
    NAVIGATION_ITEMS.forEach((nav) => {
      const match =
        !q ||
        nav.label.toLowerCase().includes(q) ||
        nav.category.toLowerCase().includes(q) ||
        (nav.description && nav.description.toLowerCase().includes(q));

      if (match) {
        list.push({
          id: `nav_${nav.id}`,
          title: nav.label,
          subtitle: nav.description || `Module: ${nav.category}`,
          category: 'Module',
          categoryKey: 'actions',
          icon: Sparkles,
          iconColor: 'text-slate-600 dark:text-slate-400',
          iconBg: 'bg-slate-100 dark:bg-slate-800',
          badge: nav.category,
          badgeVariant: 'slate',
          action: () => onNavigate(nav.id),
        });
      }
    });

    return list;
  }, [query, students, batches, allAssignments, exams, notices, onNavigate, onOpenCalculator]);

  // Filter by active category
  const filteredResults = useMemo(() => {
    if (activeCategory === 'all') return allResults;
    return allResults.filter((item) => item.categoryKey === activeCategory);
  }, [allResults, activeCategory]);

  const totalItems = filteredResults.length;

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeCategory]);

  // Keyboard navigation & Shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, totalItems));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + totalItems) % Math.max(1, totalItems));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (totalItems > 0 && filteredResults[selectedIndex]) {
          const selected = filteredResults[selectedIndex];
          onClose();
          selected.action();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, totalItems, selectedIndex, filteredResults]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    } else {
      setQuery('');
      setActiveCategory('all');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedEl = listRef.current.children[selectedIndex] as HTMLElement;
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const CATEGORIES: { key: SearchCategory; label: string }[] = [
    { key: 'all', label: `All (${allResults.length})` },
    { key: 'students', label: 'Students' },
    { key: 'batches', label: 'Batches' },
    { key: 'homework', label: 'Homework' },
    { key: 'exams', label: 'Exams' },
    { key: 'notices', label: 'Notices' },
    { key: 'actions', label: 'Actions' },
  ];

  return (
    <div
      id="search-modal-backdrop"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-indigo-500 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search students, batches, homework, exams, notices..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 mr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Close search"
          >
            <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
              ESC
            </span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 overflow-x-auto scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeCategory === cat.key
                  ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="max-h-[55vh] overflow-y-auto p-2 divide-y divide-slate-100/60 dark:divide-slate-800/60" ref={listRef}>
          {totalItems === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                No results found {query ? `for "${query}"` : ''}
              </p>
              <p className="text-[11px] text-slate-400">
                Try searching by student name, roll number, batch title, or examination code.
              </p>
            </div>
          ) : (
            filteredResults.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              const Icon = item.icon;

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onClose();
                    item.action();
                  }}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-850 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg} ${item.iconColor} shadow-2xs`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs sm:text-sm font-semibold truncate ${
                            isSelected
                              ? 'text-indigo-950 dark:text-indigo-100'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.title}
                        </span>
                        {item.badge && (
                          <Badge size="xs" variant={item.badgeVariant || 'indigo'}>
                            {item.badge}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-400 truncate mt-0.5 font-mono">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 hidden sm:inline-block">
                      {item.category}
                    </span>
                    {isSelected ? (
                      <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-2 py-1 rounded border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 shadow-2xs">
                        <span>Select</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    ) : (
                      <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with Keyboard Hints */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 select-none">
          <div className="flex items-center gap-2">
            <span>Use</span>
            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs font-mono">
              ↑
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs font-mono">
              ↓
            </span>
            <span>to navigate</span>
            <span>•</span>
            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs font-mono">
              ↵
            </span>
            <span>to open</span>
          </div>
          <span className="font-mono">{filteredResults.length} matches</span>
        </div>
      </div>
    </div>
  );
};
