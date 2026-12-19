/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export type MathSymbol =
  | '∑'
  | 'π'
  | '√'
  | '∫'
  | '∞'
  | 'Δ'
  | 'θ'
  | 'f(x)'
  | 'x²'
  | 'Σ'
  | '∂'
  | 'lim'
  | 'dx'
  | '∅'
  | 'x̄'
  | 'σ'
  | 'λ'
  | string;

interface MathWatermarkProps {
  symbol?: MathSymbol;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  opacity?: string;
  className?: string;
}

export const MathWatermark: React.FC<MathWatermarkProps> = ({
  symbol = '∑',
  position = 'top-right',
  size = 'md',
  opacity = 'opacity-[0.035] dark:opacity-[0.05]',
  className = '',
}) => {
  const positionClasses = {
    'top-right': 'top-0 right-0 -translate-y-2 translate-x-2',
    'top-left': 'top-0 left-0 -translate-y-2 -translate-x-2',
    'bottom-right': 'bottom-0 right-0 translate-y-3 translate-x-3',
    'bottom-left': 'bottom-0 left-0 translate-y-3 -translate-x-3',
    'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
  }[position];

  const sizeClasses = {
    sm: 'text-3xl',
    md: 'text-5xl',
    lg: 'text-7xl',
    xl: 'text-8xl',
    '2xl': 'text-9xl',
  }[size];

  return (
    <span
      aria-hidden="true"
      className={`absolute ${positionClasses} ${sizeClasses} font-mono font-bold leading-none select-none pointer-events-none text-slate-900 dark:text-slate-100 ${opacity} transition-transform duration-300 group-hover:scale-105 ${className}`}
    >
      {symbol}
    </span>
  );
};
