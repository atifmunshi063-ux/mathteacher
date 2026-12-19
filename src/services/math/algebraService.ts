/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput, decimalToFraction } from './expressionEvaluator';
import { EvaluationResult } from './types';

export interface QuadraticResult extends EvaluationResult {
  a: number;
  b: number;
  c: number;
  discriminant: number;
  natureOfRoots: 'two-real' | 'repeated-real' | 'complex';
  roots: {
    r1: string;
    r2: string;
  };
  vertex: {
    h: number;
    k: number;
  };
  factoredForm?: string;
}

export interface SimultaneousResult extends EvaluationResult {
  x: number;
  y: number;
  xStr: string;
  yStr: string;
  determinant: number;
  type: 'unique' | 'infinite' | 'none';
}

export class AlgebraService {
  /**
   * Solves linear equation ax + b = c
   */
  public static solveLinear(a: number, b: number, c: number): EvaluationResult {
    if (isNaN(a) || isNaN(b) || isNaN(c)) {
      return { success: false, result: '', error: 'Coefficients must be valid numbers.' };
    }

    const steps: string[] = [];
    const eqLatex = `${a !== 1 ? (a === -1 ? '-' : a) : ''}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${c}`;
    steps.push(`Given equation: $${eqLatex}$`);

    if (a === 0) {
      if (b === c) {
        return {
          success: true,
          result: 'Infinitely many solutions (Identity 0 = 0)',
          latex: 'x \\in \\mathbb{R}',
          steps: [...steps, `$${b} = ${c}$ is always true. Thus, every real number $x$ is a solution.`],
        };
      } else {
        return {
          success: false,
          result: 'No solution (Inconsistent)',
          latex: '\\emptyset',
          error: `Contradiction: $${b} \\neq ${c}$. The equation has no solution.`,
          steps: [...steps, `$0x + ${b} = ${c} \\implies ${b} = ${c}$, which is impossible.`],
        };
      }
    }

    const rhs = c - b;
    steps.push(`Subtract ${b} from both sides: $${a}x = ${c} - (${b}) = ${rhs}$`);

    const x = rhs / a;
    steps.push(`Divide both sides by ${a}: $x = \\frac{${rhs}}{${a}} = ${formatNumberOutput(x)}$`);

    const frac = decimalToFraction(x);
    const exactStr = frac && frac.den > 1 ? `${frac.num}/${frac.den}` : formatNumberOutput(x);
    const latex = frac && frac.den > 1
      ? `x = \\frac{${frac.num}}{${frac.den}} \\approx ${formatNumberOutput(x)}`
      : `x = ${formatNumberOutput(x)}`;

    return {
      success: true,
      result: `x = ${exactStr}`,
      exactResult: exactStr,
      numericResult: x,
      latex,
      steps,
    };
  }

  /**
   * Solves quadratic equation ax² + bx + c = 0
   */
  public static solveQuadratic(a: number, b: number, c: number): QuadraticResult {
    if (isNaN(a) || isNaN(b) || isNaN(c)) {
      return {
        success: false,
        result: '',
        error: 'Coefficients must be valid numbers.',
        a: 0,
        b: 0,
        c: 0,
        discriminant: 0,
        natureOfRoots: 'two-real',
        roots: { r1: '', r2: '' },
        vertex: { h: 0, k: 0 },
      };
    }

    if (a === 0) {
      const linear = this.solveLinear(b, c, 0);
      return {
        ...linear,
        a,
        b,
        c,
        discriminant: 0,
        natureOfRoots: 'two-real',
        roots: { r1: linear.result, r2: linear.result },
        vertex: { h: 0, k: 0 },
      };
    }

    const steps: string[] = [];
    const eqLatex = `${a !== 1 ? (a === -1 ? '-' : a) : ''}x^2 ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}x ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = 0`;
    steps.push(`Standard Form: $${eqLatex}$`);
    steps.push(`Coefficients: $a = ${a},\\; b = ${b},\\; c = ${c}$`);

    // Discriminant Delta = b^2 - 4ac
    const discriminant = b * b - 4 * a * c;
    steps.push(
      `Compute Discriminant ($\\Delta$): $\\Delta = b^2 - 4ac = (${b})^2 - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${discriminant}$`
    );

    // Vertex (h, k)
    const h = -b / (2 * a);
    const k = c - (b * b) / (4 * a);
    steps.push(`Vertex / Extremum point: $(h, k) = \\left(-\\frac{b}{2a}, c - \\frac{b^2}{4a}\\right) = (${formatNumberOutput(h)}, ${formatNumberOutput(k)})$`);

    if (discriminant > 0) {
      // Two distinct real roots
      const sqrtD = Math.sqrt(discriminant);
      const r1 = (-b + sqrtD) / (2 * a);
      const r2 = (-b - sqrtD) / (2 * a);

      steps.push(
        `Since $\\Delta = ${discriminant} > 0$, the equation has **two distinct real roots**.`
      );
      steps.push(
        `Quadratic formula: $x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} = \\frac{-(${b}) \\pm \\sqrt{${discriminant}}}{2(${a})}$`
      );
      steps.push(`$x_1 = \\frac{${-b} + ${formatNumberOutput(sqrtD)}}{${2 * a}} = ${formatNumberOutput(r1)}$`);
      steps.push(`$x_2 = \\frac{${-b} - ${formatNumberOutput(sqrtD)}}{${2 * a}} = ${formatNumberOutput(r2)}$`);

      const r1Frac = decimalToFraction(r1);
      const r2Frac = decimalToFraction(r2);
      const r1Str = r1Frac && r1Frac.den > 1 ? `${r1Frac.num}/${r1Frac.den}` : formatNumberOutput(r1);
      const r2Str = r2Frac && r2Frac.den > 1 ? `${r2Frac.num}/${r2Frac.den}` : formatNumberOutput(r2);

      const factored = `(x - ${formatNumberOutput(r1)})(x - ${formatNumberOutput(r2)}) = 0`;

      return {
        success: true,
        result: `x₁ = ${r1Str},  x₂ = ${r2Str}`,
        exactResult: `x₁ = ${r1Str}, x₂ = ${r2Str}`,
        latex: `x_1 = ${r1Str},\\quad x_2 = ${r2Str}`,
        a,
        b,
        c,
        discriminant,
        natureOfRoots: 'two-real',
        roots: { r1: r1Str, r2: r2Str },
        vertex: { h, k },
        factoredForm: factored,
        steps,
      };
    } else if (discriminant === 0) {
      // One repeated root
      const r = -b / (2 * a);
      steps.push(
        `Since $\\Delta = 0$, the equation has **one repeated real root** (double root).`
      );
      steps.push(`$x = -\\frac{b}{2a} = -\\frac{${b}}{2(${a})} = ${formatNumberOutput(r)}$`);

      const rFrac = decimalToFraction(r);
      const rStr = rFrac && rFrac.den > 1 ? `${rFrac.num}/${rFrac.den}` : formatNumberOutput(r);

      return {
        success: true,
        result: `x = ${rStr} (repeated)`,
        exactResult: `x = ${rStr}`,
        latex: `x = ${rStr}\\quad (\\text{double root})`,
        a,
        b,
        c,
        discriminant,
        natureOfRoots: 'repeated-real',
        roots: { r1: rStr, r2: rStr },
        vertex: { h, k },
        factoredForm: `(x - ${formatNumberOutput(r)})^2 = 0`,
        steps,
      };
    } else {
      // Complex roots
      const realPart = -b / (2 * a);
      const imagPart = Math.sqrt(-discriminant) / (2 * Math.abs(a));

      steps.push(
        `Since $\\Delta = ${discriminant} < 0$, the equation has **two complex conjugate roots**.`
      );
      steps.push(
        `$x = \\frac{-b \\pm i\\sqrt{|\\Delta|}}{2a} = \\frac{-(${b}) \\pm i\\sqrt{${-discriminant}}}{${2 * a}}$`
      );
      steps.push(
        `$x = ${formatNumberOutput(realPart)} \\pm ${formatNumberOutput(imagPart)}i$`
      );

      const r1 = `${formatNumberOutput(realPart)} + ${formatNumberOutput(imagPart)}i`;
      const r2 = `${formatNumberOutput(realPart)} - ${formatNumberOutput(imagPart)}i`;

      return {
        success: true,
        result: `x = ${formatNumberOutput(realPart)} ± ${formatNumberOutput(imagPart)}i`,
        exactResult: `x = ${formatNumberOutput(realPart)} ± ${formatNumberOutput(imagPart)}i`,
        latex: `x = ${formatNumberOutput(realPart)} \\pm ${formatNumberOutput(imagPart)}i`,
        a,
        b,
        c,
        discriminant,
        natureOfRoots: 'complex',
        roots: { r1, r2 },
        vertex: { h, k },
        steps,
      };
    }
  }

  /**
   * Solves 2-variable simultaneous equations:
   * a1*x + b1*y = c1
   * a2*x + b2*y = c2
   */
  public static solveSimultaneous(
    a1: number,
    b1: number,
    c1: number,
    a2: number,
    b2: number,
    c2: number
  ): SimultaneousResult {
    const steps: string[] = [];
    steps.push(`System of Equations:`);
    steps.push(`(1) $${a1}x ${b1 >= 0 ? `+ ${b1}` : `- ${Math.abs(b1)}`}y = ${c1}$`);
    steps.push(`(2) $${a2}x ${b2 >= 0 ? `+ ${b2}` : `- ${Math.abs(b2)}`}y = ${c2}$`);

    // Determinants (Cramer's Rule)
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;

    steps.push(
      `Main coefficient determinant $D = \\begin{vmatrix} ${a1} & ${b1} \\\\ ${a2} & ${b2} \\end{vmatrix} = (${a1})(${b2}) - (${a2})(${b1}) = ${D}$`
    );

    if (Math.abs(D) < 1e-12) {
      if (Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12) {
        steps.push(
          `Since $D = 0$ and $D_x = D_y = 0$, both lines are coincident.`
        );
        return {
          success: true,
          result: 'Infinitely many solutions (dependent system)',
          latex: '\\text{Infinitely many solutions}',
          x: 0,
          y: 0,
          xStr: 'Infinitely many',
          yStr: 'Infinitely many',
          determinant: 0,
          type: 'infinite',
          steps,
        };
      } else {
        steps.push(
          `Since $D = 0$ but $D_x \\neq 0$ or $D_y \\neq 0$, the lines are parallel and never intersect.`
        );
        return {
          success: false,
          result: 'No solution (Inconsistent parallel lines)',
          latex: '\\emptyset',
          error: 'The system has no solution. Lines are parallel.',
          x: 0,
          y: 0,
          xStr: 'None',
          yStr: 'None',
          determinant: 0,
          type: 'none',
          steps,
        };
      }
    }

    steps.push(
      `$D_x = \\begin{vmatrix} ${c1} & ${b1} \\\\ ${c2} & ${b2} \\end{vmatrix} = (${c1})(${b2}) - (${c2})(${b1}) = ${Dx}$`
    );
    steps.push(
      `$D_y = \\begin{vmatrix} ${a1} & ${c1} \\\\ ${a2} & ${c2} \\end{vmatrix} = (${a1})(${c2}) - (${a2})(${c1}) = ${Dy}$`
    );

    const x = Dx / D;
    const y = Dy / D;

    steps.push(`Cramer's Rule: $x = \\frac{D_x}{D} = \\frac{${Dx}}{${D}} = ${formatNumberOutput(x)}$`);
    steps.push(`Cramer's Rule: $y = \\frac{D_y}{D} = \\frac{${Dy}}{${D}} = ${formatNumberOutput(y)}$`);

    const xFrac = decimalToFraction(x);
    const yFrac = decimalToFraction(y);
    const xStr = xFrac && xFrac.den > 1 ? `${xFrac.num}/${xFrac.den}` : formatNumberOutput(x);
    const yStr = yFrac && yFrac.den > 1 ? `${yFrac.num}/${yFrac.den}` : formatNumberOutput(y);

    return {
      success: true,
      result: `x = ${xStr},  y = ${yStr}`,
      exactResult: `x = ${xStr}, y = ${yStr}`,
      latex: `x = ${xStr},\\quad y = ${yStr}`,
      x,
      y,
      xStr,
      yStr,
      determinant: D,
      type: 'unique',
      steps,
    };
  }

  /**
   * Polynomial binomial product expansion: (a1*x + b1)(a2*x + b2)
   */
  public static expandBinomial(a1: number, b1: number, a2: number, b2: number): EvaluationResult {
    const a = a1 * a2;
    const b = a1 * b2 + a2 * b1;
    const c = b1 * b2;

    const termA = a === 1 ? 'x^2' : a === -1 ? '-x^2' : a !== 0 ? `${a}x^2` : '';
    const termB = b === 1 ? '+ x' : b === -1 ? '- x' : b > 0 ? `+ ${b}x` : b < 0 ? `- ${Math.abs(b)}x` : '';
    const termC = c > 0 ? `+ ${c}` : c < 0 ? `- ${Math.abs(c)}` : '';

    const expanded = [termA, termB, termC].filter(Boolean).join(' ') || '0';

    const steps = [
      `Expand using FOIL: $(${a1 !== 1 ? a1 : ''}x ${b1 >= 0 ? `+ ${b1}` : `- ${Math.abs(b1)}`})(${a2 !== 1 ? a2 : ''}x ${b2 >= 0 ? `+ ${b2}` : `- ${Math.abs(b2)}`})$`,
      `First: $(${a1}x)(${a2}x) = ${a}x^2$`,
      `Outer: $(${a1}x)(${b2}) = ${a1 * b2}x$`,
      `Inner: $(${b1})(${a2}x) = ${b1 * a2}x$`,
      `Last: $(${b1})(${b2}) = ${c}$`,
      `Combine like terms: $${a}x^2 + (${a1 * b2} + ${b1 * a2})x + ${c} = ${expanded}$`,
    ];

    return {
      success: true,
      result: expanded.replace(/\^2/g, '²'),
      latex: expanded,
      steps,
    };
  }

  /**
   * Linear inequality: ax + b > c (or <, >=, <=)
   */
  public static solveInequality(
    a: number,
    b: number,
    c: number,
    op: '<' | '<=' | '>' | '>='
  ): EvaluationResult {
    if (a === 0) {
      let isTrue = false;
      switch (op) {
        case '<': isTrue = b < c; break;
        case '<=': isTrue = b <= c; break;
        case '>': isTrue = b > c; break;
        case '>=': isTrue = b >= c; break;
        default: isTrue = false;
      }
      return {
        success: true,
        result: isTrue ? 'All real numbers' : 'No solution',
        latex: isTrue ? 'x \\in \\mathbb{R}' : '\\emptyset',
        steps: [`$${b} ${op} ${c}$ is ${isTrue ? 'always true' : 'false'}.`],
      };
    }

    const rhs = c - b;
    let finalOp = op;
    const flips = a < 0;
    if (flips) {
      if (op === '<') finalOp = '>';
      else if (op === '<=') finalOp = '>=';
      else if (op === '>') finalOp = '<';
      else if (op === '>=') finalOp = '<=';
    }

    const val = rhs / a;
    const valStr = formatNumberOutput(val);

    const steps = [
      `Original: $${a}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} ${op} ${c}$`,
      `Subtract ${b} from both sides: $${a}x ${op} ${rhs}$`,
    ];

    if (flips) {
      steps.push(
        `Dividing by negative number ($${a}$) **reverses** the inequality sign from $${op}$ to $${finalOp}$.`
      );
    }
    steps.push(`Result: $x ${finalOp} ${valStr}$`);

    let interval = '';
    if (finalOp === '<') interval = `(-\\infty, ${valStr})`;
    else if (finalOp === '<=') interval = `(-\\infty, ${valStr}]`;
    else if (finalOp === '>') interval = `(${valStr}, \\infty)`;
    else if (finalOp === '>=') interval = `[${valStr}, \\infty)`;

    return {
      success: true,
      result: `x ${finalOp} ${valStr}   (Interval: ${interval.replace(/\\infty/g, '∞')})`,
      latex: `x ${finalOp === '<=' ? '\\le' : finalOp === '>=' ? '\\ge' : finalOp} ${valStr},\\quad x \\in ${interval}`,
      steps,
    };
  }

  public static solveSimultaneous2x2(
    a1: number,
    b1: number,
    c1: number,
    a2: number,
    b2: number,
    c2: number
  ): SimultaneousResult {
    return this.solveSimultaneous(a1, b1, c1, a2, b2, c2);
  }

  public static expandFoil(p: number, q: number): EvaluationResult {
    return this.expandBinomial(1, p, 1, q);
  }

  public static solveLinearInequality(
    a: number,
    b: number,
    op: '<' | '<=' | '>' | '>=',
    c: number
  ): EvaluationResult {
    return this.solveInequality(a, b, c, op);
  }

  public static expandBinomialPower(n: number): EvaluationResult {
    const pow = Math.floor(Math.abs(n));
    if (pow > 12) {
      return { success: false, result: '', error: 'Binomial power must be between 0 and 12.' };
    }

    const nCr = (N: number, R: number): number => {
      if (R < 0 || R > N) return 0;
      if (R === 0 || R === N) return 1;
      let res = 1;
      for (let i = 1; i <= R; i++) {
        res = (res * (N - i + 1)) / i;
      }
      return Math.round(res);
    };

    const terms: string[] = [];
    const latexTerms: string[] = [];
    const steps: string[] = [
      `Binomial Theorem Formula: $(a + b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^k$ for $n = ${pow}$`,
      `Coefficients from Pascal's Triangle (row ${pow}): [${Array.from({ length: pow + 1 }, (_, k) => nCr(pow, k)).join(', ')}]`,
    ];

    for (let k = 0; k <= pow; k++) {
      const coeff = nCr(pow, k);
      const aPow = pow - k;
      const bPow = k;

      let termStr = '';
      let latexStr = '';

      if (coeff !== 1 || (aPow === 0 && bPow === 0)) {
        termStr += coeff;
        latexStr += coeff;
      }

      if (aPow > 1) {
        termStr += `a^${aPow}`;
        latexStr += `a^{${aPow}}`;
      } else if (aPow === 1) {
        termStr += 'a';
        latexStr += 'a';
      }

      if (bPow > 1) {
        termStr += `b^${bPow}`;
        latexStr += `b^{${bPow}}`;
      } else if (bPow === 1) {
        termStr += 'b';
        latexStr += 'b';
      }

      terms.push(termStr);
      latexTerms.push(latexStr);
    }

    const result = terms.join(' + ');
    const latex = `(a + b)^{${pow}} = ${latexTerms.join(' + ')}`;
    steps.push(`Expanded: $${latex}$`);

    return {
      success: true,
      result,
      latex,
      steps,
    };
  }
}
