/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { defaultEvaluator, formatNumberOutput } from '../../../services/math/expressionEvaluator';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface TrigonometryToolProps {
  initialSubTool?: 'trig-eval' | 'triangle-solver';
}

export const TrigonometryTool: React.FC<TrigonometryToolProps> = ({ initialSubTool = 'trig-eval' }) => {
  const [subTool, setSubTool] = useState(initialSubTool);

  // Trig eval state
  const [funcName, setFuncName] = useState('sin');
  const [angleVal, setAngleVal] = useState(30);
  const [angleUnit, setAngleUnit] = useState<'deg' | 'rad'>('deg');

  // Triangle solver state
  const [sideA, setSideA] = useState(3);
  const [sideB, setSideB] = useState(4);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleEvaluateTrig = () => {
    let rad = angleVal;
    if (angleUnit === 'deg') {
      rad = (angleVal * Math.PI) / 180;
    }

    let val = 0;
    let funcSymbol = funcName;
    const steps: string[] = [];

    switch (funcName) {
      case 'sin':
        val = Math.sin(rad);
        break;
      case 'cos':
        val = Math.cos(rad);
        break;
      case 'tan':
        if (angleUnit === 'deg' && Math.abs(angleVal % 180) === 90) {
          setResult({ success: false, result: 'Undefined', error: `tan(${angleVal}°) is undefined (vertical asymptote)` });
          return;
        }
        val = Math.tan(rad);
        break;
      case 'sec':
        val = 1 / Math.cos(rad);
        break;
      case 'csc':
        val = 1 / Math.sin(rad);
        break;
      case 'cot':
        val = 1 / Math.tan(rad);
        break;
      case 'asin':
        if (angleVal < -1 || angleVal > 1) {
          setResult({ success: false, result: '', error: 'asin domain is [-1, 1]' });
          return;
        }
        val = Math.asin(angleVal);
        if (angleUnit === 'deg') val = (val * 180) / Math.PI;
        break;
      case 'acos':
        if (angleVal < -1 || angleVal > 1) {
          setResult({ success: false, result: '', error: 'acos domain is [-1, 1]' });
          return;
        }
        val = Math.acos(angleVal);
        if (angleUnit === 'deg') val = (val * 180) / Math.PI;
        break;
      case 'atan':
        val = Math.atan(angleVal);
        if (angleUnit === 'deg') val = (val * 180) / Math.PI;
        break;
    }

    const formatted = formatNumberOutput(val, 6);
    const unitSymbol = angleUnit === 'deg' ? '^\\circ' : '\\,\\text{rad}';
    const isArc = funcName.startsWith('a');

    steps.push(`Function: $${funcSymbol}(\\theta)$`);
    if (angleUnit === 'deg' && !isArc) {
      steps.push(`Converted to radians: $\\theta = ${angleVal}^\\circ \\times \\frac{\\pi}{180^\\circ} = ${formatNumberOutput(rad, 4)}\\,\\text{rad}$`);
    }
    steps.push(`Evaluated value: $${formatted}$`);

    const latex = isArc
      ? `\\${funcSymbol}(${angleVal}) = ${formatted}${unitSymbol}`
      : `\\${funcSymbol}(${angleVal}${unitSymbol}) = ${formatted}`;

    const res: EvaluationResult = {
      success: true,
      result: `${funcName}(${angleVal}${angleUnit === 'deg' ? '°' : ' rad'}) = ${formatted}`,
      numericResult: val,
      latex,
      steps,
    };

    setResult(res);
    const desc = `${funcName}(${angleVal}${angleUnit === 'deg' ? '°' : ' rad'})`;
    setInputDesc(desc);

    MathHistoryService.addHistory({
      toolId: 'trigonometry-tool',
      toolName: 'Trigonometry Calculator',
      input: desc,
      result: res.result,
      steps: res.steps,
      latex: res.latex,
    });
  };

  const handleSolveTriangle = () => {
    if (sideA <= 0 || sideB <= 0) {
      setResult({ success: false, result: '', error: 'Triangle legs must be positive numbers.' });
      return;
    }

    const c = Math.sqrt(sideA * sideA + sideB * sideB);
    const area = 0.5 * sideA * sideB;
    const perimeter = sideA + sideB + c;
    const angleADeg = (Math.atan(sideA / sideB) * 180) / Math.PI;
    const angleBDeg = 90 - angleADeg;

    const steps = [
      `Right triangle with perpendicular legs $a = ${sideA}$ and $b = ${sideB}$`,
      `Pythagorean Theorem: $c^2 = a^2 + b^2 = (${sideA})^2 + (${sideB})^2 = ${sideA * sideA + sideB * sideB}$`,
      `Hypotenuse: $c = \\sqrt{${sideA * sideA + sideB * sideB}} = ${formatNumberOutput(c, 4)}$`,
      `Area: $A = \\frac{1}{2} a b = 0.5 \\times ${sideA} \\times ${sideB} = ${area}$`,
      `Perimeter: $P = a + b + c = ${sideA} + ${sideB} + ${formatNumberOutput(c, 3)} = ${formatNumberOutput(perimeter, 4)}$`,
      `Angle A: $\\tan(A) = \\frac{a}{b} = \\frac{${sideA}}{${sideB}} \\implies A \\approx ${formatNumberOutput(angleADeg, 2)}^\\circ$`,
      `Angle B: $90^\\circ - A \\approx ${formatNumberOutput(angleBDeg, 2)}^\\circ$`,
    ];

    const res: EvaluationResult = {
      success: true,
      result: `Hypotenuse c = ${formatNumberOutput(c, 4)}, Area = ${area}, Perimeter = ${formatNumberOutput(perimeter, 3)}`,
      numericResult: c,
      latex: `c = ${formatNumberOutput(c, 4)},\\quad \\text{Area} = ${area},\\quad \\angle A = ${formatNumberOutput(angleADeg, 2)}^\\circ`,
      steps,
    };

    setResult(res);
    const desc = `Right Triangle (a = ${sideA}, b = ${sideB})`;
    setInputDesc(desc);

    MathHistoryService.addHistory({
      toolId: 'triangle-solver',
      toolName: 'Right Triangle Solver',
      input: desc,
      result: res.result,
      steps: res.steps,
      latex: res.latex,
    });
  };

  return (
    <div id="trig-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSubTool('trig-eval');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'trig-eval'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Trigonometric Functions
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('triangle-solver');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'triangle-solver'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Right Triangle Solver (Pythagoras)
          </button>
        </div>

        {/* 1. Trig Eval */}
        {subTool === 'trig-eval' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Trigonometric & Inverse Function Evaluator
              </h4>
              <p className="text-xs text-slate-500">
                Select function, input angle, and choose DEG / RAD mode.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Function</label>
                <select
                  value={funcName}
                  onChange={(e) => setFuncName(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-bold rounded-lg border bg-white dark:bg-slate-800 text-indigo-600"
                >
                  <option value="sin">sin(θ)</option>
                  <option value="cos">cos(θ)</option>
                  <option value="tan">tan(θ)</option>
                  <option value="sec">sec(θ)</option>
                  <option value="csc">csc(θ)</option>
                  <option value="cot">cot(θ)</option>
                  <option value="asin">arcsin(x)</option>
                  <option value="acos">arccos(x)</option>
                  <option value="atan">arctan(x)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Angle / Value</label>
                <input
                  type="number"
                  step="any"
                  value={angleVal}
                  onChange={(e) => setAngleVal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Unit</label>
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAngleUnit('deg')}
                    className={`flex-1 py-1.5 rounded text-xs font-bold ${
                      angleUnit === 'deg' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    DEG
                  </button>
                  <button
                    type="button"
                    onClick={() => setAngleUnit('rad')}
                    className={`flex-1 py-1.5 rounded text-xs font-bold ${
                      angleUnit === 'rad' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    RAD
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Angle Badges */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">Standard Angle Presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {[0, 30, 45, 60, 90, 180, 270, 360].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => {
                      setAngleVal(deg);
                      setAngleUnit('deg');
                    }}
                    className="px-2.5 py-1 text-xs font-mono font-medium rounded border border-slate-200 dark:border-slate-800 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleEvaluateTrig}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Evaluate Trigonometry
              </button>
            </div>
          </div>
        )}

        {/* 2. Triangle Solver */}
        {subTool === 'triangle-solver' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Right Triangle Solver (Pythagorean Theorem)
              </h4>
              <p className="text-xs text-slate-500">
                Solves hypotenuse c = sqrt(a² + b²), acute angles A and B, perimeter, and area.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Leg a (Perpendicular)
                </label>
                <input
                  type="number"
                  value={sideA}
                  onChange={(e) => setSideA(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Leg b (Base)
                </label>
                <input
                  type="number"
                  value={sideB}
                  onChange={(e) => setSideB(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSolveTriangle}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Solve Triangle
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Trigonometry"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'trigonometry-tool',
                'Trigonometry',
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
