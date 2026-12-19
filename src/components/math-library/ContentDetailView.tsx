/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  MathContent,
  MathChapter,
  MathTopic,
} from '../../math-library/types';
import { CONTENT_TYPE_CONFIG, DIFFICULTY_CONFIG } from './mathConfig';
import { MathView, MathMarkdown } from '../common/MathView';
import { Button } from '../common/Button';
import {
  ArrowLeft,
  Star,
  Flame,
  Copy,
  Edit2,
  Archive,
  Folder,
  Tag,
  Share2,
  Printer,
  ChevronRight,
  BookOpen,
  Check,
  Layers,
  FileQuestion,
  Compass,
} from 'lucide-react';

interface ContentDetailViewProps {
  content: MathContent;
  chapter?: MathChapter;
  topic?: MathTopic;
  relatedContent: MathContent[];
  onBack: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onToggleFavorite: () => void;
  onToggleImportant: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
  onSelectRelated: (item: MathContent) => void;
}

export const ContentDetailView: React.FC<ContentDetailViewProps> = ({
  content,
  chapter,
  topic,
  relatedContent,
  onBack,
  onEdit,
  onDuplicate,
  onToggleFavorite,
  onToggleImportant,
  onArchive,
  onRestore,
  onSelectRelated,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const typeConfig = CONTENT_TYPE_CONFIG[content.type];
  const diffConfig = DIFFICULTY_CONFIG[content.difficulty];
  const Icon = typeConfig.icon;

  const handleCopyLatex = () => {
    const raw =
      content.formulaDetails?.formula ||
      content.theoremDetails?.statement ||
      content.body;
    navigator.clipboard.writeText(raw);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Math Library
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={onToggleFavorite}
            className={`text-xs py-1.5 ${
              content.isFavorite ? 'text-amber-500 border-amber-300' : ''
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 mr-1.5 ${
                content.isFavorite ? 'fill-amber-400 text-amber-500' : ''
              }`}
            />
            {content.isFavorite ? 'Favorited' : 'Favorite'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={onToggleImportant}
            className={`text-xs py-1.5 ${
              content.isImportant ? 'text-rose-500 border-rose-300' : ''
            }`}
          >
            <Flame
              className={`w-3.5 h-3.5 mr-1.5 ${
                content.isImportant ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
            {content.isImportant ? 'Important' : 'Mark Important'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={onDuplicate}
            className="text-xs py-1.5"
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" />
            Duplicate
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleCopyLatex}
            className="text-xs py-1.5"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
            ) : (
              <Share2 className="w-3.5 h-3.5 mr-1.5" />
            )}
            {copiedLink ? 'Copied LaTeX' : 'Copy Math'}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handlePrint}
            className="text-xs py-1.5"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print
          </Button>

          {onEdit && (
            <Button
              size="sm"
              variant="primary"
              onClick={onEdit}
              className="text-xs py-1.5 font-semibold"
            >
              <Edit2 className="w-3.5 h-3.5 mr-1.5" />
              Edit Content
            </Button>
          )}

          {onArchive && (content.status === 'archived' ? (
            <Button
              size="sm"
              variant="outline"
              onClick={onRestore}
              className="text-xs py-1.5 text-emerald-600 border-emerald-300"
            >
              Restore Content
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={onArchive}
              className="text-xs py-1.5 text-rose-600 hover:border-rose-300"
            >
              <Archive className="w-3.5 h-3.5 mr-1.5" />
              Archive
            </Button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Content Layout: Left Document (8 cols), Right Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Mathematical Document Display */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Card */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-6">
            {/* Header Metadata */}
            <div className="space-y-3 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${typeConfig.badgeBg} ${typeConfig.badgeText} ${typeConfig.darkBadgeBg} ${typeConfig.darkBadgeText}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {typeConfig.label}
                </span>

                <span className="px-2 py-0.5 rounded-md text-xs font-bold font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {content.classLevel}
                </span>

                <span
                  className={`px-2 py-0.5 rounded text-xs font-semibold border ${diffConfig.badge} ${diffConfig.text}`}
                >
                  {content.difficulty} Difficulty
                </span>

                <span className="text-xs text-slate-400 font-mono ml-auto">
                  Used {content.usageCount || 0} times
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                {content.title}
              </h1>

              {/* Hierarchy breadcrumb */}
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <Folder className="w-3.5 h-3.5 text-indigo-500" />
                <span>{chapter?.name || 'General Mathematics'}</span>
                {topic && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      {topic.name}
                    </span>
                  </>
                )}
              </div>

              {content.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  {content.description}
                </p>
              )}
            </div>

            {/* Structured Type Display */}
            {/* 1. Formula Display */}
            {content.type === 'formula' && content.formulaDetails && (
              <div className="space-y-4">
                <div className="p-6 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 text-center overflow-x-auto shadow-2xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-mono block mb-2">
                    Mathematical Expression (LaTeX)
                  </span>
                  <MathView math={content.formulaDetails.formula} block className="text-lg sm:text-2xl font-semibold" />
                </div>

                {content.formulaDetails.variables && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Variable Meanings & Domains:
                    </span>
                    <MathMarkdown content={content.formulaDetails.variables} />
                  </div>
                )}

                {content.formulaDetails.conditions && (
                  <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-1">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      Validity Conditions & Restrictions:
                    </span>
                    <MathMarkdown content={content.formulaDetails.conditions} />
                  </div>
                )}

                {content.formulaDetails.example && (
                  <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-1">
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      Application Example:
                    </span>
                    <MathMarkdown content={content.formulaDetails.example} />
                  </div>
                )}
              </div>
            )}

            {/* 2. Theorem Display */}
            {content.type === 'theorem' && content.theoremDetails && (
              <div className="space-y-4">
                {/* Statement */}
                <div className="p-5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 font-mono">
                    Theorem Statement
                  </span>
                  <div className="text-sm font-serif italic text-slate-800 dark:text-slate-100 leading-relaxed">
                    "{content.theoremDetails.statement}"
                  </div>
                </div>

                {/* Given & To Prove grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {content.theoremDetails.given && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold uppercase text-slate-500 font-mono">
                        Given:
                      </span>
                      <MathMarkdown content={content.theoremDetails.given} />
                    </div>
                  )}
                  {content.theoremDetails.toProve && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold uppercase text-slate-500 font-mono">
                        To Prove:
                      </span>
                      <MathMarkdown content={content.theoremDetails.toProve} />
                    </div>
                  )}
                </div>

                {content.theoremDetails.construction && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] font-bold uppercase text-slate-500 font-mono">
                      Construction:
                    </span>
                    <MathMarkdown content={content.theoremDetails.construction} />
                  </div>
                )}

                {/* Proof Section */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-purple-600" />
                    Formal Mathematical Proof
                  </span>
                  <MathMarkdown
                    content={content.theoremDetails.proof}
                    className="pl-2 border-l-2 border-purple-200 dark:border-purple-800 text-slate-800 dark:text-slate-200"
                  />
                  {content.theoremDetails.conclusion && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 font-semibold text-xs text-purple-700 dark:text-purple-300">
                      Conclusion: {content.theoremDetails.conclusion}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Trick Display */}
            {content.type === 'trick' && content.trickDetails && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 font-mono">
                    ⚡ Shortcut Rule / Formula
                  </span>
                  <p className="text-sm font-mono font-bold text-amber-950 dark:text-amber-200">
                    {content.trickDetails.trickRule}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Explanation & Why It Works:
                  </span>
                  <MathMarkdown content={content.trickDetails.explanation} />
                </div>

                {content.trickDetails.example && (
                  <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-1.5">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      Mental Calculation Walkthrough:
                    </span>
                    <MathMarkdown content={content.trickDetails.example} />
                  </div>
                )}
              </div>
            )}

            {/* 4. Solved Example Display */}
            {content.type === 'example' && content.exampleDetails && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-mono">
                    Problem Question
                  </span>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <MathMarkdown content={content.exampleDetails.question} />
                  </div>
                </div>

                {content.exampleDetails.method && (
                  <div className="text-xs text-slate-500 font-mono">
                    Method Applied: <span className="font-semibold text-slate-700 dark:text-slate-300">{content.exampleDetails.method}</span>
                  </div>
                )}

                {/* Steps */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Solution Steps:
                  </span>
                  {content.exampleDetails.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 flex items-start gap-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-[10px] font-bold font-mono shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 text-xs">
                        <MathMarkdown content={step} />
                      </div>
                    </div>
                  ))}
                </div>

                {content.exampleDetails.finalAnswer && (
                  <div className="p-4 rounded-xl bg-emerald-100/50 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                      Final Answer:
                    </span>
                    <MathView math={content.exampleDetails.finalAnswer} className="text-sm font-bold" />
                  </div>
                )}
              </div>
            )}

            {/* 5. Important Question Display */}
            {content.type === 'important-question' && content.questionDetails && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-rose-200/60 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 font-bold">
                      {content.questionDetails.questionType} ({content.questionDetails.marks || 4} Marks)
                    </span>
                    <span className="text-slate-500">
                      {content.questionDetails.year} • {content.questionDetails.source}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <MathMarkdown content={content.questionDetails.question} />
                  </div>
                </div>

                {content.questionDetails.solutionOrAnswer && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Marking Scheme & Key Points:
                    </span>
                    <MathMarkdown content={content.questionDetails.solutionOrAnswer} />
                  </div>
                )}
              </div>
            )}

            {/* 6. Teaching Note Display */}
            {content.type === 'teaching-note' && content.teachingNoteDetails && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 font-mono">
                    Teacher Private Pedagogy Point
                  </span>
                  <div className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                    {content.teachingNoteDetails.note}
                  </div>
                </div>

                {content.teachingNoteDetails.commonMistakes && (
                  <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 space-y-1">
                    <span className="text-xs font-bold text-rose-800 dark:text-rose-300">
                      Common Student Errors to Watch For:
                    </span>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {content.teachingNoteDetails.commonMistakes}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* General Markdown Body (for concepts or full explanations) */}
            {content.type === 'concept' && content.body && (
              <div className="pt-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block mb-2">
                  Explanatory Concept Body:
                </span>
                <MathMarkdown content={content.body} className="text-slate-700 dark:text-slate-300 leading-relaxed" />
              </div>
            )}

            {/* Tags Footer */}
            {content.tags && content.tags.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {content.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Meta details & Related Content */}
        <div className="lg:col-span-4 space-y-6">
          {/* Metadata Card */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
              Content Information
            </h4>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Class Level:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{content.classLevel}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Chapter:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">{chapter?.name || 'General'}</span>
              </div>
              {topic && (
                <div className="py-2 flex justify-between">
                  <span className="text-slate-400">Topic:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[160px]">{topic.name}</span>
                </div>
              )}
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Difficulty:</span>
                <span className={`font-semibold ${diffConfig.text}`}>{content.difficulty}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">{content.status}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Created:</span>
                <span className="text-slate-500 font-mono text-[11px]">{new Date(content.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-400">Last Modified:</span>
                <span className="text-slate-500 font-mono text-[11px]">{new Date(content.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Related Content Card */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center justify-between">
              <span>Related Mathematical Knowledge</span>
              <span className="text-[10px] text-indigo-600 font-bold">{relatedContent.length} items</span>
            </h4>

            {relatedContent.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">
                No directly related formulas or questions found for this topic yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {relatedContent.map((rel) => {
                  const rConfig = CONTENT_TYPE_CONFIG[rel.type];
                  const RIcon = rConfig.icon;
                  return (
                    <div
                      key={rel.id}
                      onClick={() => onSelectRelated(rel)}
                      className="py-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-850 p-2 rounded-lg transition-colors group"
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${rConfig.badgeBg} ${rConfig.badgeText} ${rConfig.darkBadgeBg} ${rConfig.darkBadgeText}`}>
                          {rConfig.label}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {rel.classLevel}
                        </span>
                      </div>
                      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 line-clamp-1 transition-colors">
                        {rel.title}
                      </h5>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
