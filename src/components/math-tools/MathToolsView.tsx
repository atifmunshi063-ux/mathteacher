/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Star,
  Clock,
  Bookmark,
  ArrowLeft,
  Calculator,
  X,
  ChevronRight,
} from 'lucide-react';
import { ALL_MATH_TOOLS, MATH_TOOL_CATEGORIES } from '../../services/math/mathToolsData';
import { MathTool, MathToolCategory } from '../../services/math/types';
import { MathHistoryService, SavedCalculation } from '../../services/math/mathHistoryService';
import { MathToolCard } from './MathToolCard';
import { CalculationHistoryModal } from './CalculationHistoryModal';

// Specific tool workbenches
import { CalculatorTool } from './tools/CalculatorTool';
import { AlgebraTool } from './tools/AlgebraTool';
import { NumberTheoryTool } from './tools/NumberTheoryTool';
import { TrigonometryTool } from './tools/TrigonometryTool';
import { MatrixTool } from './tools/MatrixTool';
import { StatisticsTool } from './tools/StatisticsTool';
import { ProbabilityTool } from './tools/ProbabilityTool';
import { CalculusTool } from './tools/CalculusTool';
import { GeometryTool } from './tools/GeometryTool';
import { SequenceTool } from './tools/SequenceTool';
import { GraphingTool } from './tools/GraphingTool';

interface MathToolsViewProps {
  initialToolId?: string | null;
  onOpenCalculator?: () => void;
}

export const MathToolsView: React.FC<MathToolsViewProps> = ({
  initialToolId = null,
  onOpenCalculator,
}) => {
  const [selectedToolId, setSelectedToolId] = useState<string | null>(initialToolId);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);

  // History modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyModalTab, setHistoryModalTab] = useState<'history' | 'saved'>('history');

  // Load favorites & recents on mount
  useEffect(() => {
    setFavorites(MathHistoryService.getFavorites());
    setRecentToolIds(MathHistoryService.getRecentTools());
  }, []);

  // Update selectedToolId if prop changes
  useEffect(() => {
    if (initialToolId) {
      setSelectedToolId(initialToolId);
      MathHistoryService.addRecentTool(initialToolId);
      setRecentToolIds(MathHistoryService.getRecentTools());
    }
  }, [initialToolId]);

  const handleToggleFavorite = (toolId: string) => {
    const updated = MathHistoryService.toggleFavorite(toolId);
    setFavorites(updated);
  };

  const handleSelectTool = (toolId: string) => {
    setSelectedToolId(toolId);
    MathHistoryService.addRecentTool(toolId);
    setRecentToolIds(MathHistoryService.getRecentTools());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeToolDef = useMemo(() => {
    if (!selectedToolId) return null;
    return ALL_MATH_TOOLS.find((t) => t.id === selectedToolId) || null;
  }, [selectedToolId]);

  // Filtered tools
  const filteredTools = useMemo(() => {
    return ALL_MATH_TOOLS.filter((tool) => {
      // Category filter
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) {
        return false;
      }
      // Favorites filter
      if (favoritesOnly && !favorites.includes(tool.id)) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = tool.name.toLowerCase().includes(q);
        const matchesDesc = tool.shortDescription.toLowerCase().includes(q);
        const matchesKeywords = tool.keywords.some((k) => k.toLowerCase().includes(q));
        if (!matchesName && !matchesDesc && !matchesKeywords) {
          return false;
        }
      }
      return true;
    });
  }, [selectedCategory, favoritesOnly, searchQuery, favorites]);

  // Recent tools definitions
  const recentTools = useMemo(() => {
    return recentToolIds
      .map((id) => ALL_MATH_TOOLS.find((t) => t.id === id))
      .filter((t): t is MathTool => Boolean(t));
  }, [recentToolIds]);

  // Render specific tool component
  const renderActiveToolComponent = () => {
    if (!selectedToolId) return null;

    switch (selectedToolId) {
      case 'scientific-calc':
      case 'scientific-calculator':
        return <CalculatorTool />;

      // Algebra
      case 'quadratic-solver':
        return <AlgebraTool initialSubTool="quadratic" />;
      case 'linear-equation':
      case 'linear-solver':
        return <AlgebraTool initialSubTool="linear" />;
      case 'simultaneous-equations':
      case 'simultaneous-solver':
        return <AlgebraTool initialSubTool="simultaneous" />;
      case 'polynomial-tools':
      case 'polynomial-roots':
        return <AlgebraTool initialSubTool="polynomial" />;
      case 'inequality-solver':
        return <AlgebraTool initialSubTool="inequality" />;

      // Number Theory & Arithmetic
      case 'fraction-calc':
        return <NumberTheoryTool initialSubTool="fraction" />;
      case 'hcf-lcm':
        return <NumberTheoryTool initialSubTool="hcf-lcm" />;
      case 'prime-factor':
        return <NumberTheoryTool initialSubTool="prime-factor" />;
      case 'percentage-calc':
        return <NumberTheoryTool initialSubTool="percentage" />;
      case 'ratio-proportion':
        return <NumberTheoryTool initialSubTool="ratio" />;
      case 'powers-roots-log':
        return <NumberTheoryTool initialSubTool="logarithm" />;
      case 'unit-conversion':
      case 'unit-converter':
        return <NumberTheoryTool initialSubTool="unit" />;

      // Trigonometry
      case 'trigonometry-tool':
        return <TrigonometryTool initialSubTool="trig-eval" />;
      case 'triangle-solver':
        return <TrigonometryTool initialSubTool="triangle-solver" />;

      // Matrix
      case 'matrix-calculator':
      case 'matrix-det-inv':
        return <MatrixTool />;

      // Statistics
      case 'statistics-summary':
        return <StatisticsTool />;
      case 'frequency-table':
        return <StatisticsTool />;

      // Probability
      case 'probability-comb':
        return <ProbabilityTool />;

      // Calculus
      case 'calculus-derivatives':
        return <CalculusTool initialSubTool="diff" />;
      case 'calculus-integrals':
        return <CalculusTool initialSubTool="def-int" />;
      case 'calculus-limits':
        return <CalculusTool initialSubTool="limit" />;

      // Geometry
      case 'coordinate-geometry':
        return <GeometryTool initialSubTool="coord" />;
      case 'geometry-shapes':
        return <GeometryTool initialSubTool="2d" />;

      // Sequences
      case 'sequences-ap-gp':
        return <SequenceTool />;

      // Graphing
      case 'graph-plotter':
      case 'function-grapher':
        return <GraphingTool />;

      default:
        return <CalculatorTool />;
    }
  };

  return (
    <div id="math-tools-view" className="space-y-6 pb-12">
      {/* 1. Header & Quick Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-mono font-bold text-sm">
              ∑
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Mathematics Computational Tools
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Interactive mathematical engines, solvers, geometry calculators, graphing tools, and step-by-step solutions for educators.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="open-history-btn"
            onClick={() => {
              setHistoryModalTab('history');
              setHistoryModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            type="button"
            id="open-saved-btn"
            onClick={() => {
              setHistoryModalTab('saved');
              setHistoryModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            <span>Saved Solves</span>
          </button>

          {onOpenCalculator && (
            <button
              type="button"
              id="open-floating-calc-btn"
              onClick={onOpenCalculator}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Floating Calculator</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Mode: Active Tool Workbench or Directory */}
      {selectedToolId && activeToolDef ? (
        /* ACTIVE TOOL WORKBENCH */
        <div className="space-y-5">
          {/* Workbench Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                id="back-to-tools-btn"
                onClick={() => setSelectedToolId(null)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Math Tools</span>
              </button>

              <div className="h-4 w-px bg-slate-200 dark:border-slate-800" />

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {activeToolDef.name}
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/50 dark:border-indigo-800/50">
                    {activeToolDef.category}
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  {activeToolDef.shortDescription}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleFavorite(activeToolDef.id)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  favorites.includes(activeToolDef.id)
                    ? 'border-amber-300 bg-amber-50 text-amber-500'
                    : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-amber-500'
                }`}
                title={favorites.includes(activeToolDef.id) ? 'Remove Favorite' : 'Add to Favorites'}
              >
                <Star
                  className={`w-4 h-4 ${
                    favorites.includes(activeToolDef.id) ? 'fill-amber-400' : ''
                  }`}
                />
              </button>

              {/* Sibling tools in same category dropdown */}
              <select
                value={selectedToolId}
                onChange={(e) => handleSelectTool(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-700 dark:text-slate-300 outline-none"
              >
                <optgroup label={`More in ${activeToolDef.category}`}>
                  {ALL_MATH_TOOLS.filter((t) => t.category === activeToolDef.category).map(
                    (sibling) => (
                      <option key={sibling.id} value={sibling.id}>
                        {sibling.name}
                      </option>
                    )
                  )}
                </optgroup>
                <optgroup label="Other Categories">
                  {ALL_MATH_TOOLS.filter((t) => t.category !== activeToolDef.category).map(
                    (other) => (
                      <option key={other.id} value={other.id}>
                        {other.name} ({other.category})
                      </option>
                    )
                  )}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Active Tool Body */}
          <div className="min-h-[460px]">
            {renderActiveToolComponent()}
          </div>
        </div>
      ) : (
        /* TOOL DIRECTORY & GRID VIEW */
        <div className="space-y-6">
          {/* Search & Category Filter Controls */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  id="search-math-tools"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tools by name, formula, or concept (e.g. quadratic, determinant, derivative, triangle)..."
                  className="w-full pl-10 pr-9 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Favorites toggle */}
              <button
                type="button"
                onClick={() => setFavoritesOnly(!favoritesOnly)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  favoritesOnly
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-700 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-amber-400 text-amber-500' : ''}`} />
                <span>Favorites ({favorites.length})</span>
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                All Tools
                <span className="ml-1.5 opacity-80">({ALL_MATH_TOOLS.length})</span>
              </button>

              {MATH_TOOL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Recently Used Bar (if any) */}
          {recentTools.length > 0 && !searchQuery && selectedCategory === 'all' && !favoritesOnly && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Recently Used Tools
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recentTools.slice(0, 6).map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelectTool(tool.id)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap shadow-2xs hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    <span>{tool.name}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing <strong className="text-slate-800 dark:text-slate-200">{filteredTools.length}</strong> mathematical tools
              </span>
            </div>

            {filteredTools.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTools.map((tool) => (
                  <MathToolCard
                    key={tool.id}
                    tool={tool}
                    isFavorite={favorites.includes(tool.id)}
                    onOpenTool={(id) => handleSelectTool(id)}
                    onToggleFavorite={(id) => handleToggleFavorite(id)}
                  />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  No math tools found
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No tools matched your active filters or search terms. Try clearing your search query or switching categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setFavoritesOnly(false);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History and Saved Calculations Modal */}
      <CalculationHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        initialTab={historyModalTab}
        onSelectCalculation={(item: { toolId: string; input: string }) => {
          if (item.toolId) {
            handleSelectTool(item.toolId);
          }
        }}
      />
    </div>
  );
};
