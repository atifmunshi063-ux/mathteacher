/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ProgressBarProps {
  id?: string;
  value: number; // 0 to 100
  max?: number;
  label?: string;
  sublabel?: string;
  color?: 'indigo' | 'emerald' | 'amber' | 'blue' | 'purple';
  showPercentage?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  id,
  value,
  max = 100,
  label,
  sublabel,
  color = 'indigo',
  showPercentage = true,
  className = '',
}) => {
  const percentage = Math.min(Math.max(Math.round((value / max) * 100), 0), 100);

  const colorClasses: Record<string, string> = {
    indigo: 'bg-indigo-600 dark:bg-indigo-500',
    emerald: 'bg-emerald-600 dark:bg-emerald-500',
    amber: 'bg-amber-500 dark:bg-amber-500',
    blue: 'bg-blue-600 dark:bg-blue-500',
    purple: 'bg-purple-600 dark:bg-purple-500',
  };

  return (
    <div id={id} className={`w-full ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-xs mb-1.5 font-medium">
          <div className="flex items-center gap-1.5 truncate">
            {label && <span className="text-slate-800 dark:text-slate-200 font-medium truncate">{label}</span>}
            {sublabel && <span className="text-slate-400 dark:text-slate-500 text-[11px]">({sublabel})</span>}
          </div>
          {showPercentage && (
            <span className="font-mono text-slate-700 dark:text-slate-300 shrink-0 ml-2">
              {percentage}%
            </span>
          )}
        </div>
      )}
      <div 
        className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colorClasses[color]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
