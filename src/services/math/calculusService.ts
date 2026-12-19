/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { defaultEvaluator, formatNumberOutput } from './expressionEvaluator.ts';
import type { EvaluationResult } from './types.ts';

export class CalculusService {
  private static formatSignedTerm(coeff: number, body: string, isFirst: boolean, formattedAbsCoeff?: string): string {
    const absCoeff = Math.abs(coeff);
    const coeffStr = formattedAbsCoeff !== undefined ? formattedAbsCoeff : `${absCoeff}`;
    let termText = '';
    if (body === '') {
      termText = coeffStr;
    } else {
      termText = absCoeff === 1 ? body : `${coeffStr}${body}`;
    }

    if (isFirst) {
      return coeff < 0 ? `-${termText}` : termText;
    } else {
      return coeff < 0 ? `- ${termText}` : `+ ${termText}`;
    }
  }

  private static parsePolynomialTerms(clean: string): string[] {
    const terms: string[] = [];
    let current = '';
    let parenDepth = 0;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === '(') {
        parenDepth++;
        current += ch;
      } else if (ch === ')') {
        if (parenDepth > 0) parenDepth--;
        current += ch;
      } else if ((ch === '+' || ch === '-') && parenDepth === 0) {
        if (current.length === 0 || current.endsWith('^') || current.endsWith('*') || current.endsWith('/')) {
          current += ch;
        } else {
          terms.push(current);
          current = ch;
        }
      } else {
        current += ch;
      }
    }
    if (current.length > 0) {
      terms.push(current);
    }
    return terms;
  }

  /**
   * Differentiate a polynomial or basic function expression symbolically
   */
  public static differentiate(expr: string): EvaluationResult {
    const clean = expr.trim().toLowerCase().replace(/\s+/g, '');
    if (!clean) {
      return { success: false, result: '', error: 'Please enter a valid expression in x.' };
    }

    // Special cases
    if (clean === 'sin(x)') return { success: true, result: 'cos(x)', latex: '\\frac{d}{dx}[\\sin(x)] = \\cos(x)' };
    if (clean === 'cos(x)') return { success: true, result: '-sin(x)', latex: '\\frac{d}{dx}[\\cos(x)] = -\\sin(x)' };
    if (clean === 'tan(x)') return { success: true, result: 'sec²(x)', latex: '\\frac{d}{dx}[\\tan(x)] = \\sec^2(x)' };
    if (clean === 'e^x' || clean === 'exp(x)') return { success: true, result: 'e^x', latex: '\\frac{d}{dx}[e^x] = e^x' };
    if (clean === 'ln(x)') return { success: true, result: '1/x', latex: '\\frac{d}{dx}[\\ln(x)] = \\frac{1}{x}' };

    // Standard polynomial derivative parser
    try {
      const terms = this.parsePolynomialTerms(clean);
      const derivedTerms: string[] = [];
      const steps: string[] = [`Apply power rule term-by-term: $\\frac{d}{dx}[ax^n] = a \\cdot n \\cdot x^{n-1}$`];

      for (const term of terms) {
        if (!term.includes('x')) {
          steps.push(`Derivative of constant $${term}$ is $0$`);
          continue; // derivative of constant is 0
        }

        let coeff = 1;
        let power = 1;

        if (term.includes('x^')) {
          const [cPart, pPart] = term.split('x^');
          if (cPart === '' || cPart === '+') coeff = 1;
          else if (cPart === '-') coeff = -1;
          else coeff = parseFloat(cPart);
          power = parseFloat(pPart);
        } else if (term.includes('x')) {
          const cPart = term.replace('x', '');
          if (cPart === '' || cPart === '+') coeff = 1;
          else if (cPart === '-') coeff = -1;
          else coeff = parseFloat(cPart);
          power = 1;
        }

        const newCoeff = coeff * power;
        const newPower = power - 1;

        steps.push(`$\\frac{d}{dx}[${term}] = (${coeff})(${power})x^{${power}-1} = ${newCoeff}${newPower > 0 ? `x^{${newPower}}` : ''}$`);

        if (newPower === 0) {
          derivedTerms.push(this.formatSignedTerm(newCoeff, '', derivedTerms.length === 0));
        } else if (newPower === 1) {
          derivedTerms.push(this.formatSignedTerm(newCoeff, 'x', derivedTerms.length === 0));
        } else {
          derivedTerms.push(this.formatSignedTerm(newCoeff, `x^${newPower}`, derivedTerms.length === 0));
        }
      }

      const resultStr = derivedTerms.length > 0 ? derivedTerms.join(' ') : '0';
      const latex = `\\frac{d}{dx}\\left[${expr}\\right] = ${resultStr}`;

      return {
        success: true,
        result: resultStr.replace(/\^2/g, '²').replace(/\^3/g, '³'),
        latex,
        steps,
      };
    } catch {
      return { success: false, result: '', error: 'Could not symbolically differentiate expression.' };
    }
  }

  /**
   * Indefinite polynomial integral (Antiderivative + C)
   */
  public static integrate(expr: string): EvaluationResult {
    const clean = expr.trim().toLowerCase().replace(/\s+/g, '');
    if (!clean) {
      return { success: false, result: '', error: 'Please enter a valid expression in x.' };
    }

    if (clean === 'sin(x)') return { success: true, result: '-cos(x) + C', latex: '\\int \\sin(x)\\,dx = -\\cos(x) + C' };
    if (clean === 'cos(x)') return { success: true, result: 'sin(x) + C', latex: '\\int \\cos(x)\\,dx = \\sin(x) + C' };
    if (clean === 'e^x' || clean === 'exp(x)') return { success: true, result: 'e^x + C', latex: '\\int e^x\\,dx = e^x + C' };

    try {
      const terms = this.parsePolynomialTerms(clean);
      const intTerms: string[] = [];
      const steps: string[] = [`Apply power rule of integration: $\\int ax^n \\, dx = \\frac{a}{n+1} x^{n+1}$`];

      for (const term of terms) {
        let coeff = 1;
        let power = 0;

        if (term === '1/x' || term === '+1/x') {
          coeff = 1;
          power = -1;
        } else if (term === '-1/x') {
          coeff = -1;
          power = -1;
        } else if (term.endsWith('/x')) {
          const numPart = term.replace('/x', '');
          coeff = parseFloat(numPart) || 1;
          power = -1;
        } else if (term.includes('x^')) {
          const [cPart, pPart] = term.split('x^');
          if (cPart === '' || cPart === '+') coeff = 1;
          else if (cPart === '-') coeff = -1;
          else coeff = parseFloat(cPart);
          power = parseFloat(pPart.replace(/[()]/g, ''));
        } else if (term.includes('x')) {
          const cPart = term.replace('x', '');
          if (cPart === '' || cPart === '+') coeff = 1;
          else if (cPart === '-') coeff = -1;
          else coeff = parseFloat(cPart);
          power = 1;
        } else {
          coeff = parseFloat(term);
          power = 0;
        }

        // Special case: integral of x^-1 is ln|x|
        if (power === -1) {
          const lnBody = '\\ln|x|';
          const lnStr = coeff === 1 ? lnBody : coeff === -1 ? `-${lnBody}` : `${coeff}${lnBody}`;
          steps.push(`$\\int (${term}) \\, dx = ${lnStr}$ (logarithmic integration for $x^{-1}$)`);
          intTerms.push(this.formatSignedTerm(coeff, lnBody, intTerms.length === 0));
          continue;
        }

        const newPower = power + 1;
        const newCoeff = coeff / newPower;
        const formattedCoeff = formatNumberOutput(newCoeff, 3);
        const absFormatted = formatNumberOutput(Math.abs(newCoeff), 3);

        steps.push(`$\\int (${term}) \\, dx = \\frac{${coeff}}{${newPower}} x^{${newPower}} = ${formattedCoeff}x^{${newPower}}$`);

        const body = newPower === 1 ? 'x' : `x^${newPower}`;
        intTerms.push(this.formatSignedTerm(newCoeff, body, intTerms.length === 0, absFormatted));
      }

      intTerms.push('+ C');
      const resultStr = intTerms.join(' ');
      const latex = `\\int \\left(${expr}\\right)\\,dx = ${resultStr}`;

      return {
        success: true,
        result: resultStr,
        latex,
        steps,
      };
    } catch {
      return { success: false, result: '', error: 'Could not symbolically integrate expression.' };
    }
  }

  /**
   * Definite integral using Simpson's Rule
   */
  public static definiteIntegral(expr: string, a: number, b: number): EvaluationResult {
    if (isNaN(a) || isNaN(b) || !Number.isFinite(a) || !Number.isFinite(b)) {
      return { success: false, result: '', error: 'Limits a and b must be valid finite numbers.' };
    }

    const n = 1000; // Even number of intervals
    const h = (b - a) / n;
    const fa = defaultEvaluator.evaluateAt(expr, a);
    const fb = defaultEvaluator.evaluateAt(expr, b);

    if (isNaN(fa) || !Number.isFinite(fa) || isNaN(fb) || !Number.isFinite(fb)) {
      return { success: false, result: '', error: 'Function is undefined or infinite at the boundary limits.' };
    }

    let sum = fa + fb;

    for (let i = 1; i < n; i++) {
      const x = a + i * h;
      const val = defaultEvaluator.evaluateAt(expr, x);
      if (isNaN(val) || !Number.isFinite(val)) {
        return { success: false, result: '', error: `Function undefined or discontinuous at x = ${formatNumberOutput(x, 4)}` };
      }
      sum += i % 2 === 0 ? 2 * val : 4 * val;
    }

    const area = (h / 3) * sum;
    if (isNaN(area) || !Number.isFinite(area)) {
      return { success: false, result: '', error: 'Definite integral diverged or evaluated to an undefined value.' };
    }

    const rounded = formatNumberOutput(area, 6);

    return {
      success: true,
      result: `${rounded}`,
      numericResult: area,
      latex: `\\int_{${a}}^{${b}} (${expr})\\,dx \\approx ${rounded}`,
      steps: [
        `Definite integral limits: $[a, b] = [${a}, ${b}]$`,
        `Evaluated using Simpson's 1/3 Rule with $N = 1000$ intervals:`,
        `$\\text{Result} = ${rounded}$`,
      ],
    };
  }

  /**
   * Evaluate limit as x -> c
   */
  public static evaluateLimit(expr: string, c: number): EvaluationResult {
    if (isNaN(c) || !Number.isFinite(c)) {
      return { success: false, result: '', error: 'Limit point c must be a valid finite number.' };
    }

    // Try direct substitution first
    const direct = defaultEvaluator.evaluateAt(expr, c);
    if (!isNaN(direct) && Number.isFinite(direct)) {
      return {
        success: true,
        result: `${formatNumberOutput(direct, 4)}`,
        numericResult: direct,
        latex: `\\lim_{x \\to ${c}} \\left(${expr}\\right) = ${formatNumberOutput(direct, 4)}`,
        steps: [
          `Direct substitution at $x = ${c}$:`,
          `$f(${c}) = ${formatNumberOutput(direct, 4)}$`,
        ],
      };
    }

    // Limit from left and right using numerical approach (e.g. c - 1e-5, c + 1e-5)
    const leftVal = defaultEvaluator.evaluateAt(expr, c - 1e-5);
    const rightVal = defaultEvaluator.evaluateAt(expr, c + 1e-5);

    if (isNaN(leftVal) || isNaN(rightVal) || !Number.isFinite(leftVal) || !Number.isFinite(rightVal)) {
      return {
        success: false,
        result: 'Does Not Exist',
        error: `Limit does not exist at x = ${c}: function is undefined or unbounded in the neighborhood.`,
        latex: `\\lim_{x \\to ${c}} \\left(${expr}\\right) = \\text{Does Not Exist}`,
      };
    }

    if (Math.abs(leftVal - rightVal) < 1e-3) {
      const avg = (leftVal + rightVal) / 2;
      return {
        success: true,
        result: `${formatNumberOutput(avg, 4)}`,
        numericResult: avg,
        latex: `\\lim_{x \\to ${c}} \\left(${expr}\\right) \\approx ${formatNumberOutput(avg, 4)}`,
        steps: [
          `Direct substitution gives indeterminate form (0/0 or undefined).`,
          `Left-hand limit: $\\lim_{x \\to ${c}^-} f(x) \\approx ${formatNumberOutput(leftVal, 4)}$`,
          `Right-hand limit: $\\lim_{x \\to ${c}^+} f(x) \\approx ${formatNumberOutput(rightVal, 4)}$`,
          `Both side limits match $\\implies L = ${formatNumberOutput(avg, 4)}$`,
        ],
      };
    }

    return {
      success: false,
      result: 'Does Not Exist',
      error: `Limit does not exist at x = ${c}: Left limit (${formatNumberOutput(leftVal, 2)}) != Right limit (${formatNumberOutput(rightVal, 2)})`,
      latex: `\\lim_{x \\to ${c}} \\left(${expr}\\right) = \\text{Does Not Exist}`,
    };
  }
}
