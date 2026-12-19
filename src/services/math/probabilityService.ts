/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { factorial, formatNumberOutput } from './expressionEvaluator';
import { EvaluationResult } from './types';

export class ProbabilityService {
  /**
   * Permutation: nPr = n! / (n - r)!
   */
  public static permutation(n: number, r: number): EvaluationResult {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      return { success: false, result: '', error: 'n and r must be non-negative integers.' };
    }
    if (r > n) {
      return { success: false, result: '', error: 'r cannot be greater than n in nPr.' };
    }
    if (n > 1000) {
      return { success: false, result: '', error: 'Input n is too large (maximum supported is 1000).' };
    }

    let res = 1;
    for (let i = 0; i < r; i++) {
      res *= (n - i);
    }

    return {
      success: true,
      result: `${res}`,
      numericResult: res,
      latex: `^{${n}}P_{${r}} = \\frac{${n}!}{(${n} - ${r})!} = ${res}`,
      steps: [
        `Permutation formula: $^{n}P_{r} = \\frac{n!}{(n - r)!} = \\prod_{i=0}^{r-1} (n - i)$`,
        `Substitute $n = ${n},\\; r = ${r}$:`,
        `$^{${n}}P_{${r}} = ${res}$`,
      ],
    };
  }

  /**
   * Combination: nCr = n! / (r! * (n - r)!)
   */
  public static combination(n: number, r: number): EvaluationResult {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      return { success: false, result: '', error: 'n and r must be non-negative integers.' };
    }
    if (r > n) {
      return { success: false, result: '', error: 'r cannot be greater than n in nCr.' };
    }
    if (n > 1000) {
      return { success: false, result: '', error: 'Input n is too large (maximum supported is 1000).' };
    }

    let res = 1;
    const k = Math.min(r, n - r);
    for (let i = 1; i <= k; i++) {
      res = (res * (n - k + i)) / i;
    }

    return {
      success: true,
      result: `${res}`,
      numericResult: res,
      latex: `^{${n}}C_{${r}} = \\binom{${n}}{${r}} = ${res}`,
      steps: [
        `Combination formula: $^{n}C_{r} = \\frac{n!}{r!(n - r)!}$`,
        `Substitute $n = ${n},\\; r = ${r}$:`,
        `$^{${n}}C_{${r}} = ${res}$`,
      ],
    };
  }

  /**
   * Basic probability: P(A) = favorable / total
   */
  public static basicProbability(favorable: number, total: number): EvaluationResult {
    if (total <= 0) {
      return { success: false, result: '', error: 'Total sample space outcomes (S) must be greater than 0.' };
    }
    if (favorable < 0 || favorable > total) {
      return { success: false, result: '', error: 'Favorable outcomes must be between 0 and total.' };
    }

    const p = favorable / total;
    const pComp = 1 - p;

    return {
      success: true,
      result: `P(A) = ${formatNumberOutput(p, 4)}`,
      numericResult: p,
      latex: `P(A) = \\frac{n(E)}{n(S)} = \\frac{${favorable}}{${total}} = ${formatNumberOutput(p, 4)},\\quad P(A') = ${formatNumberOutput(pComp, 4)}`,
      steps: [
        `Probability: $P(A) = \\frac{n(E)}{n(S)} = \\frac{${favorable}}{${total}} = ${formatNumberOutput(p, 4)}$`,
        `Percentage: $${formatNumberOutput(p * 100, 2)}\\%$`,
        `Complement $P(A') = 1 - P(A) = 1 - ${formatNumberOutput(p, 4)} = ${formatNumberOutput(pComp, 4)}$`,
      ],
    };
  }

  /**
   * Binomial probability: P(X = k) = nCk * p^k * (1 - p)^(n - k)
   */
  public static binomialProbability(n: number, k: number, p: number): EvaluationResult {
    if (n < 0 || k < 0 || k > n || p < 0 || p > 1) {
      return { success: false, result: '', error: 'Invalid parameters for Binomial distribution (0 <= k <= n, 0 <= p <= 1).' };
    }

    const nCk = factorial(n) / (factorial(k) * factorial(n - k));
    const prob = nCk * Math.pow(p, k) * Math.pow(1 - p, n - k);
    const q = 1 - p;

    return {
      success: true,
      result: `P(X = ${k}) = ${formatNumberOutput(prob, 6)}`,
      numericResult: prob,
      latex: `P(X = ${k}) = \\binom{${n}}{${k}} (${p})^{${k}} (${formatNumberOutput(q, 4)})^{${n - k}} = ${formatNumberOutput(prob, 6)}`,
      steps: [
        `Binomial probability formula: $P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$`,
        `Substitute $n = ${n},\\; k = ${k},\\; p = ${p},\\; q = 1 - p = ${formatNumberOutput(q, 4)}$:`,
        `$\\binom{${n}}{${k}} = ${nCk}$`,
        `$P(X = ${k}) = ${nCk} \\times (${p})^${k} \\times (${formatNumberOutput(q, 4)})^${n - k} = ${formatNumberOutput(prob, 6)}$`,
      ],
    };
  }
}
