/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  MathContent,
  MathContentType,
  MathDifficulty,
} from '../../math-library/types';
import {
  BookOpen,
  Sigma,
  Compass,
  Zap,
  HelpCircle,
  Star,
  Flame,
  FileText,
} from 'lucide-react';

export const CONTENT_TYPE_CONFIG: Record<
  MathContentType,
  {
    label: string;
    icon: React.ElementType;
    badgeBg: string;
    badgeText: string;
    darkBadgeBg: string;
    darkBadgeText: string;
    borderColor: string;
    darkBorderColor: string;
    description: string;
  }
> = {
  concept: {
    label: 'Concept',
    icon: BookOpen,
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700',
    darkBadgeBg: 'dark:bg-blue-950/60',
    darkBadgeText: 'dark:text-blue-300',
    borderColor: 'border-blue-200',
    darkBorderColor: 'dark:border-blue-900',
    description: 'Mathematical concepts and explanations',
  },
  formula: {
    label: 'Formula',
    icon: Sigma,
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    darkBadgeBg: 'dark:bg-indigo-950/60',
    darkBadgeText: 'dark:text-indigo-300',
    borderColor: 'border-indigo-200',
    darkBorderColor: 'dark:border-indigo-900',
    description: 'Important formulas and identities',
  },
  theorem: {
    label: 'Theorem',
    icon: Compass,
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    darkBadgeBg: 'dark:bg-purple-950/60',
    darkBadgeText: 'dark:text-purple-300',
    borderColor: 'border-purple-200',
    darkBorderColor: 'dark:border-purple-900',
    description: 'Theorems, statements and proofs',
  },
  trick: {
    label: 'Trick',
    icon: Zap,
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    darkBadgeBg: 'dark:bg-amber-950/60',
    darkBadgeText: 'dark:text-amber-300',
    borderColor: 'border-amber-200',
    darkBorderColor: 'dark:border-amber-900',
    description: 'Shortcuts and speed mathematics',
  },
  example: {
    label: 'Example',
    icon: FileText,
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    darkBadgeBg: 'dark:bg-emerald-950/60',
    darkBadgeText: 'dark:text-emerald-300',
    borderColor: 'border-emerald-200',
    darkBorderColor: 'dark:border-emerald-900',
    description: 'Step-by-step solved mathematical problems',
  },
  'important-question': {
    label: 'Important Question',
    icon: Star,
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    darkBadgeBg: 'dark:bg-rose-950/60',
    darkBadgeText: 'dark:text-rose-300',
    borderColor: 'border-rose-200',
    darkBorderColor: 'dark:border-rose-900',
    description: 'Curated board exam & competition problems',
  },
  'teaching-note': {
    label: 'Teaching Note',
    icon: HelpCircle,
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-700',
    darkBadgeBg: 'dark:bg-teal-950/60',
    darkBadgeText: 'dark:text-teal-300',
    borderColor: 'border-teal-200',
    darkBorderColor: 'dark:border-teal-900',
    description: 'Private teacher pedagogical points & traps',
  },
};

export const DIFFICULTY_CONFIG: Record<
  MathDifficulty,
  { label: string; badge: string; text: string }
> = {
  Easy: { label: 'Easy', badge: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-300' },
  Medium: { label: 'Medium', badge: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800', text: 'text-blue-700 dark:text-blue-300' },
  Hard: { label: 'Hard', badge: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800', text: 'text-amber-700 dark:text-amber-300' },
  Advanced: { label: 'Advanced', badge: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800', text: 'text-rose-700 dark:text-rose-300' },
};
