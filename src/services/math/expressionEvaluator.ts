/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AngleMode, PrecisionSetting, EvaluationResult } from './types.ts';

// Clean float precision issues (e.g., 0.1 + 0.2 = 0.3)
export function roundToPrecision(num: number, decimals: PrecisionSetting = 6): number {
  if (!Number.isFinite(num)) return num;
  const factor = Math.pow(10, decimals);
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

export function formatNumberOutput(num: number, decimals: PrecisionSetting = 6): string {
  if (isNaN(num)) return 'Undefined';
  if (!Number.isFinite(num)) return num > 0 ? 'Infinity' : '-Infinity';
  const rounded = roundToPrecision(num, decimals);
  // Remove unnecessary trailing zeroes after decimal
  return Number(rounded.toFixed(decimals)).toString();
}

// Convert decimal to simplified fraction if clean
export function decimalToFraction(val: number, maxDenominator: number = 1000): { num: number; den: number } | null {
  if (!Number.isFinite(val)) return null;
  const sign = val < 0 ? -1 : 1;
  const absVal = Math.abs(val);

  // Check integer
  if (Math.abs(absVal - Math.round(absVal)) < 1e-9) {
    return { num: sign * Math.round(absVal), den: 1 };
  }

  let bestNum = Math.round(absVal);
  let bestDen = 1;
  let bestError = Math.abs(absVal - bestNum / bestDen);

  for (let den = 1; den <= maxDenominator; den++) {
    const num = Math.round(absVal * den);
    const error = Math.abs(absVal - num / den);
    if (error < bestError) {
      bestNum = num;
      bestDen = den;
      bestError = error;
      if (error < 1e-9) break;
    }
  }

  if (bestError < 1e-6 && bestDen > 1 && bestDen <= maxDenominator) {
    return { num: sign * bestNum, den: bestDen };
  }
  return null;
}

// Factorial calculation
export function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n === 0 || n === 1) return 1;
  if (n > 170) return Infinity; // JS double limit
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export type TokenType =
  | 'NUMBER'
  | 'IDENTIFIER'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA';

export interface Token {
  type: TokenType;
  value: string;
}

export class SafeExpressionEvaluator {
  private angleMode: AngleMode;
  private precision: PrecisionSetting;

  constructor(angleMode: AngleMode = 'DEG', precision: PrecisionSetting = 6) {
    this.angleMode = angleMode;
    this.precision = precision;
  }

  public setAngleMode(mode: AngleMode) {
    this.angleMode = mode;
  }

  public setAngleUnit(mode: AngleMode) {
    this.angleMode = mode;
  }

  public setPrecision(p: PrecisionSetting) {
    this.precision = p;
  }

  public tokenize(expr: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    const s = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi');

    while (i < s.length) {
      const c = s[i];

      // Whitespace
      if (/\s/.test(c)) {
        i++;
        continue;
      }

      // Numbers
      if (/[0-9]/.test(c) || (c === '.' && i + 1 < s.length && /[0-9]/.test(s[i + 1]))) {
        let numStr = '';
        while (i < s.length && (/[0-9.]/.test(s[i]) || (s[i].toLowerCase() === 'e' && i + 1 < s.length && /[0-9+-]/.test(s[i + 1])))) {
          numStr += s[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: numStr });
        continue;
      }

      // Identifiers / function names
      if (/[a-zA-Z_]/.test(c)) {
        let id = '';
        while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
          id += s[i];
          i++;
        }
        tokens.push({ type: 'IDENTIFIER', value: id.toLowerCase() });
        continue;
      }

      // Operators
      if ('+-*/%^!'.includes(c)) {
        tokens.push({ type: 'OP', value: c });
        i++;
        continue;
      }

      // Parentheses
      if (c === '(') {
        tokens.push({ type: 'LPAREN', value: '(' });
        i++;
        continue;
      }
      if (c === ')') {
        tokens.push({ type: 'RPAREN', value: ')' });
        i++;
        continue;
      }

      // Comma
      if (c === ',') {
        tokens.push({ type: 'COMMA', value: ',' });
        i++;
        continue;
      }

      // Unknown character
      throw new Error(`Unexpected character '${c}' in expression.`);
    }

    return tokens;
  }

  public evaluate(
    expression: string,
    variables: Record<string, number> = {}
  ): EvaluationResult {
    try {
      if (!expression || !expression.trim()) {
        return {
          success: false,
          result: '',
          error: 'Please enter a valid mathematical expression.',
        };
      }

      const tokens = this.tokenize(expression);
      if (tokens.length === 0) {
        return { success: false, result: '', error: 'Empty expression.' };
      }

      let pos = 0;

      // Recursive descent parsing
      const parseExpression = (): number => parseAddition();

      const parseAddition = (): number => {
        let left = parseMultiplication();
        while (pos < tokens.length && (tokens[pos].value === '+' || tokens[pos].value === '-')) {
          const op = tokens[pos].value;
          pos++;
          const right = parseMultiplication();
          if (op === '+') left += right;
          else left -= right;
        }
        return left;
      };

      const parseMultiplication = (): number => {
        let left = parsePower();
        while (
          pos < tokens.length &&
          (tokens[pos].value === '*' || tokens[pos].value === '/' || tokens[pos].value === '%')
        ) {
          const op = tokens[pos].value;
          pos++;
          const right = parsePower();
          if (op === '*') left *= right;
          else if (op === '/') {
            if (Math.abs(right) < 1e-15) throw new Error('Division by zero is not allowed.');
            left /= right;
          } else if (op === '%') {
            if (Math.abs(right) < 1e-15) throw new Error('Modulo by zero is not allowed.');
            left %= right;
          }
        }
        return left;
      };

      const parsePower = (): number => {
        let left = parseFactorial();
        if (pos < tokens.length && tokens[pos].value === '^') {
          pos++;
          const right = parsePower(); // Right associative
          left = Math.pow(left, right);
        }
        return left;
      };

      const parseFactorial = (): number => {
        let left = parseUnary();
        while (pos < tokens.length && tokens[pos].value === '!') {
          pos++;
          const fact = factorial(left);
          if (isNaN(fact)) throw new Error(`Cannot compute factorial of ${left}.`);
          if (fact === Infinity) throw new Error(`Factorial of ${left} exceeds calculation limits (maximum 170).`);
          left = fact;
        }
        return left;
      };

      const parseUnary = (): number => {
        if (pos < tokens.length && tokens[pos].value === '-') {
          pos++;
          return -parseUnary();
        }
        if (pos < tokens.length && tokens[pos].value === '+') {
          pos++;
          return parseUnary();
        }
        return parsePrimary();
      };

      const parsePrimary = (): number => {
        if (pos >= tokens.length) {
          throw new Error('Unexpected end of expression.');
        }

        const token = tokens[pos];

        // Number
        if (token.type === 'NUMBER') {
          pos++;
          const val = parseFloat(token.value);
          if (isNaN(val)) throw new Error(`Invalid number: ${token.value}`);
          return val;
        }

        // Parentheses
        if (token.type === 'LPAREN') {
          pos++;
          const val = parseExpression();
          if (pos >= tokens.length || tokens[pos].type !== 'RPAREN') {
            throw new Error('Missing closing parenthesis.');
          }
          pos++;
          return val;
        }

        // Identifiers (functions or constants)
        if (token.type === 'IDENTIFIER') {
          const name = token.value;
          pos++;

          // Check if variable
          if (name in variables) {
            return variables[name];
          }

          // Named constants
          if (name === 'pi') return Math.PI;
          if (name === 'e') return Math.E;
          if (name === 'ans' && 'ans' in variables) return variables['ans'];

          // Function call
          if (pos < tokens.length && tokens[pos].type === 'LPAREN') {
            pos++; // consume '('
            const args: number[] = [];
            if (pos < tokens.length && tokens[pos].type !== 'RPAREN') {
              args.push(parseExpression());
              while (pos < tokens.length && tokens[pos].type === 'COMMA') {
                pos++;
                args.push(parseExpression());
              }
            }
            if (pos >= tokens.length || tokens[pos].type !== 'RPAREN') {
              throw new Error(`Missing closing parenthesis for function ${name}`);
            }
            pos++; // consume ')'
            return this.applyFunction(name, args);
          }

          throw new Error(`Unknown variable or function '${name}'.`);
        }

        throw new Error(`Unexpected token '${token.value}'.`);
      };

      const numericVal = parseExpression();

      if (pos < tokens.length) {
        throw new Error(`Unexpected token at position ${pos}: '${tokens[pos].value}'.`);
      }

      if (isNaN(numericVal)) {
        return {
          success: false,
          result: 'Undefined',
          error: 'Expression evaluated to NaN (undefined).',
        };
      }

      // Check exact representation
      let exactStr = '';
      let latexStr = '';
      const frac = decimalToFraction(numericVal);
      if (frac && frac.den > 1) {
        exactStr = `${frac.num}/${frac.den}`;
        latexStr = `\\frac{${frac.num}}{${frac.den}} \\approx ${formatNumberOutput(numericVal, this.precision)}`;
      } else {
        exactStr = formatNumberOutput(numericVal, this.precision);
        latexStr = exactStr;
      }

      return {
        success: true,
        result: formatNumberOutput(numericVal, this.precision),
        numericResult: roundToPrecision(numericVal, this.precision),
        exactResult: exactStr,
        latex: latexStr,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid mathematical expression.';
      return {
        success: false,
        result: 'Error',
        error: msg,
      };
    }
  }

  private applyFunction(name: string, args: number[]): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const toDeg = (rad: number) => (rad * 180) / Math.PI;

    if (args.length === 0) throw new Error(`Function ${name} requires arguments.`);
    const x = args[0];

    switch (name) {
      case 'sin': {
        const rad = this.angleMode === 'DEG' ? toRad(x) : x;
        // Fix sin(180) = 0
        const sinVal = Math.sin(rad);
        return Math.abs(sinVal) < 1e-12 ? 0 : sinVal;
      }
      case 'cos': {
        const rad = this.angleMode === 'DEG' ? toRad(x) : x;
        // Fix cos(90) = 0
        const cosVal = Math.cos(rad);
        return Math.abs(cosVal) < 1e-12 ? 0 : cosVal;
      }
      case 'tan': {
        const rad = this.angleMode === 'DEG' ? toRad(x) : x;
        const cosVal = Math.cos(rad);
        if (Math.abs(cosVal) < 1e-12) {
          throw new Error('tan is undefined at odd multiples of 90° (π/2).');
        }
        const tanVal = Math.tan(rad);
        return Math.abs(tanVal) < 1e-12 ? 0 : tanVal;
      }
      case 'asin': {
        if (x < -1 || x > 1) throw new Error('asin argument must be in [-1, 1].');
        const res = Math.asin(x);
        return this.angleMode === 'DEG' ? toDeg(res) : res;
      }
      case 'acos': {
        if (x < -1 || x > 1) throw new Error('acos argument must be in [-1, 1].');
        const res = Math.acos(x);
        return this.angleMode === 'DEG' ? toDeg(res) : res;
      }
      case 'atan': {
        const res = Math.atan(x);
        return this.angleMode === 'DEG' ? toDeg(res) : res;
      }
      case 'sqrt': {
        if (x < 0) throw new Error('Square root of negative number has no real solution.');
        return Math.sqrt(x);
      }
      case 'cbrt':
        return Math.cbrt(x);
      case 'log': // base 10
      case 'log10': {
        if (x <= 0) throw new Error('Logarithm argument must be positive.');
        return Math.log10(x);
      }
      case 'ln': {
        if (x <= 0) throw new Error('Natural logarithm argument must be positive.');
        return Math.log(x);
      }
      case 'exp':
        return Math.exp(x);
      case 'abs':
        return Math.abs(x);
      case 'floor':
        return Math.floor(x);
      case 'ceil':
        return Math.ceil(x);
      case 'round':
        return Math.round(x);
      case 'pow': {
        if (args.length < 2) throw new Error('pow(base, exp) requires 2 arguments.');
        return Math.pow(args[0], args[1]);
      }
      case 'mod': {
        if (args.length < 2) throw new Error('mod(a, b) requires 2 arguments.');
        if (args[1] === 0) throw new Error('Modulo by zero is not allowed.');
        return args[0] % args[1];
      }
      default:
        throw new Error(`Unsupported function '${name}'.`);
    }
  }

  // Quick evaluation for single variable functions f(x)
  public evaluateAt(expr: string, x: number): number {
    if (isNaN(x) || !Number.isFinite(x)) {
      return NaN;
    }
    const res = this.evaluate(expr, { x });
    if (!res.success || res.numericResult === undefined || isNaN(res.numericResult) || !Number.isFinite(res.numericResult)) {
      return NaN;
    }
    return res.numericResult;
  }
}

export const defaultEvaluator = new SafeExpressionEvaluator('DEG', 6);
