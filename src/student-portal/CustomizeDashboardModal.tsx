/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X,
  Sliders,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
  LayoutGrid,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export interface DashboardWidgetConfig {
  id: string;
  name: string;
  description: string;
  visible: boolean;
}

export const DEFAULT_STUDENT_WIDGETS: DashboardWidgetConfig[] = [
  {
    id: 'metrics',
    name: 'Key Study Cards (Classes, HW, Progress, Exams)',
    description: 'The 4 primary study overview metric cards at the top',
    visible: true,
  },
  {
    id: 'interactive_chart',
    name: 'Interactive Academic Progress Hub',
    description: 'Interactive exam scores, attendance trend and homework charts',
    visible: true,
  },
  {
    id: 'today_classes',
    name: "Today's Class Schedule & Routine",
    description: 'Upcoming class timings, topic descriptions and rooms',
    visible: true,
  },
  {
    id: 'notices',
    name: 'Notice Board Broadcasts',
    description: 'Urgent notices, batch circulars and faculty alerts',
    visible: true,
  },
  {
    id: 'achievements',
    name: 'Academic Achievements & Attendance Streaks',
    description: 'Level scholar badge, flame streaks, and homework target goal',
    visible: true,
  },
  {
    id: 'homework',
    name: 'Upcoming Homework Deadlines',
    description: 'Due-soon problem sets, points and instructions',
    visible: true,
  },
];

interface CustomizeDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: DashboardWidgetConfig[];
  onSave: (newWidgets: DashboardWidgetConfig[]) => void;
}

export const CustomizeDashboardModal: React.FC<CustomizeDashboardModalProps> = ({
  isOpen,
  onClose,
  widgets,
  onSave,
}) => {
  if (!isOpen) return null;

  const handleToggle = (id: string) => {
    const updated = widgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w
    );
    onSave(updated);
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= widgets.length) return;

    const copy = [...widgets];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    onSave(copy);
  };

  const handleReset = () => {
    onSave(DEFAULT_STUDENT_WIDGETS);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Customize Dashboard Layout
              </h3>
              <p className="text-xs text-slate-500">
                Show, hide, or reorder your study dashboard widgets
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Widgets List */}
        <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
          {widgets.map((w, idx) => (
            <div
              key={w.id}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                w.visible
                  ? 'bg-slate-50/70 dark:bg-slate-850/60 border-slate-200 dark:border-slate-700/80'
                  : 'bg-slate-100/40 dark:bg-slate-900/40 border-slate-200/50 dark:border-slate-800/50 opacity-60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {w.name}
                  </span>
                  {!w.visible && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {w.description}
                </p>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleMove(idx, 'up')}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleMove(idx, 'down')}
                  disabled={idx === widgets.length - 1}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleToggle(w.id)}
                  className={`p-1.5 rounded-lg transition-colors ml-1 ${
                    w.visible
                      ? 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                  title={w.visible ? 'Hide Widget' : 'Show Widget'}
                >
                  {w.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={handleReset}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1.5 cursor-pointer bg-transparent border-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <Button
            size="sm"
            variant="primary"
            onClick={onClose}
            className="text-xs font-bold"
          >
            <Check className="w-3.5 h-3.5 mr-1" />
            Done Customizing
          </Button>
        </div>
      </div>
    </div>
  );
};
