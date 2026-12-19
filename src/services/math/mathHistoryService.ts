import { generateSafeId } from "../../utils/idGenerator";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MathCalculation, MathSavedCalculation } from './types';

export type SavedCalculation = MathSavedCalculation;

const STORAGE_KEY_FAVORITES = 'math_teacher_favorite_tools';
const STORAGE_KEY_HISTORY = 'math_teacher_calc_history';
const STORAGE_KEY_SAVED = 'math_teacher_calc_saved';
const STORAGE_KEY_RECENT = 'math_teacher_recent_tools';

const INITIAL_FAVORITES: string[] = [];
const INITIAL_SAVED_CALCULATIONS: MathSavedCalculation[] = [];
const INITIAL_HISTORY: MathCalculation[] = [];

export class MathHistoryService {
  // Favorites
  public static getFavorites(): string[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_FAVORITES);
      return data ? JSON.parse(data) : INITIAL_FAVORITES;
    } catch {
      return INITIAL_FAVORITES;
    }
  }

  public static isFavorite(toolId: string): boolean {
    return this.getFavorites().includes(toolId);
  }

  public static toggleFavorite(toolId: string): string[] {
    const list = this.getFavorites();
    const exists = list.includes(toolId);
    const updated = exists ? list.filter((id) => id !== toolId) : [...list, toolId];
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(updated));
    } catch {
      // safe fallback
    }
    return updated;
  }

  // Recent Tools
  public static getRecentToolIds(): string[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_RECENT);
      return data ? JSON.parse(data) : ['scientific-calc', 'quadratic-solver', 'matrix-calculator', 'statistics-summary', 'graph-plotter'];
    } catch {
      return ['scientific-calc', 'quadratic-solver', 'matrix-calculator', 'statistics-summary', 'graph-plotter'];
    }
  }

  public static getRecentTools(): string[] {
    return this.getRecentToolIds();
  }

  public static addRecentTool(toolId: string): void {
    this.recordToolUsed(toolId);
  }

  public static recordToolUsed(toolId: string): void {
    const current = this.getRecentToolIds().filter((id) => id !== toolId);
    const updated = [toolId, ...current].slice(0, 8);
    try {
      localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(updated));
    } catch {
      // fallback
    }
  }

  // History
  public static getHistory(): MathCalculation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_HISTORY);
      return data ? JSON.parse(data) : INITIAL_HISTORY;
    } catch {
      return INITIAL_HISTORY;
    }
  }

  public static addHistory(calc: Omit<MathCalculation, 'id' | 'createdAt'>): MathCalculation {
    const newEntry: MathCalculation = {
      ...calc,
      id: generateSafeId("calc"),
      createdAt: new Date().toISOString(),
    };
    const current = this.getHistory();
    const updated = [newEntry, ...current].slice(0, 50); // limit to last 50
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
    } catch {
      // fallback
    }
    this.recordToolUsed(calc.toolId);
    return newEntry;
  }

  public static deleteHistoryItem(id: string): void {
    const current = this.getHistory().filter((c) => c.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(current));
    } catch {
      // fallback
    }
  }

  public static clearHistory(): void {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify([]));
    } catch {
      // fallback
    }
  }

  // Saved Calculations
  public static getSavedCalculations(): MathSavedCalculation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_SAVED);
      return data ? JSON.parse(data) : INITIAL_SAVED_CALCULATIONS;
    } catch {
      return INITIAL_SAVED_CALCULATIONS;
    }
  }

  public static saveCalculation(
    title: string,
    toolId: string,
    toolName: string,
    input: string,
    result: string,
    steps?: string[],
    latex?: string
  ): MathSavedCalculation {
    const newSaved: MathSavedCalculation = {
      id: `saved-${Date.now()}`,
      title: title || `${toolName} Result`,
      toolId,
      toolName,
      input,
      result,
      steps,
      latex,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const current = this.getSavedCalculations();
    const updated = [newSaved, ...current];
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updated));
    } catch {
      // fallback
    }
    return newSaved;
  }

  public static deleteSavedCalculation(id: string): void {
    const current = this.getSavedCalculations().filter((s) => s.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(current));
    } catch {
      // fallback
    }
  }

  public static renameSavedCalculation(id: string, newTitle: string): void {
    const current = this.getSavedCalculations().map((s) =>
      s.id === id ? { ...s, title: newTitle, updatedAt: new Date().toISOString() } : s
    );
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(current));
    } catch {
      // fallback
    }
  }
}
