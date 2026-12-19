/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Calculator,
  Percent,
  Divide,
  Hash,
  Binary,
  Scale,
  Superscript,
  ArrowRightLeft,
  Pi,
  Equal,
  Grid2X2,
  Layers,
  ChevronsRight,
  Compass,
  Triangle,
  Grid3X3,
  BoxSelect,
  BarChart2,
  Table,
  Dices,
  Activity,
  Sigma,
  TrendingUp,
  Crosshair,
  Shapes,
  ListOrdered,
  LineChart,
  Star,
  ArrowUpRight,
} from 'lucide-react';
import { MathTool } from '../../services/math/types';

interface MathToolCardProps {
  tool: MathTool;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
  onOpenTool: (toolId: string) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Calculator,
  Percent,
  Divide,
  Hash,
  Binary,
  Scale,
  Superscript,
  ArrowRightLeft,
  Pi,
  Equal,
  Grid2X2,
  Layers,
  ChevronsRight,
  Compass,
  Triangle,
  Grid3X3,
  BoxSelect,
  BarChart2,
  Table,
  Dices,
  Activity,
  Sigma,
  TrendingUp,
  Crosshair,
  Shapes,
  ListOrdered,
  LineChart,
};

export const MathToolCard: React.FC<MathToolCardProps> = ({
  tool,
  isFavorite,
  onToggleFavorite,
  onOpenTool,
}) => {
  const IconComponent = ICON_MAP[tool.iconName] || Calculator;

  return (
    <div
      id={`tool-card-${tool.id}`}
      className="group relative flex flex-col justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md transition-all duration-200"
    >
      <div>
        {/* Top Header with Icon, Category & Favorite */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <IconComponent className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
              {tool.category}
            </span>
          </div>

          <button
            type="button"
            id={`fav-btn-${tool.id}`}
            title={isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(tool.id);
            }}
            className={`p-1.5 rounded-md transition-colors ${
              isFavorite
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100'
                : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
          </button>
        </div>

        {/* Title & Description */}
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
          {tool.name}
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
          {tool.shortDescription}
        </p>

        {tool.defaultLatex && (
          <div className="mb-3 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-850/70 border border-slate-100 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
            {tool.exampleInput || tool.defaultLatex}
          </div>
        )}
      </div>

      {/* Action Button */}
      <button
        type="button"
        id={`open-btn-${tool.id}`}
        onClick={() => onOpenTool(tool.id)}
        className="w-full mt-2 py-2 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 dark:hover:text-white text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
      >
        <span>Open Tool</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
