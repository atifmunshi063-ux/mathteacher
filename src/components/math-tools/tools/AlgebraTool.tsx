/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlgebraService } from '../../../services/math/algebraService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface AlgebraToolProps {
  initialSubTool?: 'quadratic' | 'linear' | 'simultaneous' | 'polynomial' | 'inequality';
}

export const AlgebraTool: React.FC<AlgebraToolProps> = ({ initialSubTool = 'quadratic' }) => {
  const [subTool, setSubTool] = useState(initialSubTool);

  // Quadratic State: ax^2 + bx + c = 0
  const [quadA, setQuadA] = useState<number>(1);
  const [quadB, setQuadB] = useState<number>(-5);
  const [quadC, setQuadC] = useState<number>(6);

  // Linear State: ax + b = c
  const [linA, setLinA] = useState<number>(3);
  const [linB, setLinB] = useState<number>(7);
  const [linC, setLinC] = useState<number>(22);

  // Simultaneous State: a1 x + b1 y = c1, a2 x + b2 y = c2
  const [simA1, setSimA1] = useState<number>(2);
  const [simB1, setSimB1] = useState<number>(3);
  const [simC1, setSimC1] = useState<number>(13);
  const [simA2, setSimA2] = useState<number>(1);
  const [simB2, setSimB2] = useState<number>(-1);
  const [simC2, setSimC2] = useState<number>(1);

  // Polynomial Expansion State: (x + p)(x + q)
  const [polyP, setPolyP] = useState<number>(2);
  const [polyQ, setPolyQ] = useState<number>(3);

  // Binomial State: (a + b)^n
  const [binN, setBinN] = useState<number>(3);

  // Inequality State: ax + b [op] c
  const [ineqA, setIneqA] = useState<number>(2);
  const [ineqB, setIneqB] = useState<number>(-4);
  const [ineqOp, setIneqOp] = useState<'>' | '>=' | '<' | '<='>('>=');
  const [ineqC, setIneqC] = useState<number>(6);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState<string>('');

  const handleSolveQuadratic = () => {
    const res = AlgebraService.solveQuadratic(quadA, quadB, quadC);
    setResult(res);
    const desc = `${quadA}x² + (${quadB})x + (${quadC}) = 0`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'quadratic-solver',
        toolName: 'Quadratic Equation Solver',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleSolveLinear = () => {
    const res = AlgebraService.solveLinear(linA, linB, linC);
    setResult(res);
    const desc = `${linA}x + (${linB}) = ${linC}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'linear-equation',
        toolName: 'Linear Equation Solver',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleSolveSimultaneous = () => {
    const res = AlgebraService.solveSimultaneous2x2(simA1, simB1, simC1, simA2, simB2, simC2);
    setResult(res);
    const desc = `${simA1}x + ${simB1}y = ${simC1} & ${simA2}x + ${simB2}y = ${simC2}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'simultaneous-equations',
        toolName: 'Simultaneous Equations',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleExpandFoil = () => {
    const res = AlgebraService.expandFoil(polyP, polyQ);
    setResult(res);
    const desc = `(x ${polyP >= 0 ? `+ ${polyP}` : `- ${Math.abs(polyP)}`})(x ${polyQ >= 0 ? `+ ${polyQ}` : `- ${Math.abs(polyQ)}`})`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'polynomial-tools',
        toolName: 'Polynomial Expansion',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleBinomialExpand = () => {
    const res = AlgebraService.expandBinomialPower(binN);
    setResult(res);
    const desc = `(a + b)^${binN}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'polynomial-tools',
        toolName: 'Binomial Expansion',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleSolveInequality = () => {
    const res = AlgebraService.solveLinearInequality(ineqA, ineqB, ineqOp, ineqC);
    setResult(res);
    const desc = `${ineqA}x + (${ineqB}) ${ineqOp} ${ineqC}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'inequality-solver',
        toolName: 'Inequality Solver',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  return (
    <div id="algebra-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'quadratic', label: 'Quadratic (ax²+bx+c=0)' },
            { id: 'linear', label: 'Linear (ax+b=c)' },
            { id: 'simultaneous', label: 'Simultaneous (2x2)' },
            { id: 'polynomial', label: 'FOIL & Binomial' },
            { id: 'inequality', label: 'Inequality Solver' },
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

        {/* 1. Quadratic Tab */}
        {subTool === 'quadratic' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Quadratic Equation Solver
              </h4>
              <p className="text-xs text-slate-500">
                Solves $ax^2 + bx + c = 0$ with discriminant analysis, real or complex roots, and parabola vertex.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Coefficient a (x²)
                </label>
                <input
                  type="number"
                  value={quadA}
                  onChange={(e) => setQuadA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Coefficient b (x)
                </label>
                <input
                  type="number"
                  value={quadB}
                  onChange={(e) => setQuadB(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Constant c
                </label>
                <input
                  type="number"
                  value={quadC}
                  onChange={(e) => setQuadC(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuadA(1);
                    setQuadB(-5);
                    setQuadC(6);
                  }}
                  className="text-xs text-indigo-600 hover:underline"
                >
                  Preset: x² - 5x + 6 = 0
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuadA(1);
                    setQuadB(2);
                    setQuadC(5);
                  }}
                  className="text-xs text-indigo-600 hover:underline"
                >
                  Complex: x² + 2x + 5 = 0
                </button>
              </div>

              <button
                type="button"
                id="solve-quadratic-btn"
                onClick={handleSolveQuadratic}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve Quadratic
              </button>
            </div>
          </div>
        )}

        {/* 2. Linear Tab */}
        {subTool === 'linear' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Linear Equation Solver ($ax + b = c$)
              </h4>
              <p className="text-xs text-slate-500">
                Step-by-step algebraic isolation and solution of single unknown $x$.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Coefficient a
                </label>
                <input
                  type="number"
                  value={linA}
                  onChange={(e) => setLinA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Offset b
                </label>
                <input
                  type="number"
                  value={linB}
                  onChange={(e) => setLinB(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Equals c
                </label>
                <input
                  type="number"
                  value={linC}
                  onChange={(e) => setLinC(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSolveLinear}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve Linear Equation
              </button>
            </div>
          </div>
        )}

        {/* 3. Simultaneous Tab */}
        {subTool === 'simultaneous' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Simultaneous Equations Solver (2 Variables)
              </h4>
              <p className="text-xs text-slate-500">
                Solves $a_1x + b_1y = c_1$ and $a_2x + b_2y = c_2$ using Cramer&apos;s determinant rule.
              </p>
            </div>

            {/* Equation 1 */}
            <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-lg space-y-2">
              <span className="text-[11px] font-bold text-slate-400">Equation 1:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={simA1}
                  onChange={(e) => setSimA1(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
                <span className="text-xs font-bold">x +</span>
                <input
                  type="number"
                  value={simB1}
                  onChange={(e) => setSimB1(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
                <span className="text-xs font-bold">y =</span>
                <input
                  type="number"
                  value={simC1}
                  onChange={(e) => setSimC1(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Equation 2 */}
            <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-lg space-y-2">
              <span className="text-[11px] font-bold text-slate-400">Equation 2:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={simA2}
                  onChange={(e) => setSimA2(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
                <span className="text-xs font-bold">x +</span>
                <input
                  type="number"
                  value={simB2}
                  onChange={(e) => setSimB2(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
                <span className="text-xs font-bold">y =</span>
                <input
                  type="number"
                  value={simC2}
                  onChange={(e) => setSimC2(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSolveSimultaneous}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve System (Cramer&apos;s Rule)
              </button>
            </div>
          </div>
        )}

        {/* 4. Polynomial & FOIL Tab */}
        {subTool === 'polynomial' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Polynomial FOIL & Binomial Expansion
              </h4>
              <p className="text-xs text-slate-500">
                Expand products of linear factors $(x+p)(x+q)$ or $(a+b)^n$.
              </p>
            </div>

            {/* FOIL Section */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                FOIL Method: $(x + p)(x + q)$
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500">Value p</label>
                  <input
                    type="number"
                    value={polyP}
                    onChange={(e) => setPolyP(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500">Value q</label>
                  <input
                    type="number"
                    value={polyQ}
                    onChange={(e) => setPolyQ(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleExpandFoil}
                className="w-full py-1.5 text-xs font-semibold rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 hover:bg-indigo-100"
              >
                Expand via FOIL
              </button>
            </div>

            {/* Binomial Theorem Section */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Binomial Theorem: $(a + b)^n$
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Power n (0 to 12)</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={binN}
                  onChange={(e) => setBinN(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <button
                type="button"
                onClick={handleBinomialExpand}
                className="w-full py-1.5 text-xs font-semibold rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 hover:bg-indigo-100"
              >
                Expand via Binomial Theorem
              </button>
            </div>
          </div>
        )}

        {/* 5. Inequality Solver */}
        {subTool === 'inequality' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Linear Inequality Solver
              </h4>
              <p className="text-xs text-slate-500">
                Solves ax + b [op] c with automatic sign reversal when divided by negative a.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">a (x)</label>
                <input
                  type="number"
                  value={ineqA}
                  onChange={(e) => setIneqA(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">+ b</label>
                <input
                  type="number"
                  value={ineqB}
                  onChange={(e) => setIneqB(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Operator</label>
                <select
                  value={ineqOp}
                  onChange={(e) => setIneqOp(e.target.value as any)}
                  className="w-full px-2 py-1.5 text-xs rounded border bg-white dark:bg-slate-800"
                >
                  <option value=">">&gt;</option>
                  <option value=">=">&ge;</option>
                  <option value="<">&lt;</option>
                  <option value="<=">&le;</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">c</label>
                <input
                  type="number"
                  value={ineqC}
                  onChange={(e) => setIneqC(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSolveInequality}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve Inequality
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Algebra Solver"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'algebra-solver',
                'Algebra Solver',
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
