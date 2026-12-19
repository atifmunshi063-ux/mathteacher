/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Button } from './Button';
import { MathWatermark } from './MathWatermark';

interface EmptyStateProps {
  id?: string;
  icon?: React.ReactNode;
  mathSymbol?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  id,
  icon,
  mathSymbol = '∅',
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      id={id}
      className={`relative group flex flex-col items-center justify-center text-center p-8 sm:p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 overflow-hidden ${className}`}
    >
      <MathWatermark
        symbol={mathSymbol}
        position="center"
        size="2xl"
        opacity="opacity-[0.025] dark:opacity-[0.04]"
      />

      <div className="relative z-10 w-13 h-13 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 mb-3.5 shadow-xs font-mono text-xl">
        {icon || <span>{mathSymbol}</span>}
      </div>

      <h4 className="relative z-10 text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1 tracking-tight">
        {title}
      </h4>

      <p className="relative z-10 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed mb-4">
        {description}
      </p>

      {actionLabel && onAction && (
        <Button
          id={`${id}-btn`}
          size="sm"
          variant="secondary"
          onClick={onAction}
          className="relative z-10"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
