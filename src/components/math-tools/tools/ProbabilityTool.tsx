/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ProbabilityService } from '../../../services/math/probabilityService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

export const ProbabilityTool: React.FC = () => {
  const [subTool, setSubTool] = useState<'perm-comb' | 'basic' | 'binomial'>('perm-comb');

  // Perm / Comb state
  const [nVal, setNVal] = useState<number>(5);
  const [rVal, setRVal] = useState<number>(2);

  // Basic prob state
  const [favVal, setFavVal] = useState<number>(3);
  const [totalVal, setTotalVal] = useState<number>(10);

  // Binomial state
  const [binN, setBinN] = useState<number>(10);
  const [binK, setBinK] = useState<number>(3);
  const [binP, setBinP] = useState<number>(0.5);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handlePermutation = () => {
    const res = ProbabilityService.permutation(nVal, rVal);
    setResult(res);
    const desc = `nPr: n = ${nVal}, r = ${rVal}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'probability-comb',
        toolName: 'Permutations (nPr)',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCombination = () => {
    const res = ProbabilityService.combination(nVal, rVal);
    setResult(res);
    const desc = `nCr: n = ${nVal}, r = ${rVal}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'probability-comb',
        toolName: 'Combinations (nCr)',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleBasicProb = () => {
    const res = ProbabilityService.basicProbability(favVal, totalVal);
    setResult(res);
    const desc = `P(A): Favorable = ${favVal}, Total = ${totalVal}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'probability-comb',
        toolName: 'Probability Calculator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleBinomial = () => {
    const res = ProbabilityService.binomialProbability(binN, binK, binP);
    setResult(res);
    const desc = `Binomial: n = ${binN}, k = ${binK}, p = ${binP}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'probability-comb',
        toolName: 'Binomial Probability',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  return (
    <div id="probability-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSubTool('perm-comb');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'perm-comb'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Permutations & Combinations (nPr / nCr)
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('basic');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'basic'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Basic Probability & Complement
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('binomial');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'binomial'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Binomial Probability P(X=k)
          </button>
        </div>

        {/* 1. Permutations & Combinations */}
        {subTool === 'perm-comb' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Permutations nPr and Combinations nCr
              </h4>
              <p className="text-xs text-slate-500">
                Calculates arrangements (order matters) and selections (order does not matter).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Total Items (n)
                </label>
                <input
                  type="number"
                  min={0}
                  value={nVal}
                  onChange={(e) => setNVal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Selected Items (r)
                </label>
                <input
                  type="number"
                  min={0}
                  value={rVal}
                  onChange={(e) => setRVal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={handlePermutation}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 cursor-pointer"
              >
                Compute Permutation (nPr)
              </button>
              <button
                type="button"
                id="calculate-comb-btn"
                onClick={handleCombination}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Combination (nCr)
              </button>
            </div>
          </div>
        )}

        {/* 2. Basic Probability */}
        {subTool === 'basic' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Single Event Probability & Complement
              </h4>
              <p className="text-xs text-slate-500">
                P(A) = n(E) / n(S) with complement rule P(A&apos;) = 1 - P(A).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Favorable Outcomes n(E)
                </label>
                <input
                  type="number"
                  min={0}
                  value={favVal}
                  onChange={(e) => setFavVal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Total Outcomes n(S)
                </label>
                <input
                  type="number"
                  min={1}
                  value={totalVal}
                  onChange={(e) => setTotalVal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleBasicProb}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Probability
              </button>
            </div>
          </div>
        )}

        {/* 3. Binomial Distribution */}
        {subTool === 'binomial' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Binomial Probability Distribution
              </h4>
              <p className="text-xs text-slate-500">
                Probability of exactly k successes in n independent Bernoulli trials: P(X = k) = C(n,k) * p^k * (1-p)^(n-k).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Trials (n)</label>
                <input
                  type="number"
                  min={0}
                  value={binN}
                  onChange={(e) => setBinN(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Successes (k)</label>
                <input
                  type="number"
                  min={0}
                  value={binK}
                  onChange={(e) => setBinK(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Success Prob (p)</label>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={binP}
                  onChange={(e) => setBinP(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleBinomial}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Binomial P(X=k)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Probability & Combinatorics"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'probability-comb',
                'Probability & Combinatorics',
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
