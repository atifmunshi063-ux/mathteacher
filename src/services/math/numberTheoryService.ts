/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput } from './expressionEvaluator';
import { EvaluationResult } from './types';

export class NumberTheoryService {
  /**
   * Greatest Common Divisor of two integers
   */
  public static gcd(a: number, b: number): number {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  /**
   * Least Common Multiple of two integers
   */
  public static lcm(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    return Math.abs(Math.round(a * b)) / this.gcd(a, b);
  }

  /**
   * HCF of an array of numbers
   */
  public static calculateHCF(numbers: number[]): EvaluationResult {
    const valid = numbers.filter((n) => Number.isInteger(n) && n !== 0).map(Math.abs);
    if (valid.length === 0) {
      return { success: false, result: '', error: 'Provide at least one non-zero integer.' };
    }
    if (valid.length === 1) {
      return { success: true, result: `HCF = ${valid[0]}`, latex: `\\text{HCF} = ${valid[0]}` };
    }

    let hcf = valid[0];
    const steps: string[] = [`Numbers: ${valid.join(', ')}`];

    for (let i = 1; i < valid.length; i++) {
      const prev = hcf;
      hcf = this.gcd(hcf, valid[i]);
      steps.push(`$\\text{gcd}(${prev}, ${valid[i]}) = ${hcf}$`);
    }

    return {
      success: true,
      result: `HCF = ${hcf}`,
      numericResult: hcf,
      latex: `\\text{HCF}(${valid.join(', ')}) = ${hcf}`,
      steps,
    };
  }

  public static hcfLcmMultiple(numbers: number[]): EvaluationResult {
    const hcfRes = this.calculateHCF(numbers);
    const lcmRes = this.calculateLCM(numbers);
    if (!hcfRes.success) return hcfRes;
    if (!lcmRes.success) return lcmRes;

    return {
      success: true,
      result: `${hcfRes.result},  ${lcmRes.result}`,
      numericResult: hcfRes.numericResult,
      latex: `\\text{HCF} = ${hcfRes.numericResult},\\quad \\text{LCM} = ${lcmRes.numericResult}`,
      steps: [
        '--- HCF Calculation ---',
        ...(hcfRes.steps || []),
        '--- LCM Calculation ---',
        ...(lcmRes.steps || []),
      ],
    };
  }

  /**
   * LCM of an array of numbers
   */
  public static calculateLCM(numbers: number[]): EvaluationResult {
    const valid = numbers.filter((n) => Number.isInteger(n) && n !== 0).map(Math.abs);
    if (valid.length === 0) {
      return { success: false, result: '', error: 'Provide at least one non-zero integer.' };
    }
    if (valid.length === 1) {
      return { success: true, result: `LCM = ${valid[0]}`, latex: `\\text{LCM} = ${valid[0]}` };
    }

    let lcm = valid[0];
    const steps: string[] = [`Numbers: ${valid.join(', ')}`];

    for (let i = 1; i < valid.length; i++) {
      const prev = lcm;
      lcm = this.lcm(lcm, valid[i]);
      steps.push(`$\\text{lcm}(${prev}, ${valid[i]}) = \\frac{${prev} \\times ${valid[i]}}{\\text{gcd}(${prev}, ${valid[i]})} = ${lcm}$`);
    }

    return {
      success: true,
      result: `LCM = ${lcm}`,
      numericResult: lcm,
      latex: `\\text{LCM}(${valid.join(', ')}) = ${lcm}`,
      steps,
    };
  }

  /**
   * Prime Factorization
   */
  public static primeFactorization(n: number): EvaluationResult {
    const num = Math.round(n);
    if (num <= 1) {
      return { success: false, result: '', error: 'Number must be an integer greater than 1.' };
    }

    let temp = num;
    const factorMap = new Map<number, number>();
    const treeSteps: string[] = [`${temp}`];

    // Factor out 2
    while (temp % 2 === 0) {
      factorMap.set(2, (factorMap.get(2) || 0) + 1);
      temp /= 2;
      treeSteps.push(`= 2 \\times ${temp}`);
    }

    // Odd factors
    let d = 3;
    while (d * d <= temp) {
      if (temp % d === 0) {
        factorMap.set(d, (factorMap.get(d) || 0) + 1);
        temp /= d;
        treeSteps.push(`= ${d} \\times ${temp}`);
      } else {
        d += 2;
      }
    }

    if (temp > 1) {
      factorMap.set(temp, (factorMap.get(temp) || 0) + 1);
      treeSteps.push(`= ${temp} \\times 1`);
    }

    // Build exponential notation
    const parts: string[] = [];
    const latexParts: string[] = [];
    factorMap.forEach((pow, p) => {
      if (pow === 1) {
        parts.push(`${p}`);
        latexParts.push(`${p}`);
      } else {
        parts.push(`${p}^${pow}`);
        latexParts.push(`${p}^{${pow}}`);
      }
    });

    const resultStr = parts.join(' × ');
    const latexStr = `${num} = ${latexParts.join(' \\times ')}`;

    return {
      success: true,
      result: resultStr,
      latex: latexStr,
      steps: [
        `Prime decomposition of $${num}$ :`,
        `$$${latexStr}$$`,
        ...treeSteps.slice(1, 10).map((s) => `$${s}$`),
      ],
    };
  }

  /**
   * Fraction operations (exact arithmetic)
   */
  public static calculateFractions(
    n1: number,
    d1: number,
    op: '+' | '-' | '*' | '/',
    n2: number,
    d2: number
  ): EvaluationResult {
    if (d1 === 0 || d2 === 0) {
      return { success: false, result: '', error: 'Denominator cannot be zero.' };
    }
    if (op === '/' && n2 === 0) {
      return { success: false, result: '', error: 'Division by zero is not allowed.' };
    }

    let num = 0;
    let den = 1;
    const steps: string[] = [];

    steps.push(`Input: $\\frac{${n1}}{${d1}} ${op === '*' ? '\\times' : op === '/' ? '\\div' : op} \\frac{${n2}}{${d2}}$`);

    if (op === '+') {
      const commonDen = this.lcm(d1, d2);
      const m1 = commonDen / d1;
      const m2 = commonDen / d2;
      num = n1 * m1 + n2 * m2;
      den = commonDen;
      steps.push(`Find common denominator $\\text{LCM}(${d1}, ${d2}) = ${commonDen}$`);
      steps.push(`$\\frac{${n1} \\times ${m1}}{${commonDen}} + \\frac{${n2} \\times ${m2}}{${commonDen}} = \\frac{${n1 * m1 + n2 * m2}}{${commonDen}}$`);
    } else if (op === '-') {
      const commonDen = this.lcm(d1, d2);
      const m1 = commonDen / d1;
      const m2 = commonDen / d2;
      num = n1 * m1 - n2 * m2;
      den = commonDen;
      steps.push(`Find common denominator $\\text{LCM}(${d1}, ${d2}) = ${commonDen}$`);
      steps.push(`$\\frac{${n1} \\times ${m1}}{${commonDen}} - \\frac{${n2} \\times ${m2}}{${commonDen}} = \\frac{${n1 * m1 - n2 * m2}}{${commonDen}}$`);
    } else if (op === '*') {
      num = n1 * n2;
      den = d1 * d2;
      steps.push(`Multiply numerators and denominators: $\\frac{${n1} \\times ${n2}}{${d1} \\times ${d2}} = \\frac{${num}}{${den}}$`);
    } else if (op === '/') {
      num = n1 * d2;
      den = d1 * n2;
      steps.push(`Multiply by reciprocal: $\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}} = \\frac{${num}}{${den}}$`);
    }

    if (den < 0) {
      num = -num;
      den = -den;
    }

    const g = this.gcd(num, den);
    const simpNum = num / g;
    const simpDen = den / g;

    if (g > 1) {
      steps.push(`Simplify by dividing by $\\text{GCD}(${Math.abs(num)}, ${den}) = ${g}$: $\\frac{${simpNum}}{${simpDen}}$`);
    }

    const decimalVal = simpNum / simpDen;
    let mixed = '';
    if (Math.abs(simpNum) >= simpDen && simpDen > 1) {
      const whole = Math.trunc(simpNum / simpDen);
      const rem = Math.abs(simpNum % simpDen);
      if (rem > 0) {
        mixed = ` (${whole} ${rem}/${simpDen})`;
      }
    }

    const resStr = simpDen === 1 ? `${simpNum}` : `${simpNum}/${simpDen}${mixed}`;
    const latex = simpDen === 1
      ? `${simpNum}`
      : `\\frac{${simpNum}}{${simpDen}} \\approx ${formatNumberOutput(decimalVal, 6)}`;

    return {
      success: true,
      result: resStr,
      exactResult: `${simpNum}/${simpDen}`,
      numericResult: decimalVal,
      latex,
      steps,
    };
  }

  public static fractionArithmetic(
    n1: number,
    d1: number,
    op: '+' | '-' | '*' | '/',
    n2: number,
    d2: number
  ): EvaluationResult {
    return this.calculateFractions(n1, d1, op, n2, d2);
  }

  /**
   * Percentage tools
   */
  public static percentageOf(pct: number, total: number): EvaluationResult {
    const val = (pct / 100) * total;
    return {
      success: true,
      result: `${val}`,
      numericResult: val,
      latex: `\\frac{${pct}}{100} \\times ${total} = ${formatNumberOutput(val)}`,
      steps: [
        `Formula: $\\text{Percentage} = \\frac{P}{100} \\times \\text{Total}$`,
        `$= \\frac{${pct}}{100} \\times ${total} = ${formatNumberOutput(val)}$`,
      ],
    };
  }

  public static percentageChange(initialVal: number, finalVal: number): EvaluationResult {
    if (initialVal === 0) {
      return { success: false, result: '', error: 'Initial value cannot be zero.' };
    }
    const diff = finalVal - initialVal;
    const pct = (diff / Math.abs(initialVal)) * 100;
    const type = diff >= 0 ? 'Increase' : 'Decrease';

    return {
      success: true,
      result: `${formatNumberOutput(Math.abs(pct), 2)}% ${type}`,
      numericResult: pct,
      latex: `\\frac{${finalVal} - ${initialVal}}{|${initialVal}|} \\times 100\\% = ${formatNumberOutput(pct, 2)}\\%`,
      steps: [
        `Change: $${finalVal} - ${initialVal} = ${diff}$`,
        `Formula: $\\frac{\\text{Difference}}{|\\text{Initial}|} \\times 100$`,
        `$= \\frac{${diff}}{${Math.abs(initialVal)}} \\times 100 = ${formatNumberOutput(pct, 4)}\\%$`,
      ],
    };
  }

  /**
   * Ratio & Proportion: a : b = c : x => x = (b * c) / a
   */
  public static solveProportion(a: number, b: number, c: number): EvaluationResult {
    if (a === 0) {
      return { success: false, result: '', error: 'First term (a) cannot be zero.' };
    }
    const x = (b * c) / a;
    return {
      success: true,
      result: `x = ${formatNumberOutput(x)}`,
      numericResult: x,
      latex: `\\frac{${a}}{${b}} = \\frac{${c}}{x} \\implies x = \\frac{${b} \\times ${c}}{${a}} = ${formatNumberOutput(x)}`,
      steps: [
        `Proportion: $\\frac{a}{b} = \\frac{c}{x}$`,
        `Cross-multiply: $a \\cdot x = b \\cdot c \\implies ${a}x = ${b * c}$`,
        `Solve for $x$: $x = \\frac{${b * c}}{${a}} = ${formatNumberOutput(x)}$`,
      ],
    };
  }

  /**
   * Arbitrary Logarithm: log_b(x)
   */
  public static logarithm(base: number, x: number): EvaluationResult {
    if (base <= 0 || base === 1) {
      return { success: false, result: '', error: 'Base must be positive and not equal to 1.' };
    }
    if (x <= 0) {
      return { success: false, result: '', error: 'Log argument x must be positive.' };
    }

    const val = Math.log(x) / Math.log(base);
    return {
      success: true,
      result: `${formatNumberOutput(val)}`,
      numericResult: val,
      latex: `\\log_{${base}}(${x}) = \\frac{\\ln(${x})}{\\ln(${base})} \\approx ${formatNumberOutput(val)}`,
      steps: [
        `Change of base rule: $\\log_b(x) = \\frac{\\ln x}{\\ln b}$`,
        `$\\ln(${x}) \\approx ${formatNumberOutput(Math.log(x))}$`,
        `$\\ln(${base}) \\approx ${formatNumberOutput(Math.log(base))}$`,
        `$\\log_{${base}}(${x}) = \\frac{${formatNumberOutput(Math.log(x))}}{${formatNumberOutput(Math.log(base))}} = ${formatNumberOutput(val)}$`,
      ],
    };
  }
}
