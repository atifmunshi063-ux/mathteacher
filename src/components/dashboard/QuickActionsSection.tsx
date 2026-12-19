/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  UserPlus,
  PlusSquare,
  CheckSquare,
  HelpCircle,
  FileCheck,
  FileEdit,
  UploadCloud,
  Calculator,
  BookOpen,
  Focus,
  Bell,
  Megaphone,
} from 'lucide-react';
import { QUICK_ACTIONS } from '../../data/dashboardData';
import { QuickActionItem } from '../../types';

interface QuickActionsSectionProps {
  onTriggerAction: (action: QuickActionItem) => void;
}

const ACTION_ICONS: Record<string, React.ElementType> = {
  UserPlus,
  PlusSquare,
  CheckSquare,
  HelpCircle,
  FileCheck,
  FileEdit,
  UploadCloud,
  Calculator,
  BookOpen,
  Focus,
  Bell,
  Megaphone,
};

export const QuickActionsSection: React.FC<QuickActionsSectionProps> = ({
  onTriggerAction,
}) => {
  const getColorClasses = (scheme: string) => {
    switch (scheme) {
      case 'indigo':
        return 'hover:border-indigo-400 dark:hover:border-indigo-500/80 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300';
      case 'emerald':
        return 'hover:border-emerald-400 dark:hover:border-emerald-500/80 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300';
      case 'amber':
        return 'hover:border-amber-400 dark:hover:border-amber-500/80 hover:bg-amber-50/50 dark:hover:bg-amber-950/40 text-amber-700 dark:text-amber-300';
      case 'rose':
        return 'hover:border-rose-400 dark:hover:border-rose-500/80 hover:bg-rose-50/50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-300';
      case 'purple':
        return 'hover:border-purple-400 dark:hover:border-purple-500/80 hover:bg-purple-50/50 dark:hover:bg-purple-950/40 text-purple-700 dark:text-purple-300';
      case 'teal':
        return 'hover:border-teal-400 dark:hover:border-teal-500/80 hover:bg-teal-50/50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300';
      case 'cyan':
        return 'hover:border-cyan-400 dark:hover:border-cyan-500/80 hover:bg-cyan-50/50 dark:hover:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300';
      case 'blue':
      default:
        return 'hover:border-blue-400 dark:hover:border-blue-500/80 hover:bg-blue-50/50 dark:hover:bg-blue-950/40 text-blue-700 dark:text-blue-300';
    }
  };

  const getIconBg = (scheme: string) => {
    switch (scheme) {
      case 'indigo': return 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60';
      case 'emerald': return 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60';
      case 'amber': return 'bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60';
      case 'rose': return 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60';
      case 'purple': return 'bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60';
      case 'teal': return 'bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800/60';
      case 'cyan': return 'bg-cyan-50 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/60';
      case 'blue':
      default: return 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60';
    }
  };

  return (
    <div id="quick-actions-section" className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Quick Actions</span>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/60">
              8 Tools
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            One-click shortcuts to primary teacher workflows
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {QUICK_ACTIONS.map((action) => {
          const IconComponent = ACTION_ICONS[action.iconName] || PlusSquare;

          return (
            <button
              key={action.id}
              id={`quick-action-${action.id}`}
              onClick={() => onTriggerAction(action)}
              className={`flex flex-col items-center justify-center p-3 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/90 shadow-2xs hover:shadow-md hover:-translate-y-1 active:scale-95 transition-all duration-200 group cursor-pointer text-center select-none ${getColorClasses(
                action.colorScheme
              )}`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 transition-transform duration-200 group-hover:scale-110 shadow-2xs ${getIconBg(
                  action.colorScheme
                )}`}
              >
                <IconComponent className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-inherit leading-tight">
                {action.label}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate w-full mt-0.5 font-mono">
                {action.id === 'action_open_calculator' ? 'Live Tool' : 'Shortcut'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
