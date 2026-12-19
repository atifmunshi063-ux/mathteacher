/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QuestionBankItem, QuestionBankType, DifficultyLevel } from '../homework/types';

export { type QuestionBankItem, type QuestionBankType, type DifficultyLevel };

export interface QuestionBankFilters {
  search: string;
  classLevel: string;
  type: string;
  difficulty: string;
  chapter: string;
}

export interface QuestionBankStats {
  total: number;
  mcq: number;
  short: number;
  long: number;
  numerical: number;
  proof: number;
  easy: number;
  medium: number;
  hard: number;
}
