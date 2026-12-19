/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ListChecks, ChevronRight, CheckCircle2 } from 'lucide-react';
import { SyllabusTopic } from '../../types';
import { ProgressBar } from '../common/ProgressBar';
import { Button } from '../common/Button';
import { MathWatermark } from '../common/MathWatermark';

interface TeachingProgressSectionProps {
  topics: SyllabusTopic[];
  onViewSyllabus: () => void;
}

export const TeachingProgressSection: React.FC<TeachingProgressSectionProps> = ({
  topics,
  onViewSyllabus,
}) => {
  const getColor = (percentage: number) => {
    if (percentage === 100) return 'emerald';
    if (percentage >= 75) return 'indigo';
    if (percentage >= 65) return 'blue';
    return 'amber';
  };

  return (
    <div
      id="teaching-progress-section"
      className="relative group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xs hover:shadow-xs transition-all duration-200 flex flex-col justify-between overflow-hidden"
    >
      <MathWatermark symbol="∂" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Teaching & Syllabus Progress</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unit-wise completion across enrolled cohorts
            </p>
          </div>

          <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/60 dark:border-indigo-800/60">
            Term 1 Pace
          </span>
        </div>

        <div className="space-y-4">
          {topics.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <ListChecks className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-0.5">No syllabus units tracked</p>
              <p className="text-[11px]">Track your mathematics curriculum chapters and pacing in Syllabus Tracker.</p>
            </div>
          ) : (
            topics.map((topic) => (
              <div key={topic.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {topic.topic}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    ({topic.classGrade})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {topic.completedUnits}/{topic.totalUnits} units
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200 w-9 text-right">
                    {topic.progressPercentage}%
                  </span>
                </div>
              </div>

              <ProgressBar
                value={topic.progressPercentage}
                color={getColor(topic.progressPercentage)}
                showPercentage={false}
              />
            </div>
          )))}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          5 of 5 core math domains tracked
        </span>
        <Button
          id="btn-view-syllabus"
          variant="secondary"
          size="sm"
          onClick={onViewSyllabus}
          iconRight={<ChevronRight className="w-3.5 h-3.5" />}
        >
          View Syllabus
        </Button>
      </div>
    </div>
  );
};
