/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileSpreadsheet, Calendar, Clock, AlertCircle, ChevronRight } from 'lucide-react';
import { UpcomingExam, ImportantDate } from '../../types';
import { Badge } from '../common/Badge';
import { MathWatermark } from '../common/MathWatermark';

interface UpcomingSectionProps {
  exams: UpcomingExam[];
  importantDates: ImportantDate[];
  onSelectExam?: (exam: UpcomingExam) => void;
  onSelectDate?: (dateItem: ImportantDate) => void;
}

export const UpcomingSection: React.FC<UpcomingSectionProps> = ({
  exams,
  importantDates,
  onSelectExam,
  onSelectDate,
}) => {
  const [activeTab, setActiveTab] = useState<'exams' | 'dates'>('exams');

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'assignment':
        return <Badge variant="amber" size="sm">Assignment</Badge>;
      case 'meeting':
        return <Badge variant="purple" size="sm">Meeting</Badge>;
      case 'extra_class':
        return <Badge variant="blue" size="sm">Extra Class</Badge>;
      case 'exam':
      default:
        return <Badge variant="rose" size="sm">Test / Exam</Badge>;
    }
  };

  return (
    <div
      id="upcoming-panel"
      className="relative group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-2xs hover:shadow-xs transition-all duration-200"
    >
      <MathWatermark symbol="Δt" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />

      {/* Header with Switcher Tabs */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Upcoming Schedule</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assessments & academic milestones
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
          <button
            id="tab-upcoming-exams"
            onClick={() => setActiveTab('exams')}
            className={`px-3 py-1 rounded-md transition-all ${
              activeTab === 'exams'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Exams ({exams.length})
          </button>
          <button
            id="tab-upcoming-dates"
            onClick={() => setActiveTab('dates')}
            className={`px-3 py-1 rounded-md transition-all ${
              activeTab === 'dates'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Dates ({importantDates.length})
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-4 divide-y divide-slate-100 dark:divide-slate-800/80">
        {activeTab === 'exams' ? (
          exams.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-0.5">No upcoming exams</p>
              <p className="text-[11px]">Schedule unit tests and assessments from Assignments & Marks.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {exams.map((exam) => (
                <div
                  key={exam.id}
                  id={`upcoming-exam-${exam.id}`}
                  onClick={() => onSelectExam && onSelectExam(exam)}
                  className="pt-2 first:pt-0 flex items-start justify-between gap-3 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {exam.title}
                      </span>
                      <Badge variant="indigo" size="sm">
                        {exam.classGrade}
                      </Badge>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mb-1.5">
                      Topic: {exam.topic}
                    </p>

                    <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {exam.durationMinutes} mins
                      </span>
                      <span>•</span>
                      <span>Total Marks: {exam.totalMarks}</span>
                    </div>
                  </div>

                  {/* Date Badge */}
                  <div className="shrink-0 text-right">
                    <div className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800/60 text-center">
                      <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                        {exam.date}
                      </div>
                      <div className="text-[9px] font-mono text-slate-400">
                        {exam.time}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          importantDates.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-0.5">No important dates recorded</p>
              <p className="text-[11px]">Submission deadlines and academic events will be tracked here.</p>
            </div>
          ) : (
            <div className="space-y-3">
            {importantDates.map((item) => (
              <div
                key={item.id}
                id={`upcoming-date-${item.id}`}
                onClick={() => onSelectDate && onSelectDate(item)}
                className="pt-2 first:pt-0 flex items-start justify-between gap-3 cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {item.title}
                    </span>
                    {getCategoryBadge(item.category)}
                  </div>

                  {item.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {item.dateLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] text-slate-400 flex items-center justify-between">
        <span>Curriculum calendar synchronized</span>
        <span className="font-mono text-indigo-600 dark:text-indigo-400">∑ term targets</span>
      </div>
    </div>
  );
};
