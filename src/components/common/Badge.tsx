/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StatusDot, StatusDotVariant } from './StatusDot';

export type BadgeVariant = 'slate' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple';

interface BadgeProps {
  id?: string;
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'xs' | 'sm' | 'md';
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  id,
  children,
  variant = 'slate',
  size = 'md',
  dot = false,
  pulse = false,
  className = '',
}) => {
  const variantStyles: Record<BadgeVariant, string> = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800/90 dark:text-slate-300 border-slate-200/90 dark:border-slate-700/80',
    indigo: 'bg-indigo-50/90 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60',
    emerald: 'bg-emerald-50/90 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60',
    amber: 'bg-amber-50/90 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60',
    rose: 'bg-rose-50/90 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60',
    blue: 'bg-blue-50/90 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60',
    purple: 'bg-purple-50/90 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60',
  };

  const sizeStyles = {
    xs: 'px-1.5 py-0.5 text-[10px] tracking-tight gap-1',
    sm: 'px-2 py-0.5 text-xs gap-1.5',
    md: 'px-2.5 py-1 text-xs font-medium gap-1.5',
  }[size];

  const dotVariantMap: Record<BadgeVariant, StatusDotVariant> = {
    slate: 'slate',
    indigo: 'indigo',
    emerald: 'emerald',
    amber: 'amber',
    rose: 'rose',
    blue: 'blue',
    purple: 'indigo',
  };

  return (
    <span
      id={id}
      className={`inline-flex items-center font-medium border rounded-full whitespace-nowrap leading-none transition-colors duration-150 shadow-2xs ${variantStyles[variant]} ${sizeStyles} ${className}`}
    >
      {dot && (
        <StatusDot
          variant={dotVariantMap[variant]}
          size={size === 'xs' ? 'xs' : 'sm'}
          pulse={pulse}
        />
      )}
      {children}
    </span>
  );
};
