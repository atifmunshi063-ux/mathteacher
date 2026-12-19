/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MathWatermark } from './MathWatermark';

interface CardProps {
  id: string;
  children: React.ReactNode;
  className?: string;
  mathPattern?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  headerAction?: React.ReactNode;
  title?: string;
  subtitle?: string;
  symbolAccent?: string;
  hoverEffect?: boolean;
}

export const Card: React.FC<CardProps> = ({
  id,
  children,
  className = '',
  mathPattern = false,
  header,
  footer,
  headerAction,
  title,
  subtitle,
  symbolAccent,
  hoverEffect = false,
}) => {
  return (
    <div
      id={id}
      className={`group relative bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col transition-all duration-200 ${
        hoverEffect ? 'hover:border-indigo-300/80 dark:hover:border-indigo-600/50 hover:shadow-sm' : ''
      } ${mathPattern ? 'math-grid-pattern' : ''} ${className}`}
    >
      {/* Decorative subtle math watermark */}
      {symbolAccent && (
        <MathWatermark
          symbol={symbolAccent}
          position="top-right"
          size="lg"
          opacity="opacity-[0.035] dark:opacity-[0.05]"
        />
      )}

      {(header || title) && (
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          {header ? (
            header
          ) : (
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col">{children}</div>

      {footer && (
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400">
          {footer}
        </div>
      )}
    </div>
  );
};
