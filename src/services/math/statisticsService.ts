/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput } from './expressionEvaluator';
import { EvaluationResult } from './types';

export interface StatisticalSummary {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  min: number;
  max: number;
  range: number;
  populationVariance: number;
  sampleVariance: number;
  populationStdDev: number;
  sampleStdDev: number;
  q1: number;
  q2: number;
  q3: number;
  iqr: number;
}

export class StatisticsService {
  /**
   * Parse comma, space, or newline-separated numbers
   */
  public static parseData(input: string): number[] {
    return input
      .split(/[\s,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !isNaN(Number(s)))
      .map(Number);
  }

  /**
   * Compute comprehensive dataset statistics
   */
  public static calculateSummary(data: number[]): { summary: StatisticalSummary | null; result: EvaluationResult } {
    if (!data || data.length === 0) {
      return {
        summary: null,
        result: {
          success: false,
          result: '',
          error: 'Please enter at least one valid numerical data point.',
        },
      };
    }

    const n = data.length;
    const sorted = [...data].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const mean = sum / n;
    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    // Median
    const median =
      n % 2 === 1
        ? sorted[Math.floor(n / 2)]
        : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

    // Mode
    const freqMap = new Map<number, number>();
    sorted.forEach((val) => freqMap.set(val, (freqMap.get(val) || 0) + 1));
    let maxFreq = 0;
    freqMap.forEach((freq) => {
      if (freq > maxFreq) maxFreq = freq;
    });

    const mode: number[] = [];
    if (maxFreq > 1) {
      freqMap.forEach((freq, val) => {
        if (freq === maxFreq) mode.push(val);
      });
    }

    // Variances
    const sumSqDiff = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
    const populationVariance = sumSqDiff / n;
    const sampleVariance = n > 1 ? sumSqDiff / (n - 1) : 0;
    const populationStdDev = Math.sqrt(populationVariance);
    const sampleStdDev = Math.sqrt(sampleVariance);

    // Quartiles
    const getPercentile = (p: number): number => {
      const idx = (p / 100) * (n - 1);
      const lower = Math.floor(idx);
      const upper = Math.ceil(idx);
      if (lower === upper) return sorted[lower];
      return sorted[lower] + (idx - lower) * (sorted[upper] - sorted[lower]);
    };

    const q1 = getPercentile(25);
    const q2 = median;
    const q3 = getPercentile(75);
    const iqr = q3 - q1;

    const summary: StatisticalSummary = {
      count: n,
      sum,
      mean,
      median,
      mode,
      min,
      max,
      range,
      populationVariance,
      sampleVariance,
      populationStdDev,
      sampleStdDev,
      q1,
      q2,
      q3,
      iqr,
    };

    const modeStr = mode.length > 0 ? mode.join(', ') : 'No unique mode';
    const steps = [
      `Sample Size $N = ${n}$, Sorted dataset: $[${sorted.join(', ')}]$`,
      `Sum: $\\sum x = ${formatNumberOutput(sum)}$`,
      `Mean: $\\bar{x} = \\frac{\\sum x}{N} = \\frac{${formatNumberOutput(sum)}}{${n}} = ${formatNumberOutput(mean, 4)}$`,
      `Median (50th percentile): $Q_2 = ${formatNumberOutput(median, 4)}$`,
      `Mode (highest frequency ${maxFreq}): ${modeStr}`,
      `Range: $\\text{Max} - \\text{Min} = ${max} - ${min} = ${range}$`,
      `Sum of squared deviations: $\\sum (x - \\bar{x})^2 = ${formatNumberOutput(sumSqDiff, 4)}$`,
      `Population Variance: $\\sigma^2 = \\frac{\\sum (x - \\bar{x})^2}{N} = ${formatNumberOutput(populationVariance, 4)}$`,
      `Population Std Dev: $\\sigma = \\sqrt{\\sigma^2} = ${formatNumberOutput(populationStdDev, 4)}$`,
      `Sample Variance: $s^2 = \\frac{\\sum (x - \\bar{x})^2}{N - 1} = ${formatNumberOutput(sampleVariance, 4)}$`,
      `Sample Std Dev: $s = \\sqrt{s^2} = ${formatNumberOutput(sampleStdDev, 4)}$`,
      `Quartiles: $Q_1 = ${formatNumberOutput(q1, 2)},\\; Q_2 = ${formatNumberOutput(q2, 2)},\\; Q_3 = ${formatNumberOutput(q3, 2)},\\; IQR = ${formatNumberOutput(iqr, 2)}$`,
    ];

    const latex = `\\bar{x} = ${formatNumberOutput(mean, 4)},\\quad s = ${formatNumberOutput(sampleStdDev, 4)},\\quad \\sigma = ${formatNumberOutput(populationStdDev, 4)}`;

    return {
      summary,
      result: {
        success: true,
        result: `Mean: ${formatNumberOutput(mean, 4)}, Median: ${formatNumberOutput(median, 4)}, Sample SD: ${formatNumberOutput(sampleStdDev, 4)}`,
        numericResult: mean,
        latex,
        steps,
      },
    };
  }

  /**
   * Frequency distribution table analysis
   */
  public static calculateFrequencyTable(
    rows: Array<{ value: number; freq: number }>
  ): EvaluationResult {
    const valid = rows.filter((r) => !isNaN(r.value) && !isNaN(r.freq) && r.freq > 0);
    if (valid.length === 0) {
      return { success: false, result: '', error: 'Provide at least one valid value and frequency pair.' };
    }

    let sumF = 0;
    let sumFx = 0;
    let maxF = 0;
    let modeVal = valid[0].value;

    valid.forEach((row) => {
      sumF += row.freq;
      sumFx += row.value * row.freq;
      if (row.freq > maxF) {
        maxF = row.freq;
        modeVal = row.value;
      }
    });

    const mean = sumFx / sumF;

    // Median from frequency
    const midRank = sumF / 2;
    let cumulative = 0;
    let medianVal = valid[0].value;
    for (const r of valid) {
      cumulative += r.freq;
      if (cumulative >= midRank) {
        medianVal = r.value;
        break;
      }
    }

    const steps = [
      `Total Frequency $N = \\sum f = ${sumF}$`,
      `Sum of products $\\sum f x = ${formatNumberOutput(sumFx, 4)}$`,
      `Weighted Mean $\\bar{x} = \\frac{\\sum f x}{\\sum f} = \\frac{${formatNumberOutput(sumFx, 4)}}{${sumF}} = ${formatNumberOutput(mean, 4)}$`,
      `Median (at rank $N/2 = ${midRank}$): $x = ${medianVal}$`,
      `Modal Class/Value (highest frequency ${maxF}): $x = ${modeVal}$`,
    ];

    return {
      success: true,
      result: `Mean = ${formatNumberOutput(mean, 4)}, Total N = ${sumF}`,
      numericResult: mean,
      latex: `\\bar{x} = \\frac{\\sum fx}{\\sum f} = ${formatNumberOutput(mean, 4)}`,
      steps,
    };
  }
}
