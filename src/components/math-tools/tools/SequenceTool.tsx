/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SequenceService } from '../../../services/math/sequenceService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

export const SequenceTool: React.FC = () => {
  const [subTool, setSubTool] = useState<'ap' | 'gp'>('ap');

  // AP State
  const [apA, setApA] = useState<number>(3);
  const [apD, setApD] = useState<number>(2);
  const [apN, setApN] = useState<number>(10);

  // GP State
  const [gpA, setGpA] = useState<number>(2);
  const [gpR, setGpR] = useState<number>(3);
  const [gpN, setGpN] = useState<number>(6);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleCalculateAP = () => {
    const res = SequenceService.calculateAP(apA, apD, apN);
    setResult(res);
    const desc = `AP: a = ${apA}, d = ${apD}, n = ${apN}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'sequences-ap-gp',
        toolName: 'Arithmetic Progression (AP)',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculateGP = () => {
    const res = SequenceService.calculateGP(gpA, gpR, gpN);
    setResult(res);
    const desc = `GP: a = ${gpA}, r = ${gpR}, n = ${gpN}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'sequences-ap-gp',
        toolName: 'Geometric Progression (GP)',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  return (
    <div id="sequence-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSubTool('ap');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'ap'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Arithmetic Progression (AP)
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('gp');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'gp'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Geometric Progression (GP)
          </button>
        </div>

        {/* 1. Arithmetic Progression */}
        {subTool === 'ap' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Arithmetic Progression (Tn and Sn)
              </h4>
              <p className="text-xs text-slate-500">
                Tn = a + (n - 1)d and Sn = (n/2)[2a + (n - 1)d].
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">First Term (a)</label>
                <input
                  type="number"
                  value={apA}
                  onChange={(e) => setApA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Difference (d)</label>
                <input
                  type="number"
                  value={apD}
                  onChange={(e) => setApD(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Term Number (n)</label>
                <input
                  type="number"
                  min={1}
                  value={apN}
                  onChange={(e) => setApN(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="calculate-ap-btn"
                onClick={handleCalculateAP}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute AP Terms & Sum
              </button>
            </div>
          </div>
        )}

        {/* 2. Geometric Progression */}
        {subTool === 'gp' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Geometric Progression (Tn, Sn and S_inf)
              </h4>
              <p className="text-xs text-slate-500">
                Tn = a * r^(n-1) and Sn = a(r^n - 1)/(r - 1).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">First Term (a)</label>
                <input
                  type="number"
                  value={gpA}
                  onChange={(e) => setGpA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Common Ratio (r)</label>
                <input
                  type="number"
                  step="any"
                  value={gpR}
                  onChange={(e) => setGpR(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Term Number (n)</label>
                <input
                  type="number"
                  min={1}
                  value={gpN}
                  onChange={(e) => setGpN(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="calculate-gp-btn"
                onClick={handleCalculateGP}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute GP Terms & Sum
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Sequences & Series"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'sequences-ap-gp',
                'Sequences & Series',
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
