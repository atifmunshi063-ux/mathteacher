/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Clock, AlertTriangle, CheckCircle2, Inbox } from 'lucide-react';
import { HomeworkStats } from '../../homework/types';

interface HomeworkStatsBarProps {
  stats: HomeworkStats;
  currentStatusFilter: string;
  onSelectStatusFilter: (status: string) => void;
}

export const HomeworkStatsBar: React.FC<HomeworkStatsBarProps> = ({
  stats,
  currentStatusFilter,
  onSelectStatusFilter,
}) => {
  const cards = [
    {
      id: 'active',
      label: 'Active Homework',
      value: stats.active,
      subtext: 'In circulation',
      icon: BookOpen,
      color: 'indigo',
      activeBorder: 'border-indigo-500 ring-2 ring-indigo-500/20',
    },
    {
      id: 'due_soon',
      label: 'Due Soon',
      value: stats.dueSoon,
      subtext: 'Next 3 days',
      icon: Clock,
      color: 'amber',
      activeBorder: 'border-amber-500 ring-2 ring-amber-500/20',
    },
    {
      id: 'overdue',
      label: 'Overdue Work',
      value: stats.overdue,
      subtext: 'Requires follow-up',
      icon: AlertTriangle,
      color: 'rose',
      activeBorder: 'border-rose-500 ring-2 ring-rose-500/20',
    },
    {
      id: 'completed',
      label: 'Completed',
      value: stats.completed,
      subtext: 'All checked',
      icon: CheckCircle2,
      color: 'emerald',
      activeBorder: 'border-emerald-500 ring-2 ring-emerald-500/20',
    },
    {
      id: 'review',
      label: 'Submissions to Review',
      value: stats.totalSubmissionsToReview,
      subtext: 'Student turn-ins',
      icon: Inbox,
      color: 'blue',
      activeBorder: 'border-blue-500 ring-2 ring-blue-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected =
          (card.id === 'active' && currentStatusFilter === 'active') ||
          (card.id === 'due_soon' && currentStatusFilter === 'due soon') ||
          (card.id === 'overdue' && currentStatusFilter === 'overdue') ||
          (card.id === 'completed' && currentStatusFilter === 'completed');

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              if (card.id === 'active') onSelectStatusFilter(isSelected ? 'all' : 'active');
              else if (card.id === 'due_soon') onSelectStatusFilter(isSelected ? 'all' : 'due soon');
              else if (card.id === 'overdue') onSelectStatusFilter(isSelected ? 'all' : 'overdue');
              else if (card.id === 'completed') onSelectStatusFilter(isSelected ? 'all' : 'completed');
            }}
            className={`text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-150 ${
              isSelected
                ? card.activeBorder
                : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            } shadow-2xs hover:shadow-xs group`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-300">
                {card.label}
              </span>
              <div
                className={`p-1.5 rounded-xl ${
                  card.color === 'indigo'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                    : card.color === 'amber'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                    : card.color === 'rose'
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                    : card.color === 'emerald'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                {card.value}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 mt-1 truncate">{card.subtext}</p>
          </button>
        );
      })}
    </div>
  );
};
