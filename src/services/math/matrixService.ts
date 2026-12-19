/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatNumberOutput } from './expressionEvaluator.ts';
import type { EvaluationResult } from './types.ts';

export type Matrix = number[][];

export class MatrixService {
  /**
   * Format matrix to LaTeX bmatrix string
   */
  public static toLatex(mat: Matrix): string {
    const rows = mat.map((row) =>
      row.map((val) => formatNumberOutput(val, 4)).join(' & ')
    );
    return `\\begin{bmatrix} ${rows.join(' \\\\ ')} \\end{bmatrix}`;
  }

  /**
   * Format matrix to plain text bracket format
   */
  public static toPlainText(mat: Matrix): string {
    return mat
      .map((row) => `[ ${row.map((val) => formatNumberOutput(val, 4).padStart(4, ' ')).join('  ')} ]`)
      .join('\n');
  }

  /**
   * Transpose matrix
   */
  public static transpose(mat: Matrix): Matrix {
    const rows = mat.length;
    const cols = mat[0]?.length || 0;
    const res: Matrix = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        res[c][r] = mat[r][c];
      }
    }
    return res;
  }

  /**
   * Scalar multiplication k * A
   */
  public static scalarMultiply(mat: Matrix, k: number): Matrix {
    return mat.map((row) => row.map((val) => val * k));
  }

  /**
   * Matrix addition A + B
   */
  public static add(A: Matrix, B: Matrix): EvaluationResult {
    if (A.length !== B.length || A[0].length !== B[0].length) {
      return { success: false, result: '', error: 'Matrix dimensions are incompatible for addition.' };
    }
    const res: Matrix = A.map((row, r) => row.map((val, c) => val + B[r][c]));
    return {
      success: true,
      result: this.toPlainText(res),
      latex: `A + B = ${this.toLatex(res)}`,
      steps: [
        `Adding corresponding elements $A_{ij} + B_{ij}$`,
        `$$${this.toLatex(A)} + ${this.toLatex(B)} = ${this.toLatex(res)}$$`,
      ],
    };
  }

  /**
   * Matrix subtraction A - B
   */
  public static subtract(A: Matrix, B: Matrix): EvaluationResult {
    if (A.length !== B.length || A[0].length !== B[0].length) {
      return { success: false, result: '', error: 'Matrix dimensions are incompatible for subtraction.' };
    }
    const res: Matrix = A.map((row, r) => row.map((val, c) => val - B[r][c]));
    return {
      success: true,
      result: this.toPlainText(res),
      latex: `A - B = ${this.toLatex(res)}`,
      steps: [
        `Subtracting corresponding elements $A_{ij} - B_{ij}$`,
        `$$${this.toLatex(A)} - ${this.toLatex(B)} = ${this.toLatex(res)}$$`,
      ],
    };
  }

  /**
   * Matrix multiplication A * B
   */
  public static multiply(A: Matrix, B: Matrix): EvaluationResult {
    const rowsA = A.length;
    const colsA = A[0]?.length || 0;
    const rowsB = B.length;
    const colsB = B[0]?.length || 0;

    if (colsA !== rowsB) {
      return {
        success: false,
        result: '',
        error: `Matrix dimensions are incompatible: A is ${rowsA}×${colsA}, while B is ${rowsB}×${colsB}. Cols(A) must match Rows(B).`,
      };
    }

    const res: Matrix = Array.from({ length: rowsA }, () => Array(colsB).fill(0));
    for (let r = 0; r < rowsA; r++) {
      for (let c = 0; c < colsB; c++) {
        let sum = 0;
        for (let k = 0; k < colsA; k++) {
          sum += A[r][k] * B[k][c];
        }
        res[r][c] = sum;
      }
    }

    return {
      success: true,
      result: this.toPlainText(res),
      latex: `A \\times B = ${this.toLatex(res)}`,
      steps: [
        `Multiply rows of A by columns of B: $(AB)_{ij} = \\sum_{k=1}^{n} A_{ik} B_{kj}$`,
        `$$${this.toLatex(A)} \\times ${this.toLatex(B)} = ${this.toLatex(res)}$$`,
      ],
    };
  }

  /**
   * Determinant of square matrix
   */
  public static determinant(mat: Matrix): EvaluationResult {
    const n = mat.length;
    if (n === 0 || n !== mat[0]?.length) {
      return { success: false, result: '', error: 'Matrix must be square to compute determinant.' };
    }

    const steps: string[] = [`Matrix $A = ${this.toLatex(mat)}$ (${n}×${n})`];

    if (n === 1) {
      const d = mat[0][0];
      return { success: true, result: `${d}`, numericResult: d, latex: `\\det(A) = ${d}`, steps };
    }

    const EPSILON = 1e-10;

    if (n === 2) {
      const a = mat[0][0];
      const b = mat[0][1];
      const c = mat[1][0];
      const d = mat[1][1];
      let det = a * d - b * c;
      if (Math.abs(det) < EPSILON) det = 0;
      steps.push(`For a 2×2 matrix: $|A| = ad - bc = (${a})(${d}) - (${b})(${c}) = ${formatNumberOutput(det, 4)}$`);
      return {
        success: true,
        result: `|A| = ${formatNumberOutput(det, 4)}`,
        numericResult: det,
        latex: `\\det(A) = ${formatNumberOutput(det, 4)}`,
        steps,
      };
    }

    if (n === 3) {
      // 3x3 expansion along row 1
      const a = mat[0][0], b = mat[0][1], c = mat[0][2];
      const m1 = mat[1][1] * mat[2][2] - mat[1][2] * mat[2][1];
      const m2 = mat[1][0] * mat[2][2] - mat[1][2] * mat[2][0];
      const m3 = mat[1][0] * mat[2][1] - mat[1][1] * mat[2][0];
      let det = a * m1 - b * m2 + c * m3;
      if (Math.abs(det) < EPSILON) det = 0;

      steps.push(`Cofactor expansion along 1st row:`);
      steps.push(`$|A| = ${a}(${m1}) - (${b})(${m2}) + (${c})(${m3}) = ${formatNumberOutput(det, 4)}$`);

      return {
        success: true,
        result: `|A| = ${formatNumberOutput(det, 4)}`,
        numericResult: det,
        latex: `\\det(A) = ${formatNumberOutput(det, 4)}`,
        steps,
      };
    }

    // Larger square matrices (LU decomposition or Gaussian elimination determinant)
    const copy = mat.map((r) => [...r]);
    let det = 1;
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(copy[j][i]) > Math.abs(copy[pivot][i])) {
          pivot = j;
        }
      }
      if (Math.abs(copy[pivot][i]) < 1e-12) {
        return {
          success: true,
          result: `|A| = 0`,
          numericResult: 0,
          latex: `\\det(A) = 0`,
          steps: [...steps, 'Matrix has linearly dependent rows, determinant is 0.'],
        };
      }
      if (pivot !== i) {
        const temp = copy[i];
        copy[i] = copy[pivot];
        copy[pivot] = temp;
        det = -det;
      }
      det *= copy[i][i];
      for (let j = i + 1; j < n; j++) {
        const factor = copy[j][i] / copy[i][i];
        for (let k = i; k < n; k++) {
          copy[j][k] -= factor * copy[i][k];
        }
      }
    }

    return {
      success: true,
      result: `|A| = ${formatNumberOutput(det, 4)}`,
      numericResult: det,
      latex: `\\det(A) = ${formatNumberOutput(det, 4)}`,
      steps: [...steps, `Computed via Gaussian upper triangularization: $\\det(A) = ${formatNumberOutput(det, 4)}$`],
    };
  }

  /**
   * Matrix inverse
   */
  public static inverse(mat: Matrix): EvaluationResult {
    const n = mat.length;
    if (n === 0 || n !== mat[0]?.length) {
      return { success: false, result: '', error: 'Matrix must be square to compute inverse.' };
    }

    const detRes = this.determinant(mat);
    const det = detRes.numericResult ?? 0;

    if (Math.abs(det) < 1e-12) {
      return {
        success: false,
        result: 'Singular Matrix',
        error: 'Matrix is singular (determinant is zero) and cannot be inverted.',
        latex: '\\text{Matrix is singular, } \\det(A) = 0',
      };
    }

    if (n === 1) {
      if (Math.abs(mat[0][0]) < 1e-12) {
        return {
          success: false,
          result: 'Singular Matrix',
          error: 'Matrix is singular (determinant is zero) and cannot be inverted.',
          latex: '\\text{Matrix is singular, } \\det(A) = 0',
        };
      }
      const inv = 1 / mat[0][0];
      const invMat: Matrix = [[inv]];
      return {
        success: true,
        result: this.toPlainText(invMat),
        latex: `A^{-1} = \\begin{bmatrix} ${formatNumberOutput(inv, 4)} \\end{bmatrix}`,
        steps: [`Scalar inverse: $\\frac{1}{${mat[0][0]}} = ${formatNumberOutput(inv, 4)}$`],
      };
    }

    if (n === 2) {
      const a = mat[0][0], b = mat[0][1], c = mat[1][0], d = mat[1][1];
      const invMat: Matrix = [
        [d / det, -b / det],
        [-c / det, a / det],
      ];

      return {
        success: true,
        result: this.toPlainText(invMat),
        latex: `A^{-1} = \\frac{1}{${det}} \\begin{bmatrix} ${d} & ${-b} \\\\ ${-c} & ${a} \\end{bmatrix} = ${this.toLatex(invMat)}`,
        steps: [
          `Determinant $|A| = ${det}$`,
          `Adjugate matrix $\\text{adj}(A) = \\begin{bmatrix} ${d} & ${-b} \\\\ ${-c} & ${a} \\end{bmatrix}$`,
          `Formula $A^{-1} = \\frac{1}{|A|} \\text{adj}(A)$`,
        ],
      };
    }

    // Gauss-Jordan elimination for n >= 3
    const aug: Matrix = mat.map((row, i) => [
      ...row,
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
    ]);

    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(aug[j][i]) > Math.abs(aug[pivot][i])) {
          pivot = j;
        }
      }
      if (Math.abs(aug[pivot][i]) < 1e-12) {
        return {
          success: false,
          result: 'Singular Matrix',
          error: 'Matrix is singular and does not have an inverse.',
        };
      }
      if (pivot !== i) {
        const temp = aug[i];
        aug[i] = aug[pivot];
        aug[pivot] = temp;
      }
      const div = aug[i][i];
      for (let k = 0; k < 2 * n; k++) aug[i][k] /= div;

      for (let j = 0; j < n; j++) {
        if (j !== i) {
          const factor = aug[j][i];
          for (let k = 0; k < 2 * n; k++) {
            aug[j][k] -= factor * aug[i][k];
          }
        }
      }
    }

    const invMat: Matrix = aug.map((row) => row.slice(n));
    return {
      success: true,
      result: this.toPlainText(invMat),
      latex: `A^{-1} = ${this.toLatex(invMat)}`,
      steps: [
        `Determinant $\\det(A) = ${formatNumberOutput(det, 4)}$ (non-zero)`,
        `Row-reduced augmented matrix $[A \\mid I] \\to [I \\mid A^{-1}]$ via Gauss-Jordan elimination.`,
        `$$A^{-1} = ${this.toLatex(invMat)}$$`,
      ],
    };
  }

  /**
   * Matrix rank
   */
  public static rank(mat: Matrix): number {
    const rows = mat.length;
    const cols = mat[0]?.length || 0;
    const copy = mat.map((r) => [...r]);
    let rank = 0;

    for (let col = 0; col < cols && rank < rows; col++) {
      let pivot = rank;
      while (pivot < rows && Math.abs(copy[pivot][col]) < 1e-10) {
        pivot++;
      }
      if (pivot < rows) {
        const temp = copy[rank];
        copy[rank] = copy[pivot];
        copy[pivot] = temp;

        for (let r = rank + 1; r < rows; r++) {
          const factor = copy[r][col] / copy[rank][col];
          for (let c = col; c < cols; c++) {
            copy[r][c] -= factor * copy[rank][c];
          }
        }
        rank++;
      }
    }
    return rank;
  }

  /**
   * Invert a square matrix directly or throw if singular
   */
  public static invertMatrix(mat: Matrix): Matrix {
    const n = mat.length;
    if (n === 0 || n !== mat[0]?.length) {
      throw new Error('Matrix must be square to compute inverse.');
    }
    const detRes = this.determinant(mat);
    const det = detRes.numericResult ?? 0;
    if (Math.abs(det) < 1e-12) {
      throw new Error('Matrix is singular (determinant is zero) and cannot be inverted.');
    }
    const invRes = this.inverse(mat);
    if (!invRes.success) {
      throw new Error(invRes.error || 'Matrix is singular (determinant is zero) and cannot be inverted.');
    }
    // Return row-reduced result matrix
    if (n === 1) {
      return [[1 / mat[0][0]]];
    }
    if (n === 2) {
      const a = mat[0][0], b = mat[0][1], c = mat[1][0], d = mat[1][1];
      return [
        [d / det, -b / det],
        [-c / det, a / det],
      ];
    }
    const aug: Matrix = mat.map((row, i) => [
      ...row,
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
    ]);
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(aug[j][i]) > Math.abs(aug[pivot][i])) pivot = j;
      }
      if (Math.abs(aug[pivot][i]) < 1e-12) {
        throw new Error('Matrix is singular (determinant is zero) and cannot be inverted.');
      }
      if (pivot !== i) {
        const temp = aug[i];
        aug[i] = aug[pivot];
        aug[pivot] = temp;
      }
      const div = aug[i][i];
      for (let k = 0; k < 2 * n; k++) aug[i][k] /= div;
      for (let j = 0; j < n; j++) {
        if (j !== i) {
          const factor = aug[j][i];
          for (let k = 0; k < 2 * n; k++) aug[j][k] -= factor * aug[i][k];
        }
      }
    }
    return aug.map((row) => row.slice(n));
  }

  /**
   * Solve system of linear equations A * X = B using Cramer's rule
   */
  public static solveCramer(A: Matrix, B: number[]): EvaluationResult {
    const n = A.length;
    if (n === 0 || n !== A[0]?.length) {
      return { success: false, result: '', error: 'Coefficient matrix A must be square to apply Cramer’s rule.' };
    }
    if (B.length !== n) {
      return { success: false, result: '', error: `Constants vector B must have ${n} entries.` };
    }

    const detMainRes = this.determinant(A);
    const det = detMainRes.numericResult ?? 0;

    if (Math.abs(det) < 1e-12) {
      return {
        success: false,
        result: 'No Unique Solution',
        error: 'Matrix is singular (determinant is zero) and cannot be inverted.',
        latex: '\\det(A) = 0 \\implies \\text{Singular coefficient matrix}',
        steps: [
          `Determinant $D = \\det(A) = 0$.`,
          `Since $\\det(A) = 0$, Cramer's rule cannot be applied (matrix is singular).`,
        ],
      };
    }

    const steps: string[] = [
      `Coefficient matrix $A = ${this.toLatex(A)}$`,
      `Main determinant $D = \\det(A) = ${formatNumberOutput(det, 4)}$`,
    ];

    const solutions: number[] = [];
    for (let i = 0; i < n; i++) {
      const Ai = A.map((row, r) => row.map((val, c) => (c === i ? B[r] : val)));
      const detAiRes = this.determinant(Ai);
      const detAi = detAiRes.numericResult ?? 0;
      const xi = detAi / det;
      solutions.push(xi);
      steps.push(`Replaced column ${i + 1} with vector $B$: $D_{${i + 1}} = ${formatNumberOutput(detAi, 4)}$`);
      steps.push(`Variable $x_{${i + 1}} = \\frac{D_{${i + 1}}}{D} = \\frac{${formatNumberOutput(detAi, 4)}}{${formatNumberOutput(det, 4)}} = ${formatNumberOutput(xi, 4)}$`);
    }

    const solStr = solutions.map((val, idx) => `x_{${idx + 1}} = ${formatNumberOutput(val, 4)}`).join(', ');

    return {
      success: true,
      result: solStr,
      latex: solStr,
      steps,
    };
  }
}
