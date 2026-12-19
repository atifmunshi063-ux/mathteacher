/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export type StatusDotVariant = 'emerald' | 'amber' | 'rose' | 'indigo' | 'blue' | 'slate';

interface StatusDotProps {
  variant?: StatusDotVariant;
  pulse?: boolean;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({
  variant = 'emerald',
  pulse = false,
  size = 'sm',
  className = '',
}) => {
  const colorStyles: Record<StatusDotVariant, { dot: string; ping?: string }> = {
    emerald: { dot: 'bg-emerald-500', ping: 'bg-emerald-400' },
    amber: { dot: 'bg-amber-500', ping: 'bg-amber-400' },
    rose: { dot: 'bg-rose-500', ping: 'bg-rose-400' },
    indigo: { dot: 'bg-indigo-500', ping: 'bg-indigo-400' },
    blue: { dot: 'bg-blue-500', ping: 'bg-blue-400' },
    slate: { dot: 'bg-slate-400 dark:bg-slate-500', ping: 'bg-slate-300' },
  };

  const sizeClasses = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
  }[size];

  const config = colorStyles[variant];

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${sizeClasses} ${className}`}>
      {pulse && (
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ping}`}
        />
      )}
      <span className={`relative inline-flex rounded-full ${sizeClasses} ${config.dot}`} />
    </span>
  );
};
