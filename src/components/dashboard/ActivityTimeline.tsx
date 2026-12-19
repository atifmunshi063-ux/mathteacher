/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckCircle2,
  FileQuestion,
  UserCheck,
  FileText,
  BarChart3,
  Clock,
} from 'lucide-react';
import { ActivityItem, ActivityType } from '../../types';
import { MathWatermark } from '../common/MathWatermark';

interface ActivityTimelineProps {
  activities: ActivityItem[];
  onSelectActivity?: (activity: ActivityItem) => void;
}

const ACTIVITY_ICON_MAP: Record<ActivityType, { icon: React.ElementType; color: string; bg: string }> = {
  completed_class: {
    icon: CheckCircle2,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/80 dark:border-emerald-800/60',
  },
  question_bank: {
    icon: FileQuestion,
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950/60 border-purple-200/80 dark:border-purple-800/60',
  },
  attendance: {
    icon: UserCheck,
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/60 border-blue-200/80 dark:border-blue-800/60',
  },
  document: {
    icon: FileText,
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200/80 dark:border-amber-800/60',
  },
  marks: {
    icon: BarChart3,
    color: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/80 dark:border-indigo-800/60',
  },
};

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities,
  onSelectActivity,
}) => {
  // Group activities by dateGroup
  const groups = activities.reduce((acc, curr) => {
    if (!acc[curr.dateGroup]) {
      acc[curr.dateGroup] = [];
    }
    acc[curr.dateGroup].push(curr);
    return acc;
  }, {} as Record<string, ActivityItem[]>);

  return (
    <div
      id="recent-activity-panel"
      className="relative group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xs hover:shadow-xs transition-all duration-200 flex flex-col justify-between overflow-hidden"
    >
      <MathWatermark symbol="τ" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Recent Activity</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit log of lectures, assessments, and content updates
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Live Stream
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="font-semibold text-slate-700 dark:text-slate-300 mb-0.5">No recent activity</p>
            <p className="text-[11px]">Actions like marking attendance, posting homework, and grading will show here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groups).map(([dateGroup, items]) => (
              <div key={dateGroup} className="space-y-2.5">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider pl-1">
                {dateGroup}
              </div>

              <div className="relative pl-6 space-y-3 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {items.map((item) => {
                  const config = ACTIVITY_ICON_MAP[item.type] || ACTIVITY_ICON_MAP.completed_class;
                  const Icon = config.icon;

                  return (
                    <div
                      key={item.id}
                      onClick={() => onSelectActivity && onSelectActivity(item)}
                      className="relative group cursor-pointer"
                    >
                      {/* Timeline dot */}
                      <div
                        className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full border flex items-center justify-center transition-transform group-hover:scale-110 ${config.bg}`}
                      >
                        <Icon className={`w-3 h-3 ${config.color}`} />
                      </div>

                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
                        {item.actionText}
                      </div>

                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 font-mono">
                        <span>{item.time}</span>
                        {item.meta && (
                          <>
                            <span>•</span>
                            <span className="text-slate-500 dark:text-slate-400">{item.meta}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Clock className="w-3 h-3 text-slate-400" />
          Synchronized locally
        </span>
        <span className="font-mono text-indigo-600 dark:text-indigo-400 text-[10px]">
          Firestore audit ready
        </span>
      </div>
    </div>
  );
};
