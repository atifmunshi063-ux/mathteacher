/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  StatisticsService,
  StatisticalSummary,
} from '../../../services/math/statisticsService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';
import { formatNumberOutput } from '../../../services/math/expressionEvaluator';

export const StatisticsTool: React.FC = () => {
  const [subTool, setSubTool] = useState<'raw' | 'freq'>('raw');

  // Raw dataset state
  const [rawInput, setRawInput] = useState('12, 15, 18, 20, 20, 22, 25, 28, 30, 35');
  const [summary, setSummary] = useState<StatisticalSummary | null>(null);

  // Frequency table state
  const [freqRows, setFreqRows] = useState<Array<{ value: number; freq: number }>>([
    { value: 10, freq: 2 },
    { value: 20, freq: 5 },
    { value: 30, freq: 8 },
    { value: 40, freq: 4 },
    { value: 50, freq: 1 },
  ]);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleCalculateRaw = () => {
    const data = StatisticsService.parseData(rawInput);
    const { summary: sumData, result: evalRes } = StatisticsService.calculateSummary(data);
    setSummary(sumData);
    setResult(evalRes);
    const desc = `Data (${data.length} items): [${data.slice(0, 6).join(', ')}${data.length > 6 ? '...' : ''}]`;
    setInputDesc(desc);

    if (evalRes.success) {
      MathHistoryService.addHistory({
        toolId: 'statistics-summary',
        toolName: 'Dataset Statistics',
        input: rawInput,
        result: evalRes.result,
        steps: evalRes.steps,
        latex: evalRes.latex,
      });
    }
  };

  const handleCalculateFreq = () => {
    const evalRes = StatisticsService.calculateFrequencyTable(freqRows);
    setResult(evalRes);
    const desc = `Frequency Table (${freqRows.length} classes)`;
    setInputDesc(desc);

    if (evalRes.success) {
      MathHistoryService.addHistory({
        toolId: 'frequency-table',
        toolName: 'Frequency Distribution',
        input: desc,
        result: evalRes.result,
        steps: evalRes.steps,
        latex: evalRes.latex,
      });
    }
  };

  const handleAddFreqRow = () => {
    const last = freqRows[freqRows.length - 1];
    setFreqRows([...freqRows, { value: (last?.value || 0) + 10, freq: 1 }]);
  };

  const handleRemoveFreqRow = (idx: number) => {
    if (freqRows.length <= 1) return;
    setFreqRows(freqRows.filter((_, i) => i !== idx));
  };

  const handleFreqRowChange = (idx: number, field: 'value' | 'freq', val: number) => {
    const copy = [...freqRows];
    copy[idx] = { ...copy[idx], [field]: val };
    setFreqRows(copy);
  };

  return (
    <div id="statistics-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Data Input */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSubTool('raw');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'raw'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Raw Dataset Summary & Dispersion
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('freq');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'freq'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Frequency Distribution Table
          </button>
        </div>

        {/* 1. Raw Dataset */}
        {subTool === 'raw' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dataset Summary & Measure of Dispersion
              </h4>
              <p className="text-xs text-slate-500">
                Paste or type numbers separated by commas, spaces, or newlines.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Data Points
              </label>
              <textarea
                rows={3}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="10, 15, 20, 25, 30, 35, 40..."
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-400 font-medium">Presets:</span>
              <button
                type="button"
                onClick={() => setRawInput('45, 62, 70, 75, 80, 80, 85, 90, 92, 98')}
                className="text-indigo-600 hover:underline"
              >
                Exam Marks
              </button>
              <button
                type="button"
                onClick={() => setRawInput('150, 155, 160, 162, 165, 168, 170, 172, 175')}
                className="text-indigo-600 hover:underline"
              >
                Class Heights (cm)
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="calculate-stats-btn"
                onClick={handleCalculateRaw}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Statistics
              </button>
            </div>

            {/* Comprehensive Metrics Grid if summary exists */}
            {summary && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Detailed Statistical Breakdown
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Count (N)</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {summary.count}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Mean (x̄)</div>
                    <div className="text-sm font-bold font-mono text-indigo-600 dark:text-indigo-400">
                      {formatNumberOutput(summary.mean, 4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Median</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {formatNumberOutput(summary.median, 4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Mode</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {summary.mode.length > 0 ? summary.mode.join(', ') : 'None'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Sample Std Dev (s)</div>
                    <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {formatNumberOutput(summary.sampleStdDev, 4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Pop. Std Dev (σ)</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {formatNumberOutput(summary.populationStdDev, 4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Range (Max - Min)</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {summary.range}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">IQR (Q3 - Q1)</div>
                    <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {formatNumberOutput(summary.iqr, 2)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. Frequency Table */}
        {subTool === 'freq' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Grouped / Discrete Frequency Distribution
                </h4>
                <p className="text-xs text-slate-500">
                  Compute weighted mean x̄ = (∑ fx) / (∑ f) and modal class.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddFreqRow}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-2 text-center w-12">#</th>
                    <th className="p-2">Value / Midpoint (x)</th>
                    <th className="p-2">Frequency (f)</th>
                    <th className="p-2 text-center w-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {freqRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 text-center text-slate-400">{idx + 1}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={row.value}
                          onChange={(e) => handleFreqRowChange(idx, 'value', Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs font-bold rounded border bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={1}
                          value={row.freq}
                          onChange={(e) => handleFreqRowChange(idx, 'freq', Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs font-bold rounded border bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveFreqRow(idx)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculateFreq}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Frequency Mean
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Statistics Analyzer"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'statistics-summary',
                'Statistics Analyzer',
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
