/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput } from './expressionEvaluator';
import { EvaluationResult } from './types';

export class SequenceService {
  /**
   * Arithmetic Progression (AP) calculations
   */
  public static calculateAP(a: number, d: number, n: number): EvaluationResult {
    if (!Number.isInteger(n) || n <= 0) {
      return { success: false, result: '', error: 'n must be a positive integer.' };
    }

    const tn = a + (n - 1) * d;
    const sn = (n / 2) * (2 * a + (n - 1) * d);

    // First few terms
    const previewCount = Math.min(n, 6);
    const terms: string[] = [];
    for (let i = 1; i <= previewCount; i++) {
      terms.push(`${formatNumberOutput(a + (i - 1) * d)}`);
    }
    if (n > 6) terms.push('...');

    const steps = [
      `First term $a = ${a}$, Common difference $d = ${d}$, Term number $n = ${n}$`,
      `$n^{\\text{th}}$ term formula: $T_n = a + (n - 1)d$`,
      `$T_{${n}} = ${a} + (${n} - 1)(${d}) = ${a} + ${(n - 1) * d} = ${formatNumberOutput(tn)}$`,
      `Sum of $n$ terms formula: $S_n = \\frac{n}{2}[2a + (n - 1)d]$`,
      `$S_{${n}} = \\frac{${n}}{2}[2(${a}) + (${n - 1})(${d})] = \\frac{${n}}{2}[${2 * a + (n - 1) * d}] = ${formatNumberOutput(sn)}$`,
      `First terms: $[${terms.join(', ')}]$`,
    ];

    return {
      success: true,
      result: `T_${n} = ${formatNumberOutput(tn)},  S_${n} = ${formatNumberOutput(sn)}`,
      numericResult: tn,
      latex: `T_{${n}} = ${formatNumberOutput(tn)},\\quad S_{${n}} = ${formatNumberOutput(sn)}`,
      steps,
    };
  }

  /**
   * Geometric Progression (GP) calculations
   */
  public static calculateGP(a: number, r: number, n: number): EvaluationResult {
    if (!Number.isInteger(n) || n <= 0) {
      return { success: false, result: '', error: 'n must be a positive integer.' };
    }

    const tn = a * Math.pow(r, n - 1);
    let sn = 0;
    if (r === 1) {
      sn = n * a;
    } else {
      sn = (a * (Math.pow(r, n) - 1)) / (r - 1);
    }

    const previewCount = Math.min(n, 6);
    const terms: string[] = [];
    for (let i = 1; i <= previewCount; i++) {
      terms.push(`${formatNumberOutput(a * Math.pow(r, i - 1))}`);
    }
    if (n > 6) terms.push('...');

    const steps = [
      `First term $a = ${a}$, Common ratio $r = ${r}$, Term number $n = ${n}$`,
      `$n^{\\text{th}}$ term formula: $T_n = a \\cdot r^{n-1}$`,
      `$T_{${n}} = ${a} \\times (${r})^{${n - 1}} = ${formatNumberOutput(tn)}$`,
      `Sum of $n$ terms formula: $S_n = \\frac{a(r^n - 1)}{r - 1}$`,
      `$S_{${n}} = \\frac{${a}((${r})^{${n}} - 1)}{${r} - 1} = ${formatNumberOutput(sn)}$`,
    ];

    if (Math.abs(r) < 1) {
      const sInf = a / (1 - r);
      steps.push(`Since $|r| = |${r}| < 1$, Sum to Infinity: $S_\\infty = \\frac{a}{1 - r} = \\frac{${a}}{1 - (${r})} = ${formatNumberOutput(sInf)}$`);
    }

    steps.push(`First terms: $[${terms.join(', ')}]$`);

    return {
      success: true,
      result: `T_${n} = ${formatNumberOutput(tn)},  S_${n} = ${formatNumberOutput(sn)}`,
      numericResult: tn,
      latex: `T_{${n}} = ${formatNumberOutput(tn)},\\quad S_{${n}} = ${formatNumberOutput(sn)}`,
      steps,
    };
  }
}
