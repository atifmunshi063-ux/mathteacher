/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  MathContent,
  MathChapter,
  MathTopic,
} from '../../math-library/types';
import { CONTENT_TYPE_CONFIG, DIFFICULTY_CONFIG } from './mathConfig';
import { MathView } from '../common/MathView';
import {
  Star,
  Flame,
  Copy,
  Folder,
  Tag,
  Check,
  Archive,
  ChevronRight,
  Eye,
  Edit2,
  Trash2,
} from 'lucide-react';

interface MathContentCardProps {
  content: MathContent;
  chapter?: MathChapter;
  topic?: MathTopic;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onView: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onToggleFavorite: () => void;
  onToggleImportant: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
}

export const MathContentCard: React.FC<MathContentCardProps> = ({
  content,
  chapter,
  topic,
  isSelected,
  onToggleSelect,
  onView,
  onEdit,
  onDuplicate,
  onToggleFavorite,
  onToggleImportant,
  onArchive,
  onRestore,
}) => {
  const typeConfig = CONTENT_TYPE_CONFIG[content.type];
  const diffConfig = DIFFICULTY_CONFIG[content.difficulty];
  const Icon = typeConfig.icon;

  // Key visual snippet to highlight based on content type
  const renderFormulaSnippet = () => {
    if (content.type === 'formula' && content.formulaDetails?.formula) {
      return (
        <div className="my-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850/80 border border-slate-200/80 dark:border-slate-800 text-center overflow-x-auto max-w-full">
          <MathView math={content.formulaDetails.formula} block />
        </div>
      );
    }
    if (content.type === 'theorem' && content.theoremDetails?.statement) {
      return (
        <div className="my-2 text-xs italic text-slate-600 dark:text-slate-300 line-clamp-2 pl-2 border-l-2 border-purple-400">
          "{content.theoremDetails.statement}"
        </div>
      );
    }
    if (content.type === 'trick' && content.trickDetails?.trickRule) {
      return (
        <div className="my-2 p-2 rounded bg-amber-50/60 dark:bg-amber-950/30 text-xs font-mono text-amber-900 dark:text-amber-200 border border-amber-200/60 dark:border-amber-900/60">
          ⚡ {content.trickDetails.trickRule}
        </div>
      );
    }
    if (content.type === 'important-question' && content.questionDetails?.question) {
      return (
        <div className="my-2 text-xs text-slate-700 dark:text-slate-300 line-clamp-2 font-medium">
          Q: {content.questionDetails.question}
        </div>
      );
    }
    return (
      <p className="my-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
        {content.description || content.body.slice(0, 120)}
      </p>
    );
  };

  return (
    <div
      className={`group relative flex flex-col justify-between rounded-xl border bg-white dark:bg-slate-900 p-4 transition-all duration-200 hover:shadow-md ${
        content.status === 'archived'
          ? 'opacity-70 border-dashed border-slate-300 dark:border-slate-700'
          : isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
          : 'border-slate-200/90 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900'
      }`}
    >
      <div>
        {/* Top Meta Bar */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Selection Checkbox */}
            {onToggleSelect && (
              <input
                type="checkbox"
                checked={isSelected || false}
                onChange={onToggleSelect}
                className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                title="Select for bulk action"
              />
            )}

            {/* Type Badge */}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${typeConfig.badgeBg} ${typeConfig.badgeText} ${typeConfig.darkBadgeBg} ${typeConfig.darkBadgeText}`}
            >
              <Icon className="w-3 h-3" />
              {typeConfig.label}
            </span>

            {/* Class Level Badge */}
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
              {content.classLevel}
            </span>

            {/* Difficulty Badge */}
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${diffConfig.badge} ${diffConfig.text}`}
            >
              {content.difficulty}
            </span>
          </div>

          {/* Quick Action Icons: Favorite & Important */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`p-1 rounded transition-colors ${
                content.isFavorite
                  ? 'text-amber-500 hover:text-amber-600'
                  : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
              }`}
              title={content.isFavorite ? 'Remove Favorite' : 'Mark as Favorite'}
            >
              <Star className={`w-3.5 h-3.5 ${content.isFavorite ? 'fill-amber-400' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onToggleImportant}
              className={`p-1 rounded transition-colors ${
                content.isImportant
                  ? 'text-rose-500 hover:text-rose-600'
                  : 'text-slate-300 dark:text-slate-600 hover:text-rose-400'
              }`}
              title={content.isImportant ? 'Remove Important' : 'Mark as Important'}
            >
              <Flame className={`w-3.5 h-3.5 ${content.isImportant ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Title */}
        <h4
          onClick={onView}
          className="text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer line-clamp-1 transition-colors"
        >
          {content.title}
        </h4>

        {/* Hierarchy Context: Chapter & Topic */}
        <div className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 mt-1 mb-2">
          <Folder className="w-3 h-3 shrink-0 text-slate-400" />
          <span className="truncate max-w-[120px]">{chapter?.name || 'General Math'}</span>
          {topic && (
            <>
              <ChevronRight className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate max-w-[130px] font-medium text-slate-600 dark:text-slate-400">
                {topic.name}
              </span>
            </>
          )}
        </div>

        {/* Middle Snippet */}
        {renderFormulaSnippet()}

        {/* Tags */}
        {content.tags && content.tags.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mt-2">
            {content.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              >
                #{tag}
              </span>
            ))}
            {content.tags.length > 3 && (
              <span className="text-[10px] text-slate-400 font-mono">
                +{content.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Footer Actions */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-400 text-[10px] font-mono">
          Used {content.usageCount || 0}x
        </span>

        <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100">
          {onDuplicate && (
            <button
              type="button"
              onClick={onDuplicate}
              className="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Duplicate Content"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Edit Content"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}

          {content.status === 'archived' ? (
            <button
              type="button"
              onClick={onRestore}
              className="px-2 py-0.5 rounded text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
            >
              Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={onArchive}
              className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Archive Content"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onView}
            className="ml-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors flex items-center gap-1"
          >
            <Eye className="w-3 h-3" />
            Open
          </button>
        </div>
      </div>
    </div>
  );
};
