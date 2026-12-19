/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Calculator,
  Binary,
  LineChart,
  Grid3X3,
} from 'lucide-react';
import { MathWatermark } from '../common/MathWatermark';

interface MathQuickPanelProps {
  onOpenCalculator: () => void;
  onOpenTool: (toolName: string, desc: string) => void;
}

export const MathQuickPanel: React.FC<MathQuickPanelProps> = ({
  onOpenCalculator,
  onOpenTool,
}) => {
  return (
    <div
      id="math-quick-panel"
      className="relative group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xs hover:shadow-xs transition-all duration-200 space-y-4 overflow-hidden"
    >
      <MathWatermark symbol="∫" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-mono font-bold text-xs">
            ∫
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Quick Math Tools
            </h3>
            <p className="text-[11px] text-slate-400">
              Interactive calculators & problem solvers
            </p>
          </div>
        </div>

        <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/70 dark:bg-indigo-950/40 px-2.5 py-0.5 rounded-full border border-indigo-200/50 dark:border-indigo-800/50">
          Tools
        </span>
      </div>

      {/* Quick Math Tool Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          id="btn-quick-calc"
          onClick={onOpenCalculator}
          className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition-all group cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </div>
          <span className="truncate">Calculator</span>
        </button>

        <button
          id="btn-quick-solver"
          onClick={() =>
            onOpenTool('Equation Solver', 'Polynomial and linear system step-by-step solver module.')
          }
          className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition-all group cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Binary className="w-4 h-4" />
          </div>
          <span className="truncate">Equation Solver</span>
        </button>

        <button
          id="btn-quick-graph"
          onClick={() =>
            onOpenTool('Function Grapher', '2D Cartesian plot viewer for polynomial, exponential, and trig functions.')
          }
          className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition-all group cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <LineChart className="w-4 h-4" />
          </div>
          <span className="truncate">Graph Plotter</span>
        </button>

        <button
          id="btn-quick-matrix"
          onClick={() =>
            onOpenTool('Matrix Determinant Tool', 'Matrix row reduction, eigenvalues, and determinant calculator.')
          }
          className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-semibold transition-all group cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Grid3X3 className="w-4 h-4" />
          </div>
          <span className="truncate">Matrix Tool</span>
        </button>
      </div>
    </div>
  );
};
