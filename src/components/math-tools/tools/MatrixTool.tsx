/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Matrix, MatrixService } from '../../../services/math/matrixService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface MatrixToolProps {
  initialSubTool?: 'calc' | 'det-inv';
}

export const MatrixTool: React.FC<MatrixToolProps> = ({ initialSubTool = 'det-inv' }) => {
  const [size, setSize] = useState<2 | 3 | 4>(2);
  const [activeOp, setActiveOp] = useState<
    'det' | 'inv' | 'transpose' | 'rank' | 'add' | 'sub' | 'mul' | 'scalar'
  >(initialSubTool === 'det-inv' ? 'det' : 'mul');

  const [scalarK, setScalarK] = useState(2);

  const [matrixA, setMatrixA] = useState<Matrix>([
    [1, 2],
    [3, 4],
  ]);

  const [matrixB, setMatrixB] = useState<Matrix>([
    [2, 0],
    [1, 3],
  ]);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleResize = (newSize: 2 | 3 | 4) => {
    setSize(newSize);
    const newA: Matrix = Array.from({ length: newSize }, (_, r) =>
      Array.from({ length: newSize }, (_, c) => (r === c ? 1 : 0))
    );
    const newB: Matrix = Array.from({ length: newSize }, (_, r) =>
      Array.from({ length: newSize }, (_, c) => (r === c ? 2 : 1))
    );
    setMatrixA(newA);
    setMatrixB(newB);
    setResult(null);
  };

  const handleCellChange = (
    mat: 'A' | 'B',
    row: number,
    col: number,
    val: number
  ) => {
    if (mat === 'A') {
      const copy = matrixA.map((r) => [...r]);
      copy[row][col] = val;
      setMatrixA(copy);
    } else {
      const copy = matrixB.map((r) => [...r]);
      copy[row][col] = val;
      setMatrixB(copy);
    }
  };

  const handleExecute = () => {
    let res: EvaluationResult;
    let desc = '';

    switch (activeOp) {
      case 'det':
        res = MatrixService.determinant(matrixA);
        desc = `Determinant |A| (${size}×${size})`;
        break;
      case 'inv':
        res = MatrixService.inverse(matrixA);
        desc = `Inverse A⁻¹ (${size}×${size})`;
        break;
      case 'transpose': {
        const trans = MatrixService.transpose(matrixA);
        desc = `Transpose Aᵀ (${size}×${size})`;
        res = {
          success: true,
          result: MatrixService.toPlainText(trans),
          latex: `A^T = ${MatrixService.toLatex(trans)}`,
          steps: ['Swap rows and columns: $(A^T)_{ij} = A_{ji}$'],
        };
        break;
      }
      case 'rank': {
        const rankVal = MatrixService.rank(matrixA);
        desc = `Rank of A (${size}×${size})`;
        res = {
          success: true,
          result: `Rank = ${rankVal}`,
          numericResult: rankVal,
          latex: `\\text{rank}(A) = ${rankVal}`,
          steps: [`Row-echelon reduction reveals ${rankVal} non-zero pivot rows.`],
        };
        break;
      }
      case 'add':
        res = MatrixService.add(matrixA, matrixB);
        desc = `A + B (${size}×${size})`;
        break;
      case 'sub':
        res = MatrixService.subtract(matrixA, matrixB);
        desc = `A - B (${size}×${size})`;
        break;
      case 'mul':
        res = MatrixService.multiply(matrixA, matrixB);
        desc = `A × B (${size}×${size})`;
        break;
      case 'scalar': {
        const sc = MatrixService.scalarMultiply(matrixA, scalarK);
        desc = `${scalarK} · A (${size}×${size})`;
        res = {
          success: true,
          result: MatrixService.toPlainText(sc),
          latex: `${scalarK}A = ${MatrixService.toLatex(sc)}`,
          steps: [`Multiply every element $A_{ij}$ by ${scalarK}`],
        };
        break;
      }
    }

    setResult(res);
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'matrix-calculator',
        toolName: 'Matrix Operations',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const isBinaryOp = ['add', 'sub', 'mul'].includes(activeOp);

  return (
    <div id="matrix-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Matrices Input */}
      <div className="lg:col-span-7 space-y-4">
        {/* Controls Bar: Dimension & Operations */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Dimensions:</span>
              {[2, 3, 4].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleResize(sz as any)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                    size === sz
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const idMat: Matrix = Array.from({ length: size }, (_, r) =>
                    Array.from({ length: size }, (_, c) => (r === c ? 1 : 0))
                  );
                  setMatrixA(idMat);
                }}
                className="text-xs text-indigo-600 hover:underline"
              >
                Set Identity
              </button>
            </div>
          </div>

          {/* Operation selector pills */}
          <div className="flex flex-wrap gap-1 pt-1">
            {[
              { id: 'det', label: 'Determinant |A|' },
              { id: 'inv', label: 'Inverse A⁻¹' },
              { id: 'transpose', label: 'Transpose Aᵀ' },
              { id: 'rank', label: 'Rank' },
              { id: 'add', label: 'A + B' },
              { id: 'sub', label: 'A − B' },
              { id: 'mul', label: 'A × B' },
              { id: 'scalar', label: 'k · A' },
            ].map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setActiveOp(op.id as any)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeOp === op.id
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          {activeOp === 'scalar' && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 font-semibold">Scalar multiplier k:</span>
              <input
                type="number"
                value={scalarK}
                onChange={(e) => setScalarK(Number(e.target.value))}
                className="w-20 px-2 py-1 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
              />
            </div>
          )}
        </div>

        {/* Matrix Grids */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Matrix A */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              <span>Matrix A ({size}×{size})</span>
              <span className="text-[10px] text-slate-400 font-mono">Row × Col</span>
            </span>

            <div
              className="grid gap-1.5 p-2 bg-slate-50 dark:bg-slate-850 rounded-lg border border-slate-200/80 dark:border-slate-800"
              style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            >
              {matrixA.map((row, r) =>
                row.map((val, c) => (
                  <input
                    key={`A-${r}-${c}`}
                    type="number"
                    value={val}
                    onChange={(e) => handleCellChange('A', r, c, Number(e.target.value))}
                    className="w-full text-center py-2 text-sm font-mono font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                  />
                ))
              )}
            </div>
          </div>

          {/* Matrix B (only if binary op) */}
          {isBinaryOp ? (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                <span>Matrix B ({size}×{size})</span>
                <span className="text-[10px] text-slate-400 font-mono">Row × Col</span>
              </span>

              <div
                className="grid gap-1.5 p-2 bg-slate-50 dark:bg-slate-850 rounded-lg border border-slate-200/80 dark:border-slate-800"
                style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
              >
                {matrixB.map((row, r) =>
                  row.map((val, c) => (
                    <input
                      key={`B-${r}-${c}`}
                      type="number"
                      value={val}
                      onChange={(e) => handleCellChange('B', r, c, Number(e.target.value))}
                      className="w-full text-center py-2 text-sm font-mono font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 flex flex-col justify-center text-center p-6 text-xs text-slate-400">
              Unary operation active: using Matrix A for calculation. Select A+B, A-B, or A×B to enable second matrix.
            </div>
          )}
        </div>

        {/* Compute Button */}
        <div className="flex justify-end">
          <button
            type="button"
            id="matrix-compute-btn"
            onClick={handleExecute}
            className="px-6 py-2.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
          >
            Compute Matrix Operation
          </button>
        </div>
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Matrix Calculator"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'matrix-calculator',
                'Matrix Operations',
                inputDesc,
                result.result,
                result.steps,
                result.latex
              );
            }
          }}
        />
      </div>
    </div>
  );
};
