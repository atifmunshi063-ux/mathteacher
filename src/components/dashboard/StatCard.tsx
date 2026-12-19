/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import {
  Users,
  GraduationCap,
  UserCheck,
  BookOpen,
  FileSpreadsheet,
  ListChecks,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { StatItem } from '../../types';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '../common/animations/AnimatedNumber';

interface StatCardProps {
  stat: StatItem;
  onClick?: () => void;
}

const STAT_CONFIG: Record<
  string,
  {
    icon: React.ElementType;
    color: string;
    gradient: string;
    glow: string;
    borderHover: string;
    barColor: string;
  }
> = {
  students: {
    icon: Users,
    color: 'text-indigo-600 dark:text-indigo-400',
    gradient: 'from-indigo-500/10 via-indigo-500/5 to-transparent',
    glow: 'group-hover:via-indigo-500',
    borderHover: 'hover:border-indigo-400/80 dark:hover:border-indigo-500/80',
    barColor: 'bg-indigo-600 dark:bg-indigo-400',
  },
  classes: {
    icon: GraduationCap,
    color: 'text-blue-600 dark:text-blue-400',
    gradient: 'from-blue-500/10 via-blue-500/5 to-transparent',
    glow: 'group-hover:via-blue-500',
    borderHover: 'hover:border-blue-400/80 dark:hover:border-blue-500/80',
    barColor: 'bg-blue-600 dark:bg-blue-400',
  },
  attendance: {
    icon: UserCheck,
    color: 'text-emerald-600 dark:text-emerald-400',
    gradient: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
    glow: 'group-hover:via-emerald-500',
    borderHover: 'hover:border-emerald-400/80 dark:hover:border-emerald-500/80',
    barColor: 'bg-emerald-600 dark:bg-emerald-400',
  },
  homework: {
    icon: BookOpen,
    color: 'text-amber-600 dark:text-amber-400',
    gradient: 'from-amber-500/10 via-amber-500/5 to-transparent',
    glow: 'group-hover:via-amber-500',
    borderHover: 'hover:border-amber-400/80 dark:hover:border-amber-500/80',
    barColor: 'bg-amber-600 dark:bg-amber-400',
  },
  exams: {
    icon: FileSpreadsheet,
    color: 'text-rose-600 dark:text-rose-400',
    gradient: 'from-rose-500/10 via-rose-500/5 to-transparent',
    glow: 'group-hover:via-rose-500',
    borderHover: 'hover:border-rose-400/80 dark:hover:border-rose-500/80',
    barColor: 'bg-rose-600 dark:bg-rose-400',
  },
  syllabus: {
    icon: ListChecks,
    color: 'text-purple-600 dark:text-purple-400',
    gradient: 'from-purple-500/10 via-purple-500/5 to-transparent',
    glow: 'group-hover:via-purple-500',
    borderHover: 'hover:border-purple-400/80 dark:hover:border-purple-500/80',
    barColor: 'bg-purple-600 dark:bg-purple-400',
  },
};

export const StatCard: React.FC<StatCardProps> = ({ stat, onClick }) => {
  const config = STAT_CONFIG[stat.key] || STAT_CONFIG.students;
  const IconComponent = config.icon;

  // Determine numeric percentage if applicable
  const numericVal =
    typeof stat.value === 'string' && stat.value.endsWith('%')
      ? parseInt(stat.value.replace('%', ''), 10)
      : null;

  return (
    <div
      id={`stat-card-${stat.key}`}
      onClick={onClick}
      className={`relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/85 dark:border-slate-800/90 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-lg ${config.borderHover} hover:-translate-y-1 transition-all duration-300 ease-out cursor-pointer group flex flex-col justify-between overflow-hidden select-none`}
    >
      {/* Dynamic top ambient glow strip on hover */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-transparent to-transparent ${config.glow} transition-all duration-300`}
      />

      {/* Subtle background ambient gradient overlay */}
      <div
        className={`absolute inset-0 bg-gradient-to-b ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
      />

      {/* Decorative math symbol watermark with subtle spin on hover */}
      <span
        aria-hidden="true"
        className="absolute top-1 right-2.5 font-mono text-3xl font-black select-none pointer-events-none opacity-[0.06] dark:opacity-[0.08] text-slate-900 dark:text-slate-100 group-hover:scale-125 group-hover:opacity-15 transition-all duration-300 ease-out"
      >
        {stat.mathSymbol}
      </span>

      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800/80 ${config.color} group-hover:scale-110 flex items-center justify-center transition-all duration-200 shadow-2xs shrink-0`}
            >
              <IconComponent className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors truncate">
              {stat.title}
            </span>
          </div>

          {stat.change && (
            <span
              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
                stat.changeType === 'increase'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60'
                  : stat.changeType === 'decrease'
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {stat.changeType === 'increase' && <ArrowUpRight className="w-3 h-3" />}
              {stat.changeType === 'decrease' && <ArrowDownRight className="w-3 h-3" />}
              <span>{stat.change}</span>
            </span>
          )}
        </div>

        {/* Large Metric Number */}
        <div className="flex items-baseline gap-1.5 my-1">
          <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-slate-100 tracking-tight transition-transform duration-200 group-hover:translate-x-0.5">
            {typeof stat.value === 'number' || !isNaN(Number(stat.value)) ? (
              <AnimatedNumber value={Number(stat.value)} />
            ) : numericVal !== null && !isNaN(numericVal) ? (
              <AnimatedNumber value={numericVal} suffix="%" />
            ) : (
              stat.value
            )}
          </span>
          {stat.unit && (
            <span className="text-xs font-medium text-slate-400 font-mono">
              {stat.unit}
            </span>
          )}
        </div>

        <div className="text-xs text-slate-700 dark:text-slate-300 font-medium mt-0.5 truncate">
          {stat.label}
        </div>

        {/* Mini Progress Indicator for percentage-based stats */}
        {numericVal !== null && !isNaN(numericVal) && (
          <div className="mt-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, numericVal))}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className={`h-full rounded-full ${config.barColor}`}
            />
          </div>
        )}
      </div>

      {/* Footer Subtext */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-400">
        <span className="truncate pr-1">{stat.subtext}</span>
        <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold shrink-0">
          {stat.mathSymbol}
        </span>
      </div>
    </div>
  );
};
