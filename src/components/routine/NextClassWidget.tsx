/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Clock,
  MapPin,
  Calendar,
  BookOpen,
  ArrowRight,
  Sparkles,
  Users,
} from 'lucide-react';
import { NextClassCountdown } from '../../teaching/teachingService';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface NextClassWidgetProps {
  nextClass: NextClassCountdown | null;
  onViewRoutine: () => void;
  className?: string;
}

export const NextClassWidget: React.FC<NextClassWidgetProps> = ({
  nextClass,
  onViewRoutine,
  className = '',
}) => {
  if (!nextClass) {
    return (
      <div
        id="next-class-widget-empty"
        className={`bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-2xs ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              No Upcoming Classes Scheduled
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All scheduled mathematics sessions for today are completed.
            </p>
          </div>
        </div>

        <Button
          id="btn-view-routine-empty"
          variant="outline"
          size="sm"
          onClick={onViewRoutine}
          iconRight={<ArrowRight className="w-3.5 h-3.5" />}
        >
          View Full Routine
        </Button>
      </div>
    );
  }

  const { item, countdownText, isInProgress, isToday } = nextClass;

  return (
    <div
      id="next-class-widget"
      className={`relative overflow-hidden rounded-2xl p-5 border shadow-xs transition-all ${
        isInProgress
          ? 'bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-300 dark:border-emerald-800/80'
          : 'bg-gradient-to-r from-indigo-500/10 via-indigo-500/5 to-transparent border-indigo-200 dark:border-indigo-800/60'
      } bg-white dark:bg-slate-900 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left info */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 ${
                isInProgress
                  ? 'bg-emerald-600 text-white animate-pulse'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              {isInProgress ? 'In Progress' : 'Next Class'}
            </span>

            <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200/60 dark:border-indigo-800/60">
              {countdownText}
            </span>

            {item.isExtraClass && (
              <Badge variant="amber" size="sm">
                <Sparkles className="w-3 h-3 mr-1" />
                Extra Class
              </Badge>
            )}
          </div>

          <div className="pt-0.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2 flex-wrap">
              <span>{item.className}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                ({item.batchName})
              </span>
            </h3>

            {item.topic && (
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-0.5">
                <span className="font-semibold text-slate-400">Topic:</span> {item.topic}
              </p>
            )}
          </div>

          {/* Meta details */}
          <div className="flex items-center gap-3.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap pt-1">
            <div className="flex items-center gap-1.5 font-mono">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>{item.startTime} – {item.endTime}</span>
            </div>

            

            {!isToday && (
              <div className="flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span>{item.date}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right CTA */}
        <div className="shrink-0 self-end sm:self-center">
          <Button
            id="btn-next-class-view-routine"
            variant="secondary"
            size="sm"
            onClick={onViewRoutine}
            iconRight={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Teaching Routine
          </Button>
        </div>
      </div>
    </div>
  );
};
