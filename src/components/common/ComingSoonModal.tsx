/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { X, ArrowRight, Sparkles, Layers } from 'lucide-react';
import { Button } from './Button';

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  moduleName?: string;
  description?: string;
  stepNumber?: number | string;
}

export const ComingSoonModal: React.FC<ComingSoonModalProps> = ({
  isOpen,
  onClose,
  title,
  moduleName,
  description,
  stepNumber,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="coming-soon-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="coming-soon-modal-panel"
        className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle decorative mathematical grid top strip */}
        <div className="h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600" />
        
        <button
          id="btn-close-coming-soon"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/80 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4">
            <Layers className="w-6 h-6" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Coming in the next module</span>
            {stepNumber && <span className="font-mono font-semibold">({typeof stepNumber === 'number' ? `Step ${stepNumber}` : stepNumber})</span>}
          </div>

          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
            {title}
          </h3>

          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            {description ||
              `The ${moduleName || title} module architecture is planned for upcoming development. Current Step 1 establishes the mathematical dashboard foundation, layout architecture, and real data models.`}
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 mb-6 text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2.5">
            <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">f(x)</span>
            <div>
              <div className="font-medium text-slate-700 dark:text-slate-300 mb-0.5">Roadmap Note</div>
              The foundational database schema for <code className="font-mono text-[11px] bg-slate-200/60 dark:bg-slate-700 px-1 py-0.5 rounded">teachers/{'{teacherId}'}</code> and sub-collections is already ready in the types layer.
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <Button
              id="btn-confirm-coming-soon"
              variant="primary"
              size="md"
              onClick={onClose}
              iconRight={<ArrowRight className="w-4 h-4" />}
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
