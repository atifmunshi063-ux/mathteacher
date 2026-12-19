/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import katex from 'katex';

interface MathViewProps {
  math: string;
  block?: boolean;
  className?: string;
}

export const MathView: React.FC<MathViewProps> = ({ math, block = false, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
      });
    } catch (e) {
      console.warn('KaTeX render error:', e);
      return `<span class="font-mono text-xs text-rose-500">${math}</span>`;
    }
  }, [math, block]);

  if (block) {
    return (
      <div
        className={`overflow-x-auto max-w-full py-2 my-2 text-center text-slate-900 dark:text-slate-100 ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`inline-block overflow-x-auto max-w-full align-middle text-slate-900 dark:text-slate-100 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

/**
 * Parses a string containing LaTeX delimiters:
 * $$...$$ for block math
 * $...$ or \(...\) for inline math
 * and renders formatted math mixed with normal text.
 */
interface MathMarkdownProps {
  content: string;
  className?: string;
}

export const MathMarkdown: React.FC<MathMarkdownProps> = ({ content, className = '' }) => {
  const parts = useMemo(() => {
    if (!content) return [];

    // Split by block math $$...$$ first, then inline math $...$
    const tokens: Array<{ type: 'text' | 'inline-math' | 'block-math'; value: string }> = [];

    // Regex matching $$...$$ or $...$
    const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = mathRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({
          type: 'text',
          value: content.slice(lastIndex, match.index),
        });
      }

      const raw = match[0];
      if (raw.startsWith('$$') && raw.endsWith('$$')) {
        tokens.push({
          type: 'block-math',
          value: raw.slice(2, -2).trim(),
        });
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        tokens.push({
          type: 'inline-math',
          value: raw.slice(1, -1).trim(),
        });
      }

      lastIndex = match.index + raw.length;
    }

    if (lastIndex < content.length) {
      tokens.push({
        type: 'text',
        value: content.slice(lastIndex),
      });
    }

    return tokens;
  }, [content]);

  return (
    <div className={`prose dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed ${className}`}>
      {parts.map((part, idx) => {
        if (part.type === 'block-math') {
          return (
            <div
              key={idx}
              className="my-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 text-center overflow-x-auto shadow-2xs"
            >
              <MathView math={part.value} block />
            </div>
          );
        }
        if (part.type === 'inline-math') {
          return <MathView key={idx} math={part.value} block={false} />;
        }
        return (
          <span key={idx} className="whitespace-pre-wrap">
            {part.value}
          </span>
        );
      })}
    </div>
  );
};
