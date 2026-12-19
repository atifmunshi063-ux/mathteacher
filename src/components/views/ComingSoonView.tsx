/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Sparkles, Layers, Database, ShieldCheck } from 'lucide-react';
import { NAVIGATION_ITEMS } from '../../data/dashboardData';
import { Button } from '../common/Button';

interface ComingSoonViewProps {
  routeId: string;
  onBackToDashboard: () => void;
  onOpenCalculator?: () => void;
}

export const ComingSoonView: React.FC<ComingSoonViewProps> = ({
  routeId,
  onBackToDashboard,
  onOpenCalculator,
}) => {
  const item = NAVIGATION_ITEMS.find((nav) => nav.id === routeId) || {
    id: routeId,
    label: routeId.charAt(0).toUpperCase() + routeId.slice(1),
    category: 'Teaching',
    description: 'Upcoming mathematics management module',
    targetStep: undefined,
  };

  const getModuleDetails = (id: string) => {
    switch (id) {
      case 'students':
        return {
          stepTitle: 'Step 2: Student Management',
          collection: 'students/{studentId}',
          description:
            'Comprehensive student directory for Class 10, 11, and 12. Manage student profiles, roll indices, parent contacts, attendance health, and individual mathematics progress metrics.',
          features: [
            'Roster table with class, roll number & guardian phone filters',
            'Add / Edit student modal with field validation',
            'Student math profile & topic-wise strengths / weaknesses',
            'CSV student bulk import and export',
          ],
        };
      case 'classes':
        return {
          stepTitle: 'Step 3: Class & Timetable Management',
          collection: 'classes/{classId}',
          description:
            'Class section configuration, room schedules, weekly periods, and syllabus topic planning for high school mathematics.',
          features: [
            'Class roster synchronization with student counts',
            'Period timetable with conflict detection',
            'Class-specific syllabus chapter mappings',
          ],
        };
      case 'attendance':
        return {
          stepTitle: 'Step 4: Daily Attendance & Roll Call',
          collection: 'attendance/{attendanceId}',
          description:
            'Fast single-click roll call with absent notifications, monthly percentage tracking, and parent alerts for low attendance.',
          features: [
            'Rapid roll-call grid with Present, Absent, and Late states',
            'Monthly attendance percentage calculations',
            'Alert triggers for students below 75% attendance threshold',
          ],
        };
      case 'homework':
        return {
          stepTitle: 'Step 5: Homework & Problem Sets',
          collection: 'homework/{homeworkId}',
          description:
            'Create mathematics problem sets, track student submissions, and attach step-by-step solution keys.',
          features: [
            'Problem set creation with due dates',
            'Submission review status and grading queue',
            'Answer key attachment and student feedback notes',
          ],
        };
      case 'exams':
        return {
          stepTitle: 'Step 6: Exams & Unit Tests',
          collection: 'exams/{examId}',
          description:
            'Schedule unit tests, term exams, and diagnostic quizzes with question weightages and seating assignments.',
          features: [
            'Exam scheduler with syllabus chapter coverage',
            'Marks grading ledger and grade boundary configuration',
            'Class percentile calculation and printable scorecards',
          ],
        };
      case 'question-bank':
        return {
          stepTitle: 'Step 7: Mathematics Question Bank',
          collection: 'questions/{questionId}',
          description:
            'Curate categorized mathematical problems by topic (Algebra, Calculus, Trigonometry), difficulty, and question type.',
          features: [
            'Tag by topic, chapter, and Bloom’s taxonomy level',
            'LaTeX formula rendering and solution step breakdown',
            'One-click test paper generator from question pool',
          ],
        };
      default:
        return {
          stepTitle: `Module: ${item.label}`,
          collection: `${item.id}/{${item.id}Id}`,
          description:
            item.description ||
            `The ${item.label} module is planned in the application roadmap. Step 1 has established the entire application layout, typography, navigation architecture, and data contracts.`,
          features: [
            'Isolated component design ready for rapid implementation',
            'Standardized TypeScript types in src/types.ts',
            'Future Firebase collection compatibility',
          ],
        };
    }
  };

  const details = getModuleDetails(item.id);

  return (
    <div id="coming-soon-view" className="space-y-6 max-w-4xl mx-auto py-4">
      {/* Back button */}
      <button
        onClick={onBackToDashboard}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </button>

      {/* Main Announcement Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        {/* Subtle decorative math symbol watermark */}
        <span
          aria-hidden="true"
          className="absolute -bottom-6 -right-6 text-9xl font-mono select-none pointer-events-none opacity-[0.03] dark:opacity-[0.05] text-slate-900 dark:text-white font-bold"
        >
          f(x)
        </span>

        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Coming in the next module</span>
          </span>
          <span className="text-xs font-mono text-slate-400">
            {details.stepTitle}
          </span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-3">
          {item.label}
        </h2>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed mb-6">
          {details.description}
        </p>

        {/* Planned Features list */}
        <div className="bg-slate-50 dark:bg-slate-850/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400 font-mono mb-3 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Planned Architectural Features</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {details.features.map((feat, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 mt-1.5 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Firebase Schema Compatibility Note */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Database Schema Contract
              </div>
              <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                Target Collection: <code className="text-indigo-600 dark:text-indigo-400 font-bold">{details.collection}</code>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Types strictly declared in <code className="font-mono">src/types.ts</code></span>
          </div>
        </div>

        {/* Action button */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            id="btn-return-dashboard"
            variant="primary"
            size="md"
            onClick={onBackToDashboard}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Return to Dashboard
          </Button>

          {item.id === 'math-tools' && onOpenCalculator && (
            <Button
              id="btn-open-math-calculator"
              variant="math"
              size="md"
              onClick={onOpenCalculator}
            >
              Open Quick Calculator
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
