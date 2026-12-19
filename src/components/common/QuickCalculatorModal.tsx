/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Delete, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface QuickCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickCalculatorModal: React.FC<QuickCalculatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [display, setDisplay] = useState('0');
  const [history, setHistory] = useState('');
  const [hasEvaluated, setHasEvaluated] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInput = (char: string) => {
    if (hasEvaluated) {
      if (['+', '-', '*', '/', '^'].includes(char)) {
        setHistory(display + ' ' + char);
        setDisplay('0');
      } else {
        setDisplay(char);
        setHistory('');
      }
      setHasEvaluated(false);
      return;
    }

    if (display === '0' && char !== '.') {
      setDisplay(char);
    } else {
      setDisplay((prev) => prev + char);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setHistory('');
    setHasEvaluated(false);
  };

  const handleDelete = () => {
    if (hasEvaluated) {
      handleClear();
      return;
    }
    if (display.length > 1) {
      setDisplay((prev) => prev.slice(0, -1));
    } else {
      setDisplay('0');
    }
  };

  const handleCalculate = () => {
    try {
      // Safe mathematical calculation parsing
      const expr = (history ? history + ' ' : '') + display;
      // Replace power symbol
      const cleanExpr = expr
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/\^/g, '**')
        .replace(/π/g, 'Math.PI')
        .replace(/e/g, 'Math.E');

      // Limited safe evaluation of numeric math expressions
      if (/[^0-9+\-*/(). MathPIE*]/.test(cleanExpr)) {
        throw new Error('Invalid input');
      }

      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${cleanExpr})`)();
      const formattedResult = Number.isFinite(result)
        ? Math.round(result * 100000000) / 100000000
        : 'Error';

      setHistory(expr + ' =');
      setDisplay(String(formattedResult));
      setHasEvaluated(true);
    } catch {
      setDisplay('Error');
      setHasEvaluated(true);
    }
  };

  const handleMathFunction = (func: 'sqrt' | 'sin' | 'cos' | 'tan' | 'log') => {
    try {
      const val = parseFloat(display);
      if (isNaN(val)) return;
      let res = 0;
      let exprLabel = '';
      if (func === 'sqrt') {
        res = Math.sqrt(val);
        exprLabel = `√(${val})`;
      } else if (func === 'sin') {
        res = Math.sin((val * Math.PI) / 180);
        exprLabel = `sin(${val}°)`;
      } else if (func === 'cos') {
        res = Math.cos((val * Math.PI) / 180);
        exprLabel = `cos(${val}°)`;
      } else if (func === 'tan') {
        res = Math.tan((val * Math.PI) / 180);
        exprLabel = `tan(${val}°)`;
      } else if (func === 'log') {
        res = Math.log10(val);
        exprLabel = `log(${val})`;
      }

      const formatted = Number.isFinite(res) ? Math.round(res * 1000000) / 1000000 : 'Error';
      setHistory(exprLabel + ' =');
      setDisplay(String(formatted));
      setHasEvaluated(true);
    } catch {
      setDisplay('Error');
    }
  };

  return (
    <div
      id="quick-calculator-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">∑</span>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Quick Math Calculator
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Display */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800/80">
          <div className="h-4 text-xs font-mono text-slate-400 dark:text-slate-500 text-right truncate">
            {history}
          </div>
          <div className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 text-right tracking-tight truncate mt-1">
            {display}
          </div>
        </div>

        {/* Function Keys Row */}
        <div className="grid grid-cols-5 gap-1.5 p-3 pb-1 text-xs font-mono">
          <button
            onClick={() => handleMathFunction('sqrt')}
            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            √x
          </button>
          <button
            onClick={() => handleMathFunction('sin')}
            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            sin
          </button>
          <button
            onClick={() => handleMathFunction('cos')}
            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            cos
          </button>
          <button
            onClick={() => handleMathFunction('tan')}
            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            tan
          </button>
          <button
            onClick={() => handleMathFunction('log')}
            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
          >
            log
          </button>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-1.5 p-3 pt-1 text-sm font-mono">
          <button
            onClick={handleClear}
            className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold"
          >
            AC
          </button>
          <button
            onClick={handleDelete}
            className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleInput('^')}
            className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            xʸ
          </button>
          <button
            onClick={() => handleInput('/')}
            className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold"
          >
            ÷
          </button>

          {['7', '8', '9'].map((n) => (
            <button
              key={n}
              onClick={() => handleInput(n)}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => handleInput('*')}
            className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold"
          >
            ×
          </button>

          {['4', '5', '6'].map((n) => (
            <button
              key={n}
              onClick={() => handleInput(n)}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => handleInput('-')}
            className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold"
          >
            −
          </button>

          {['1', '2', '3'].map((n) => (
            <button
              key={n}
              onClick={() => handleInput(n)}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => handleInput('+')}
            className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold"
          >
            +
          </button>

          <button
            onClick={() => handleInput('0')}
            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            0
          </button>
          <button
            onClick={() => handleInput('.')}
            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold"
          >
            .
          </button>
          <button
            onClick={() => handleInput('3.14159265')}
            className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
          >
            π
          </button>
          <button
            onClick={handleCalculate}
            className="p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
          >
            =
          </button>
        </div>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Mathematical workspace helper</span>
          <Button id="btn-close-calc" variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
