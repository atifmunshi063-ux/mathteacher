/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Delete,
  Check,
  Percent,
  Divide,
  X as Multiply,
  Minus,
  Plus,
  Equal,
} from 'lucide-react';
import { defaultEvaluator } from '../../../services/math/expressionEvaluator';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface CalculatorToolProps {
  initialInput?: string;
  onSave?: (title: string, result: EvaluationResult) => void;
}

export const CalculatorTool: React.FC<CalculatorToolProps> = ({ initialInput }) => {
  const [expression, setExpression] = useState(initialInput || 'sin(30) + 2^4 * log(100)');
  const [angleUnit, setAngleUnit] = useState<'DEG' | 'RAD'>('DEG');
  const [precision, setPrecision] = useState<number>(4);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  useEffect(() => {
    if (initialInput) {
      setExpression(initialInput);
      handleCalculate(initialInput);
    } else {
      handleCalculate(expression);
    }
  }, [initialInput]);

  const handleCalculate = (exprToEval?: string) => {
    const expr = (exprToEval ?? expression).trim();
    if (!expr) return;

    defaultEvaluator.setAngleUnit(angleUnit);
    defaultEvaluator.setPrecision(precision);

    const evalRes = defaultEvaluator.evaluate(expr);
    setResult(evalRes);

    if (evalRes.success) {
      MathHistoryService.addHistory({
        toolId: 'scientific-calc',
        toolName: 'Scientific Calculator',
        input: expr,
        result: evalRes.result,
        steps: evalRes.steps,
        latex: evalRes.latex,
      });
    }
  };

  const handleInsert = (text: string) => {
    setExpression((prev) => prev + text);
  };

  const handleClear = () => {
    setExpression('');
    setResult(null);
  };

  const handleDelete = () => {
    setExpression((prev) => prev.slice(0, -1));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCalculate();
    }
  };

  const KEYPAD_BUTTONS = [
    // Row 1: Sci functions
    { label: 'sin', insert: 'sin(' },
    { label: 'cos', insert: 'cos(' },
    { label: 'tan', insert: 'tan(' },
    { label: 'log', insert: 'log(' },
    { label: 'ln', insert: 'ln(' },
    // Row 2: Powers & Roots
    { label: 'x²', insert: '^2' },
    { label: 'x³', insert: '^3' },
    { label: 'xʸ', insert: '^' },
    { label: '√x', insert: 'sqrt(' },
    { label: '∛x', insert: 'cbrt(' },
    // Row 3: Constants & Brackets
    { label: 'π', insert: 'pi' },
    { label: 'e', insert: 'e' },
    { label: 'n!', insert: '!' },
    { label: '(', insert: '(' },
    { label: ')', insert: ')' },
  ];

  return (
    <div id="calculator-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Keypad & Input */}
      <div className="lg:col-span-7 space-y-4">
        {/* Expression Input Box */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          {/* Settings Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAngleUnit('DEG');
                  defaultEvaluator.setAngleUnit('DEG');
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  angleUnit === 'DEG'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                DEG
              </button>
              <button
                type="button"
                onClick={() => {
                  setAngleUnit('RAD');
                  defaultEvaluator.setAngleUnit('RAD');
                }}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  angleUnit === 'RAD'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                RAD
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 text-[11px] font-medium">Decimals:</span>
              <select
                value={precision}
                onChange={(e) => setPrecision(Number(e.target.value))}
                className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none"
              >
                <option value={2}>2 Decimals</option>
                <option value={4}>4 Decimals</option>
                <option value={6}>6 Decimals</option>
                <option value={8}>8 Decimals</option>
                <option value={12}>Exact/High (12)</option>
              </select>
            </div>
          </div>

          {/* Interactive Screen Display */}
          <div className="relative">
            <input
              type="text"
              id="calc-expression-input"
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. 5 + 3 * (8 - 2) or sin(45) + sqrt(16)"
              className="w-full text-base sm:text-lg font-mono font-bold px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
            />
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={handleDelete}
              title="Delete character"
              className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Delete className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
            >
              AC (Clear)
            </button>
            <button
              type="button"
              id="calc-compute-btn"
              onClick={() => handleCalculate()}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Equal className="w-4 h-4" />
              <span>Calculate</span>
            </button>
          </div>
        </div>

        {/* Scientific Keypad */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
            Scientific Functions Keypad
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {KEYPAD_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => handleInsert(btn.insert)}
                className="py-2 text-xs font-semibold font-mono rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 transition-colors"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Standard Number & Operator Pad */}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {['7', '8', '9', '/'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleInsert(item === '/' ? ' / ' : item)}
                className={`py-2.5 text-sm font-bold font-mono rounded-lg transition-colors ${
                  item === '/'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200'
                }`}
              >
                {item === '/' ? '÷' : item}
              </button>
            ))}
            {['4', '5', '6', '*'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleInsert(item === '*' ? ' * ' : item)}
                className={`py-2.5 text-sm font-bold font-mono rounded-lg transition-colors ${
                  item === '*'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200'
                }`}
              >
                {item === '*' ? '×' : item}
              </button>
            ))}
            {['1', '2', '3', '-'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleInsert(item === '-' ? ' - ' : item)}
                className={`py-2.5 text-sm font-bold font-mono rounded-lg transition-colors ${
                  item === '-'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200'
                }`}
              >
                {item === '-' ? '−' : item}
              </button>
            ))}
            {['0', '.', '%', '+'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleInsert(item === '+' ? ' + ' : item)}
                className={`py-2.5 text-sm font-bold font-mono rounded-lg transition-colors ${
                  item === '+'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Quick Examples */}
          <div className="pt-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-500">Presets: </span>
            <button
              type="button"
              onClick={() => {
                setExpression('sin(30) + cos(60)');
                handleCalculate('sin(30) + cos(60)');
              }}
              className="text-indigo-600 hover:underline mr-2"
            >
              sin(30) + cos(60)
            </button>
            <button
              type="button"
              onClick={() => {
                setExpression('sqrt(144) + 5!');
                handleCalculate('sqrt(144) + 5!');
              }}
              className="text-indigo-600 hover:underline mr-2"
            >
              sqrt(144) + 5!
            </button>
            <button
              type="button"
              onClick={() => {
                setExpression('log(1000) / ln(e)');
                handleCalculate('log(1000) / ln(e)');
              }}
              className="text-indigo-600 hover:underline"
            >
              log(1000) / ln(e)
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Scientific Calculator"
          inputDescription={expression}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'scientific-calc',
                'Scientific Calculator',
                expression,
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
