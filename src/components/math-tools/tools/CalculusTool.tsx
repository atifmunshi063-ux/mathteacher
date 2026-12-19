/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CalculusService } from '../../../services/math/calculusService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface CalculusToolProps {
  initialSubTool?: 'diff' | 'indef-int' | 'def-int' | 'limit';
}

export const CalculusTool: React.FC<CalculusToolProps> = ({ initialSubTool = 'diff' }) => {
  const [subTool, setSubTool] = useState<'diff' | 'indef-int' | 'def-int' | 'limit'>(initialSubTool);

  // Derivative state
  const [diffExpr, setDiffExpr] = useState('x^3 - 4x^2 + 7x - 5');

  // Indefinite Integral state
  const [indefExpr, setIndefExpr] = useState('3x^2 + 2x + 4');

  // Definite Integral state
  const [defExpr, setDefExpr] = useState('2x');
  const [limitA, setLimitA] = useState(0);
  const [limitB, setLimitB] = useState(3);

  // Limit state
  const [limExpr, setLimExpr] = useState('x^2 - 4');
  const [limC, setLimC] = useState(2);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleDifferentiate = () => {
    const res = CalculusService.differentiate(diffExpr);
    setResult(res);
    const desc = `d/dx [${diffExpr}]`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'calculus-derivatives',
        toolName: 'Derivative Calculator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleIndefiniteIntegral = () => {
    const res = CalculusService.integrate(indefExpr);
    setResult(res);
    const desc = `∫ (${indefExpr}) dx`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'calculus-integrals',
        toolName: 'Indefinite Integral',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleDefiniteIntegral = () => {
    const res = CalculusService.definiteIntegral(defExpr, limitA, limitB);
    setResult(res);
    const desc = `∫[${limitA} to ${limitB}] (${defExpr}) dx`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'calculus-integrals',
        toolName: 'Definite Integral',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleLimit = () => {
    const res = CalculusService.evaluateLimit(limExpr, limC);
    setResult(res);
    const desc = `lim(x→${limC}) [${limExpr}]`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'calculus-limits',
        toolName: 'Limit Evaluator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  return (
    <div id="calculus-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'diff', label: 'Symbolic Derivative (d/dx)' },
            { id: 'indef-int', label: 'Indefinite Integral (∫ f(x)dx)' },
            { id: 'def-int', label: 'Definite Area Integral (∫ₐᵇ)' },
            { id: 'limit', label: 'Limit (lim x→c)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTool(tab.id as any);
                setResult(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTool === tab.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 1. Derivative */}
        {subTool === 'diff' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Symbolic Derivative Calculator (d/dx)
              </h4>
              <p className="text-xs text-slate-500">
                Power rule term-by-term derivative and standard functions (polynomials, sin, cos, e^x, ln).
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Expression in x (f(x))
              </label>
              <input
                type="text"
                value={diffExpr}
                onChange={(e) => setDiffExpr(e.target.value)}
                placeholder="e.g. x^3 - 4x^2 + 7x - 5"
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Presets:</span>
              <button
                type="button"
                onClick={() => setDiffExpr('3x^4 - 2x^2 + 5x - 8')}
                className="text-indigo-600 hover:underline"
              >
                Polynomial
              </button>
              <button
                type="button"
                onClick={() => setDiffExpr('sin(x)')}
                className="text-indigo-600 hover:underline"
              >
                sin(x)
              </button>
              <button
                type="button"
                onClick={() => setDiffExpr('e^x')}
                className="text-indigo-600 hover:underline"
              >
                e^x
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="calculate-diff-btn"
                onClick={handleDifferentiate}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Differentiate Expression
              </button>
            </div>
          </div>
        )}

        {/* 2. Indefinite Integral */}
        {subTool === 'indef-int' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Indefinite Integral & Antiderivative ∫ f(x) dx
              </h4>
              <p className="text-xs text-slate-500">
                Reverse power rule: ∫ ax^n dx = [a / (n+1)] x^(n+1) + C.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Integrand f(x)
              </label>
              <input
                type="text"
                value={indefExpr}
                onChange={(e) => setIndefExpr(e.target.value)}
                placeholder="e.g. 3x^2 + 2x + 4"
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleIndefiniteIntegral}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Integrate Function
              </button>
            </div>
          </div>
        )}

        {/* 3. Definite Integral */}
        {subTool === 'def-int' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Definite Integral Area ∫ f(x) dx
              </h4>
              <p className="text-xs text-slate-500">
                High-precision numerical integration via Simpson’s 1/3 Rule (N = 1000).
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Function f(x)
              </label>
              <input
                type="text"
                value={defExpr}
                onChange={(e) => setDefExpr(e.target.value)}
                placeholder="e.g. x^2 or sin(x)"
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Lower Limit (a)</label>
                <input
                  type="number"
                  value={limitA}
                  onChange={(e) => setLimitA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Upper Limit (b)</label>
                <input
                  type="number"
                  value={limitB}
                  onChange={(e) => setLimitB(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleDefiniteIntegral}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Evaluate Definite Integral
              </button>
            </div>
          </div>
        )}

        {/* 4. Limit Evaluator */}
        {subTool === 'limit' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Limit Evaluator lim(x → c) f(x)
              </h4>
              <p className="text-xs text-slate-500">
                Tests direct substitution and left/right limits as x approaches c.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Function f(x)</label>
                <input
                  type="text"
                  value={limExpr}
                  onChange={(e) => setLimExpr(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Approaching (c)</label>
                <input
                  type="number"
                  value={limC}
                  onChange={(e) => setLimC(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleLimit}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Limit
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Calculus Tool"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'calculus-tool',
                'Calculus Tool',
                inputDesc,
                result.result,
                result.steps,
                result.latex
              );
            }
          }}
        />
      </div>
    </div>
  );
};
