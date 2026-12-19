/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Palette,
  Check,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { useTheme, VISUAL_THEMES, VisualTheme } from '../../context/ThemeContext';

interface ThemeSelectorDropdownProps {
  userRole?: 'student' | 'teacher';
  align?: 'left' | 'right';
  variant?: 'button' | 'compact' | 'badge';
}

export const ThemeSelectorDropdown: React.FC<ThemeSelectorDropdownProps> = ({
  userRole = 'teacher',
  align = 'right',
  variant = 'button',
}) => {
  const { theme, setTheme, visualTheme, setVisualTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentThemeMeta = VISUAL_THEMES.find((t) => t.id === visualTheme) || VISUAL_THEMES[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block" ref={containerRef}>
      {/* Trigger Button */}
      {variant === 'compact' ? (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer relative"
          title={`Theme: ${currentThemeMeta.name}`}
          aria-label="Select Theme"
        >
          <span className="text-base leading-none">{currentThemeMeta.emoji}</span>
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/60 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all cursor-pointer shadow-2xs group"
          title="Customize Theme & Palette"
        >
          <span className="text-sm leading-none">{currentThemeMeta.emoji}</span>
          <span className="hidden sm:inline-block truncate max-w-[100px]">
            {currentThemeMeta.name}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
        >
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block leading-tight">
                  Themes & Layout
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {userRole === 'student' ? 'Study-focused views' : 'Management-focused views'}
                </span>
              </div>
            </div>

            {/* Quick Dark/Light Switcher */}
            <div className="flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              <button
                onClick={() => setTheme('light')}
                className={`p-1 rounded-md transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white dark:bg-slate-700 text-amber-500 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Light Mode"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`p-1 rounded-md transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-slate-700 text-indigo-400 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Dark Mode"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setTheme('system')}
                className={`p-1 rounded-md transition-all cursor-pointer ${
                  theme === 'system'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
                title="Auto / System Mode"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Theme List */}
          <div className="p-2 space-y-2 max-h-96 overflow-y-auto">
            {/* Group 1: 4 Tactile UI Paradigms */}
            <div>
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
                <span>4 Tactile UI Paradigms</span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950 font-normal">
                  Depth & Shadows
                </span>
              </div>
              <div className="space-y-1 mt-1">
                {VISUAL_THEMES.filter((t) =>
                  ['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
                ).map((t) => {
                  const isSelected = visualTheme === t.id;
                  const roleFocus =
                    userRole === 'student' ? t.studentFocus : t.teacherFocus;

                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setVisualTheme(t.id);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-500 shadow-2xs ring-1 ring-indigo-500/40'
                          : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-slate-200'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 bg-gradient-to-tr ${t.gradient} text-white shadow-2xs text-xs font-bold`}
                      >
                        <span>{t.emoji}</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {t.name}
                          </span>
                          {isSelected && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                              <Check className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {t.description}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium truncate max-w-full">
                            {roleFocus}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 2: Curated Palettes */}
            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Color Palettes</span>
              </div>
              <div className="space-y-1 mt-1">
                {VISUAL_THEMES.filter(
                  (t) => !['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
                ).map((t) => {
                  const isSelected = visualTheme === t.id;

                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setVisualTheme(t.id);
                      }}
                      className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-400/80 dark:border-indigo-600/80 shadow-2xs ring-1 ring-indigo-400/40'
                          : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-slate-200'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-gradient-to-tr ${t.gradient} text-white shadow-2xs text-[11px] font-bold`}
                      >
                        <span>{t.emoji}</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {t.name}
                          </span>
                          {isSelected && (
                            <Check className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">
                          {t.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-center">
            <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Theme instantly adapts to your active role</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
