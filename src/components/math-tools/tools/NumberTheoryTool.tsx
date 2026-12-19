/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NumberTheoryService } from '../../../services/math/numberTheoryService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface NumberTheoryToolProps {
  initialSubTool?: 'fraction' | 'hcf-lcm' | 'prime-factor' | 'percentage' | 'ratio' | 'logarithm' | 'unit';
}

export const NumberTheoryTool: React.FC<NumberTheoryToolProps> = ({ initialSubTool = 'fraction' }) => {
  const [subTool, setSubTool] = useState(initialSubTool);

  // Fraction state: (n1/d1) op (n2/d2)
  const [n1, setN1] = useState(2);
  const [d1, setD1] = useState(3);
  const [fracOp, setFracOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(6);

  // HCF / LCM state: multiple numbers
  const [hcfLcmInput, setHcfLcmInput] = useState('24, 36, 60');

  // Prime factor state
  const [primeInput, setPrimeInput] = useState(360);

  // Percentage state:
  const [percP, setPercP] = useState(20);
  const [percTotal, setPercTotal] = useState(500);

  // Percentage change state:
  const [percOld, setPercOld] = useState(150);
  const [percNew, setPercNew] = useState(195);

  // Ratio state: a : b = c : x
  const [ratioA, setRatioA] = useState(2);
  const [ratioB, setRatioB] = useState(5);
  const [ratioC, setRatioC] = useState(10);

  // Log state: log_base(x)
  const [logBase, setLogBase] = useState(2);
  const [logX, setLogX] = useState(8);

  // Unit conversion
  const [unitValue, setUnitValue] = useState(5);
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('m');

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState<string>('');

  const handleCalculateFractions = () => {
    const res = NumberTheoryService.fractionArithmetic(n1, d1, fracOp, n2, d2);
    setResult(res);
    const desc = `(${n1}/${d1}) ${fracOp} (${n2}/${d2})`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'fraction-calc',
        toolName: 'Fraction Calculator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculateHcfLcm = () => {
    const nums = hcfLcmInput
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);
    const res = NumberTheoryService.hcfLcmMultiple(nums);
    setResult(res);
    setInputDesc(`HCF & LCM of [${nums.join(', ')}]`);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'hcf-lcm',
        toolName: 'HCF & LCM',
        input: hcfLcmInput,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handlePrimeFactor = () => {
    const res = NumberTheoryService.primeFactorization(primeInput);
    setResult(res);
    setInputDesc(`Factorization of ${primeInput}`);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'prime-factor',
        toolName: 'Prime Factorization',
        input: `${primeInput}`,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handlePercentageOf = () => {
    const res = NumberTheoryService.percentageOf(percP, percTotal);
    setResult(res);
    const desc = `${percP}% of ${percTotal}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'percentage-calc',
        toolName: 'Percentage Calculator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handlePercentageChange = () => {
    const res = NumberTheoryService.percentageChange(percOld, percNew);
    setResult(res);
    const desc = `Change from ${percOld} to ${percNew}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'percentage-calc',
        toolName: 'Percentage Change',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleSolveRatio = () => {
    const res = NumberTheoryService.solveProportion(ratioA, ratioB, ratioC);
    setResult(res);
    const desc = `${ratioA} : ${ratioB} = ${ratioC} : x`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'ratio-proportion',
        toolName: 'Ratio & Proportion',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculateLog = () => {
    const res = NumberTheoryService.logarithm(logX, logBase);
    setResult(res);
    const desc = `log_${logBase}(${logX})`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'powers-roots-log',
        toolName: 'Logarithm Calculator',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleUnitConvert = () => {
    // Length conversions to meters
    const lengthToMeters: Record<string, number> = {
      m: 1,
      km: 1000,
      cm: 0.01,
      mm: 0.001,
      ft: 0.3048,
      in: 0.0254,
      mile: 1609.344,
    };

    if (lengthToMeters[unitFrom] && lengthToMeters[unitTo]) {
      const inMeters = unitValue * lengthToMeters[unitFrom];
      const converted = inMeters / lengthToMeters[unitTo];
      const desc = `${unitValue} ${unitFrom} to ${unitTo}`;
      const res: EvaluationResult = {
        success: true,
        result: `${unitValue} ${unitFrom} = ${converted} ${unitTo}`,
        numericResult: converted,
        latex: `${unitValue}\\,\\text{${unitFrom}} = ${converted}\\,\\text{${unitTo}}`,
        steps: [
          `Base conversion factor: $1\\,\\text{${unitFrom}} = ${lengthToMeters[unitFrom]}\\,\\text{m}$`,
          `Intermediate in meters: $${unitValue} \\times ${lengthToMeters[unitFrom]} = ${inMeters}\\,\\text{m}$`,
          `Target unit conversion: $\\frac{${inMeters}}{${lengthToMeters[unitTo]}} = ${converted}\\,\\text{${unitTo}}$`,
        ],
      };
      setResult(res);
      setInputDesc(desc);
    }
  };

  return (
    <div id="number-theory-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'fraction', label: 'Fraction Arithmetic' },
            { id: 'hcf-lcm', label: 'HCF & LCM' },
            { id: 'prime-factor', label: 'Prime Factors' },
            { id: 'percentage', label: 'Percentages' },
            { id: 'ratio', label: 'Ratios' },
            { id: 'logarithm', label: 'Logarithms' },
            { id: 'unit', label: 'Units' },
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

        {/* 1. Fraction Tab */}
        {subTool === 'fraction' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Exact Fraction Arithmetic & Simplification
              </h4>
              <p className="text-xs text-slate-500">
                Calculates rational sums, differences, products, and quotients with LCD steps and mixed numbers.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 py-4">
              {/* Fraction 1 */}
              <div className="flex flex-col items-center w-16">
                <input
                  type="number"
                  value={n1}
                  onChange={(e) => setN1(Number(e.target.value))}
                  className="w-full text-center py-1 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <div className="w-full h-0.5 bg-slate-300 dark:bg-slate-700 my-1" />
                <input
                  type="number"
                  value={d1}
                  onChange={(e) => setD1(Number(e.target.value))}
                  className="w-full text-center py-1 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>

              {/* Operator */}
              <select
                value={fracOp}
                onChange={(e) => setFracOp(e.target.value as any)}
                className="px-3 py-2 text-base font-bold rounded-lg border bg-white dark:bg-slate-800 text-indigo-600"
              >
                <option value="+">+</option>
                <option value="-">−</option>
                <option value="*">×</option>
                <option value="/">÷</option>
              </select>

              {/* Fraction 2 */}
              <div className="flex flex-col items-center w-16">
                <input
                  type="number"
                  value={n2}
                  onChange={(e) => setN2(Number(e.target.value))}
                  className="w-full text-center py-1 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <div className="w-full h-0.5 bg-slate-300 dark:bg-slate-700 my-1" />
                <input
                  type="number"
                  value={d2}
                  onChange={(e) => setD2(Number(e.target.value))}
                  className="w-full text-center py-1 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="calculate-fraction-btn"
                onClick={handleCalculateFractions}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Fraction
              </button>
            </div>
          </div>
        )}

        {/* 2. HCF & LCM Tab */}
        {subTool === 'hcf-lcm' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Highest Common Factor (GCD) & Least Common Multiple (LCM)
              </h4>
              <p className="text-xs text-slate-500">
                Supports multiple integers separated by commas (e.g. 24, 36, 60).
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Integers (comma or space separated)
              </label>
              <input
                type="text"
                value={hcfLcmInput}
                onChange={(e) => setHcfLcmInput(e.target.value)}
                placeholder="e.g. 24, 36, 60"
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculateHcfLcm}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Find HCF & LCM
              </button>
            </div>
          </div>
        )}

        {/* 3. Prime Factorization Tab */}
        {subTool === 'prime-factor' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Prime Factorization & Factor Decomposition
              </h4>
              <p className="text-xs text-slate-500">
                Decomposes any positive integer into canonical prime exponential product (p1^e1 × p2^e2...).
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Integer n (up to 1,000,000,000)
              </label>
              <input
                type="number"
                value={primeInput}
                onChange={(e) => setPrimeInput(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handlePrimeFactor}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Factorize Number
              </button>
            </div>
          </div>
        )}

        {/* 4. Percentage Tab */}
        {subTool === 'percentage' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Percentage Calculations & % Change
              </h4>
              <p className="text-xs text-slate-500">
                Standard percentage of value and percentage increase/decrease.
              </p>
            </div>

            {/* Part 1: X% of Y */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Calculate Percentage of Value
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={percP}
                  onChange={(e) => setPercP(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <span className="text-xs font-bold">% of</span>
                <input
                  type="number"
                  value={percTotal}
                  onChange={(e) => setPercTotal(Number(e.target.value))}
                  className="w-24 px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <button
                  type="button"
                  onClick={handlePercentageOf}
                  className="ml-auto px-4 py-1.5 text-xs font-semibold rounded bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Calculate
                </button>
              </div>
            </div>

            {/* Part 2: Percentage Increase / Decrease */}
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Percentage Change (Increase / Decrease)
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">From</span>
                <input
                  type="number"
                  value={percOld}
                  onChange={(e) => setPercOld(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <span className="text-xs text-slate-500">To</span>
                <input
                  type="number"
                  value={percNew}
                  onChange={(e) => setPercNew(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
                <button
                  type="button"
                  onClick={handlePercentageChange}
                  className="ml-auto px-4 py-1.5 text-xs font-semibold rounded bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Calculate Change
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Ratio Tab */}
        {subTool === 'ratio' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ratio & Proportion (a : b = c : x)
              </h4>
              <p className="text-xs text-slate-500">
                Solve for missing proportional term using cross-multiplication.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 py-3 text-sm font-mono font-bold">
              <input
                type="number"
                value={ratioA}
                onChange={(e) => setRatioA(Number(e.target.value))}
                className="w-16 px-2.5 py-1.5 text-center rounded border bg-slate-50 dark:bg-slate-850"
              />
              <span>:</span>
              <input
                type="number"
                value={ratioB}
                onChange={(e) => setRatioB(Number(e.target.value))}
                className="w-16 px-2.5 py-1.5 text-center rounded border bg-slate-50 dark:bg-slate-850"
              />
              <span className="mx-2 font-sans font-bold text-slate-400">=</span>
              <input
                type="number"
                value={ratioC}
                onChange={(e) => setRatioC(Number(e.target.value))}
                className="w-16 px-2.5 py-1.5 text-center rounded border bg-slate-50 dark:bg-slate-850"
              />
              <span>:</span>
              <div className="w-16 py-1.5 text-center rounded border border-dashed border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
                x
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSolveRatio}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve for x
              </button>
            </div>
          </div>
        )}

        {/* 6. Logarithm Tab */}
        {subTool === 'logarithm' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Logarithm with Arbitrary Base
              </h4>
              <p className="text-xs text-slate-500">
                Evaluates log_b(x) = ln(x) / ln(b) with change-of-base derivation.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Base b</label>
                <input
                  type="number"
                  value={logBase}
                  onChange={(e) => setLogBase(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Argument x</label>
                <input
                  type="number"
                  value={logX}
                  onChange={(e) => setLogX(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculateLog}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Calculate Logarithm
              </button>
            </div>
          </div>
        )}

        {/* 7. Unit Converter Tab */}
        {subTool === 'unit' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Length & Metric Unit Converter
              </h4>
              <p className="text-xs text-slate-500">
                Quick conversion between metric and imperial dimensions.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Value</label>
                <input
                  type="number"
                  value={unitValue}
                  onChange={(e) => setUnitValue(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">From</label>
                <select
                  value={unitFrom}
                  onChange={(e) => setUnitFrom(e.target.value)}
                  className="w-full px-2 py-2 text-xs rounded border bg-white dark:bg-slate-800"
                >
                  <option value="km">Kilometers (km)</option>
                  <option value="m">Meters (m)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="mm">Millimeters (mm)</option>
                  <option value="ft">Feet (ft)</option>
                  <option value="in">Inches (in)</option>
                  <option value="mile">Miles</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">To</label>
                <select
                  value={unitTo}
                  onChange={(e) => setUnitTo(e.target.value)}
                  className="w-full px-2 py-2 text-xs rounded border bg-white dark:bg-slate-800"
                >
                  <option value="m">Meters (m)</option>
                  <option value="km">Kilometers (km)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="mm">Millimeters (mm)</option>
                  <option value="ft">Feet (ft)</option>
                  <option value="in">Inches (in)</option>
                  <option value="mile">Miles</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleUnitConvert}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Convert Unit
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Number Theory & Arithmetic"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'number-theory',
                'Number Theory & Arithmetic',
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
