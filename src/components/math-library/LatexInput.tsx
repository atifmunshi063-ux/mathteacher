/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Code,
  Eye,
  HelpCircle,
  Sparkles,
  Check,
  Copy,
} from 'lucide-react';
import { MathView, MathMarkdown } from '../common/MathView';

interface LatexInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  label?: string;
  helperText?: string;
  rows?: number;
  block?: boolean;
}

export const LatexInput: React.FC<LatexInputProps> = ({
  value,
  onChange,
  placeholder = 'e.g. x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
  label,
  helperText,
  rows = 3,
  block = true,
}) => {
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [copied, setCopied] = useState(false);

  const QUICK_SNIPPETS = [
    { label: 'Fraction', latex: '\\frac{a}{b}' },
    { label: 'Square Root', latex: '\\sqrt{x}' },
    { label: 'Power', latex: 'x^{2}' },
    { label: 'Integral', latex: '\\int_{a}^{b} f(x) \\, dx' },
    { label: 'Summation', latex: '\\sum_{i=1}^{n}' },
    { label: 'Limit', latex: '\\lim_{x \\to 0}' },
    { label: 'Infinity', latex: '\\infty' },
    { label: 'Plus-Minus', latex: '\\pm' },
    { label: 'Matrix', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
    { label: 'Greek θ', latex: '\\theta' },
    { label: 'Greek π', latex: '\\pi' },
  ];

  const insertSnippet = (snippet: string) => {
    onChange(value ? `${value} ${snippet}` : snippet);
  };

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        {label && (
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {label}
          </label>
        )}

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('write')}
            className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors flex items-center gap-1 ${
              activeTab === 'write'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Code className="w-3 h-3" />
            LaTeX Code
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors flex items-center gap-1 ${
              activeTab === 'preview'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Eye className="w-3 h-3" />
            Live Math Preview
          </button>
        </div>
      </div>

      {/* Snippet Toolbar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] text-slate-500 scrollbar-none">
        <span className="shrink-0 flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
          <Sparkles className="w-2.5 h-2.5" /> Quick Insert:
        </span>
        {QUICK_SNIPPETS.map((snip) => (
          <button
            key={snip.label}
            type="button"
            onClick={() => insertSnippet(snip.latex)}
            className="shrink-0 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/60 dark:border-slate-700/60 transition-colors font-mono"
            title={snip.latex}
          >
            {snip.label}
          </button>
        ))}
      </div>

      {activeTab === 'write' ? (
        <div className="relative">
          <textarea
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all leading-relaxed"
          />
          {value && (
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-2 bottom-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-1 rounded bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs transition-colors"
              title="Copy LaTeX"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      ) : (
        <div className="min-h-[72px] p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
          {value ? (
            <MathView math={value} block={block} />
          ) : (
            <span className="text-xs italic text-slate-400">
              Type LaTeX syntax in the editor to see rendered preview.
            </span>
          )}
        </div>
      )}

      {helperText && (
        <p className="text-[11px] text-slate-400 flex items-center gap-1">
          <HelpCircle className="w-3 h-3 text-slate-400" />
          {helperText}
        </p>
      )}
    </div>
  );
};
