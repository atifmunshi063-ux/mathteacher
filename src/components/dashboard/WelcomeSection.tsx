/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { Calendar, Clock, BookOpen, Sparkles } from 'lucide-react';

interface WelcomeSectionProps {
  teacherName?: string;
  classesCount?: number;
  nextClassTime?: string;
  nextClassTitle?: string;
}

export const WelcomeSection: React.FC<WelcomeSectionProps> = ({
  classesCount = 5,
  nextClassTime = '09:00 AM',
  nextClassTitle = 'Class 10 — Algebra',
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const currentDateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();
  const academicSessionText = currentMonth >= 5
    ? `Academic Session ${currentYear}–${(currentYear + 1).toString().slice(-2)}`
    : `Academic Session ${currentYear - 1}–${currentYear.toString().slice(-2)}`;

  return (
    <div
      id="welcome-card"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-6 sm:p-8 shadow-md border border-indigo-800/40"
    >
      {/* Precision Mathematical Coordinate Axes Vector Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-10 pointer-events-none select-none"
      >
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="welcome-grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#welcome-grid)" />
          <path
            d="M 0,90 Q 200,20 400,90 T 800,90 T 1200,90"
            fill="none"
            stroke="rgba(129, 140, 248, 0.6)"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Decorative math symbol watermark */}
      <div
        aria-hidden="true"
        className="absolute -right-4 -bottom-10 text-[140px] font-mono font-bold select-none pointer-events-none opacity-[0.06] text-indigo-300"
      >
        ∫
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left Column: Greeting & Prompt */}
        <div className="max-w-xl">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              <span>Mathematics Command Center</span>
            </span>
            <span className="text-xs font-mono text-indigo-300/80 font-medium">
              ∑ f(x) Δx
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <span>{getGreeting()}</span>
            <span className="inline-block animate-pulse">👋</span>
          </h2>

          <p className="mt-2 text-sm sm:text-base text-indigo-100/80 font-normal leading-relaxed">
            Ready to make today's mathematics engaging? Classes, rosters, and syllabus pacing are synchronized.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-indigo-200">
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
              <Calendar className="w-3.5 h-3.5 text-indigo-300" />
              <span className="font-medium">{currentDateFormatted}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
              <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
              <span className="font-medium">{academicSessionText}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Status Capsule */}
        <div className="flex shrink-0">
          <div className="w-full sm:w-auto bg-white/10 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl p-4.5 border border-white/15 min-w-[210px] shadow-inner">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs text-indigo-200 font-medium">Lectures Today</span>
              <span className="font-mono text-[11px] text-indigo-300 font-bold px-2 py-0.5 rounded-full bg-white/10">
                Active
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black font-mono text-white tracking-tight">
                {classesCount}
              </span>
              <span className="text-xs text-indigo-200 font-medium">periods scheduled</span>
            </div>
            <div className="mt-3 text-xs text-indigo-200/90 flex items-center gap-1.5 pt-2.5 border-t border-white/10">
              <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Next: <strong className="text-white font-semibold">{nextClassTime}</strong> ({nextClassTitle})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

