/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MathToolCategory =
  | 'Basic Calculation'
  | 'Algebra'
  | 'Trigonometry'
  | 'Matrices'
  | 'Statistics'
  | 'Probability'
  | 'Calculus'
  | 'Geometry'
  | 'Sequences & Series'
  | 'Graphing';

export interface MathTool {
  id: string;
  name: string;
  shortDescription: string;
  category: MathToolCategory;
  iconName: string;
  keywords: string[];
  isQuickAccess?: boolean;
  exampleInput?: string;
  defaultLatex?: string;
}

export interface MathCalculation {
  id: string;
  toolId: string;
  toolName: string;
  input: string;
  result: string;
  steps?: string[];
  latex?: string;
  createdAt: string;
  isSaved?: boolean;
  title?: string;
}

export interface MathSavedCalculation {
  id: string;
  title: string;
  toolId: string;
  toolName: string;
  input: string;
  result: string;
  steps?: string[];
  latex?: string;
  createdAt: string;
  updatedAt: string;
}

export type PrecisionSetting = number;
export type AngleMode = 'DEG' | 'RAD';
export type DisplayMode = 'exact' | 'decimal';

export interface EvaluationResult {
  success: boolean;
  result: string;
  exactResult?: string;
  numericResult?: number;
  latex?: string;
  steps?: string[];
  error?: string;
}
