/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

export type VisualTheme =
  | 'glassmorphism'
  | 'claymorphism'
  | 'skeuomorphism'
  | 'neumorphism'
  | 'blue-glass'
  | 'purple-aurora'
  | 'minimal-green'
  | 'midnight-academic'
  | 'playful-education';

export interface VisualThemeMeta {
  id: VisualTheme;
  name: string;
  emoji: string;
  description: string;
  accentColor: string;
  gradient: string;
  studentFocus: string;
  teacherFocus: string;
}

export const VISUAL_THEMES: VisualThemeMeta[] = [
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    emoji: '🪟',
    description: 'Translucent, frosted glass-like surfaces with soft reflections',
    accentColor: '#0284c7',
    gradient: 'from-sky-400/80 via-blue-500/80 to-indigo-600/80',
    studentFocus: 'Frosted glass floating cards & soft translucent blur',
    teacherFocus: 'Translucent management glass dashboard & frosted modals',
  },
  {
    id: 'claymorphism',
    name: 'Claymorphism',
    emoji: '🧸',
    description: 'Soft, inflated 3D clay-like shapes with pillow depth',
    accentColor: '#f43f5e',
    gradient: 'from-rose-400 via-pink-500 to-amber-400',
    studentFocus: 'Soft 3D pillowy study cards, clay buttons & puffy chips',
    teacherFocus: 'Tactile inflated dashboard with friendly 3D clay depth',
  },
  {
    id: 'skeuomorphism',
    name: 'Skeuomorphism',
    emoji: '🧮',
    description: 'UI mimicking physical objects, beveled textures & calculator feel',
    accentColor: '#0f766e',
    gradient: 'from-slate-700 via-zinc-800 to-neutral-900',
    studentFocus: 'Real calculator bevels, LCD display panels & tactile keys',
    teacherFocus: 'Brushed metal chassis, physical desk tools & beveled cards',
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    emoji: '🎛️',
    description: 'Soft, monochromatic surfaces with subtle depth and dual shadows',
    accentColor: '#6366f1',
    gradient: 'from-slate-400 to-slate-600',
    studentFocus: 'Seamless carved surfaces, soft dual-shadow cards & inset inputs',
    teacherFocus: 'Extruded monochromatic command decks & carved control panels',
  },
  {
    id: 'blue-glass',
    name: 'Blue Glass',
    emoji: '💙',
    description: 'Translucent glassmorphism with sky-blue accents',
    accentColor: '#0284c7',
    gradient: 'from-sky-500 to-blue-600',
    studentFocus: 'Classes, homework & exam glass cards',
    teacherFocus: 'Students, batches & exams glass dashboard',
  },
  {
    id: 'purple-aurora',
    name: 'Purple Aurora',
    emoji: '🟣',
    description: 'Radiant violet-indigo aurora gradients',
    accentColor: '#7c3aed',
    gradient: 'from-violet-600 to-fuchsia-600',
    studentFocus: 'Gradient progress, streaks & achievements',
    teacherFocus: 'Analytics, class management & reports',
  },
  {
    id: 'minimal-green',
    name: 'Minimal Green',
    emoji: '🌿',
    description: 'Clean botanical sage & focused study space',
    accentColor: '#059669',
    gradient: 'from-emerald-600 to-teal-700',
    studentFocus: 'Distraction-free study-focused interface',
    teacherFocus: 'Clean management-focused interface',
  },
  {
    id: 'midnight-academic',
    name: 'Midnight Academic',
    emoji: '🌌',
    description: 'Deep nocturnal dark mode with starlight gold highlights',
    accentColor: '#4f46e5',
    gradient: 'from-indigo-600 to-slate-900',
    studentFocus: 'Dark dashboard, night study & progress',
    teacherFocus: 'Dark professional admin & teacher dashboard',
  },
  {
    id: 'playful-education',
    name: 'Playful Education',
    emoji: '🧡',
    description: 'Warm energetic colors with friendly badges',
    accentColor: '#ea580c',
    gradient: 'from-amber-500 to-rose-500',
    studentFocus: 'Colorful cards, trophies & friendly animations',
    teacherFocus: 'Vibrant & organized management dashboard',
  },
];

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  visualTheme: VisualTheme;
  setVisualTheme: (visualTheme: VisualTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('math_teacher_theme') as Theme | null;
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
        return savedTheme;
      }
      return 'system';
    }
    return 'light';
  });

  const [visualTheme, setVisualThemeState] = useState<VisualTheme>(() => {
    if (typeof window !== 'undefined') {
      const savedVisual = localStorage.getItem('math_teacher_visual_theme') as VisualTheme | null;
      if (
        savedVisual === 'glassmorphism' ||
        savedVisual === 'claymorphism' ||
        savedVisual === 'skeuomorphism' ||
        savedVisual === 'neumorphism' ||
        savedVisual === 'blue-glass' ||
        savedVisual === 'purple-aurora' ||
        savedVisual === 'minimal-green' ||
        savedVisual === 'midnight-academic' ||
        savedVisual === 'playful-education'
      ) {
        return savedVisual;
      }
    }
    return 'glassmorphism';
  });

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  // Apply light / dark mode
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      root.classList.remove('dark', 'light');

      let currentActive: 'light' | 'dark' = 'light';
      if (theme === 'dark') {
        currentActive = 'dark';
      } else if (theme === 'light') {
        currentActive = 'light';
      } else {
        currentActive = mediaQuery.matches ? 'dark' : 'light';
      }

      root.classList.add(currentActive);
      root.style.colorScheme = currentActive;
      setResolvedTheme(currentActive);
    };

    applyTheme();
    localStorage.setItem('math_teacher_theme', theme);

    const handleMediaChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, [theme]);

  // Apply visual theme to document root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-visual-theme', visualTheme);

    // Also remove any existing theme class and add current
    root.classList.remove(
      'theme-glassmorphism',
      'theme-claymorphism',
      'theme-skeuomorphism',
      'theme-neumorphism',
      'theme-blue-glass',
      'theme-purple-aurora',
      'theme-minimal-green',
      'theme-midnight-academic',
      'theme-playful-education'
    );
    root.classList.add(`theme-${visualTheme}`);

    localStorage.setItem('math_teacher_visual_theme', visualTheme);
  }, [visualTheme]);

  useEffect(() => {
    const handleSettingsUpdate = (e: any) => {
      const detail = e.detail;
      if (detail && detail.theme) {
        setThemeState(detail.theme);
      }
      if (detail && detail.visualTheme) {
        setVisualThemeState(detail.visualTheme);
      }
    };
    window.addEventListener('mathteacher_settings_updated', handleSettingsUpdate);
    return () => window.removeEventListener('mathteacher_settings_updated', handleSettingsUpdate);
  }, []);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const setVisualTheme = (newVisualTheme: VisualTheme) => {
    setVisualThemeState(newVisualTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        toggleTheme,
        setTheme,
        visualTheme,
        setVisualTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
