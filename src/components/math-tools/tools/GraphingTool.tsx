/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { defaultEvaluator, formatNumberOutput } from '../../../services/math/expressionEvaluator';

export const GraphingTool: React.FC = () => {
  const [f1Expr, setF1Expr] = useState('x^2 - 4');
  const [f2Expr, setF2Expr] = useState('2x');
  const [showF2, setShowF2] = useState(false);

  const [xMin, setXMin] = useState(-6);
  const [xMax, setXMax] = useState(6);
  const [yMin, setYMin] = useState(-6);
  const [yMax, setYMax] = useState(6);

  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Table of Values
  const [tablePoints, setTablePoints] = useState<Array<{ x: number; y1: number | null; y2: number | null }>>([]);

  const drawGraph = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Coordinate transforms
    const toCanvasX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toCanvasY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

    const originX = toCanvasX(0);
    const originY = toCanvasY(0);

    // Draw Grid lines
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;

    const stepX = (xMax - xMin) > 20 ? 5 : (xMax - xMin) > 10 ? 2 : 1;
    const stepY = (yMax - yMin) > 20 ? 5 : (yMax - yMin) > 10 ? 2 : 1;

    for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax; x += stepX) {
      const cx = toCanvasX(x);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();
    }

    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      const cy = toCanvasY(y);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();
    }

    // Draw Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;

    // X Axis
    if (originY >= 0 && originY <= height) {
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(width, originY);
      ctx.stroke();
    }

    // Y Axis
    if (originX >= 0 && originX <= width) {
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, height);
      ctx.stroke();
    }

    // Axis Labels & Ticks
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax; x += stepX) {
      if (Math.abs(x) < 0.001) continue;
      const cx = toCanvasX(x);
      const cy = Math.min(Math.max(originY + 4, 12), height - 16);
      ctx.fillText(x.toString(), cx, cy);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      if (Math.abs(y) < 0.001) continue;
      const cy = toCanvasY(y);
      const cx = Math.min(Math.max(originX - 6, 24), width - 6);
      ctx.fillText(y.toString(), cx, cy);
    }

    // Function 1 (Indigo curve)
    plotFunction(ctx, f1Expr, '#4f46e5', 2.5, toCanvasX, toCanvasY, width);

    // Function 2 (Emerald curve, if enabled)
    if (showF2 && f2Expr.trim()) {
      plotFunction(ctx, f2Expr, '#059669', 2, toCanvasX, toCanvasY, width);
    }
  };

  const plotFunction = (
    ctx: CanvasRenderingContext2D,
    expr: string,
    color: string,
    thickness: number,
    toX: (x: number) => number,
    toY: (y: number) => number,
    width: number
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();

    let isDrawing = false;
    const steps = width * 1.5;
    const dx = (xMax - xMin) / steps;

    for (let i = 0; i <= steps; i++) {
      const x = xMin + i * dx;
      try {
        const y = defaultEvaluator.evaluateAt(expr, x);
        if (Number.isFinite(y) && !isNaN(y)) {
          const cx = toX(x);
          const cy = toY(y);

          // Discontinuity check (e.g. asymptotes)
          if (cy < -1000 || cy > ctx.canvas.height + 1000) {
            isDrawing = false;
            continue;
          }

          if (!isDrawing) {
            ctx.moveTo(cx, cy);
            isDrawing = true;
          } else {
            ctx.lineTo(cx, cy);
          }
        } else {
          isDrawing = false;
        }
      } catch {
        isDrawing = false;
      }
    }
    ctx.stroke();
  };

  // Re-render graph on dependencies
  useEffect(() => {
    drawGraph();
    generateTable();
  }, [f1Expr, f2Expr, showF2, xMin, xMax, yMin, yMax]);

  const generateTable = () => {
    const pts: Array<{ x: number; y1: number | null; y2: number | null }> = [];
    const step = 1;
    const start = Math.max(Math.floor(xMin), -5);
    const end = Math.min(Math.ceil(xMax), 5);

    for (let x = start; x <= end; x += step) {
      let y1: number | null = null;
      let y2: number | null = null;
      try {
        const val1 = defaultEvaluator.evaluateAt(f1Expr, x);
        if (Number.isFinite(val1) && !isNaN(val1)) y1 = val1;
      } catch {
        y1 = null;
      }

      if (showF2 && f2Expr.trim()) {
        try {
          const val2 = defaultEvaluator.evaluateAt(f2Expr, x);
          if (Number.isFinite(val2) && !isNaN(val2)) y2 = val2;
        } catch {
          y2 = null;
        }
      }
      pts.push({ x, y1, y2 });
    }
    setTablePoints(pts);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const scaledX = cx * scaleX;
    const scaledY = cy * scaleY;

    const mathX = xMin + (scaledX / canvas.width) * (xMax - xMin);
    const mathY = yMax - (scaledY / canvas.height) * (yMax - yMin);

    setHoverCoord({ x: mathX, y: mathY });
  };

  const handleZoom = (factor: number) => {
    const rangeX = (xMax - xMin) * factor;
    const rangeY = (yMax - yMin) * factor;
    const midX = (xMax + xMin) / 2;
    const midY = (yMax + yMin) / 2;

    setXMin(midX - rangeX / 2);
    setXMax(midX + rangeX / 2);
    setYMin(midY - rangeY / 2);
    setYMax(midY + rangeY / 2);
  };

  const handleResetZoom = () => {
    setXMin(-6);
    setXMax(6);
    setYMin(-6);
    setYMax(6);
  };

  return (
    <div id="graphing-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Canvas & Controls */}
      <div className="lg:col-span-8 space-y-4">
        {/* Function Inputs Bar */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          {/* Function 1 */}
          <div className="flex items-center gap-2">
            <span className="w-16 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              f₁(x) =
            </span>
            <input
              type="text"
              value={f1Expr}
              onChange={(e) => setF1Expr(e.target.value)}
              placeholder="e.g. x^2 - 4 or sin(x)"
              className="flex-1 px-3 py-1.5 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850"
            />
          </div>

          {/* Function 2 */}
          {showF2 && (
            <div className="flex items-center gap-2">
              <span className="w-16 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                f₂(x) =
              </span>
              <input
                type="text"
                value={f2Expr}
                onChange={(e) => setF2Expr(e.target.value)}
                placeholder="e.g. 2x"
                className="flex-1 px-3 py-1.5 text-sm font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850"
              />
            </div>
          )}

          {/* Quick Controls & Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-400 font-medium">Presets:</span>
              {[
                { label: 'Quadratic', expr1: 'x^2 - 4', expr2: '2x' },
                { label: 'Sine', expr1: 'sin(x)', expr2: 'cos(x)' },
                { label: 'Cubic', expr1: 'x^3 - 3x', expr2: '3x^2 - 3' },
                { label: 'Exponential', expr1: 'e^x', expr2: 'x + 1' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setF1Expr(p.expr1);
                    setF2Expr(p.expr2);
                  }}
                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:text-indigo-600 hover:border-indigo-400"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowF2(!showF2)}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              {showF2 ? '− Remove f₂(x)' : '+ Add 2nd Function'}
            </button>
          </div>
        </div>

        {/* Canvas Stage */}
        <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white shadow-2xs overflow-hidden">
          <canvas
            ref={canvasRef}
            width={700}
            height={440}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverCoord(null)}
            className="w-full h-auto block cursor-crosshair"
          />

          {/* Hover Coordinate Overlay */}
          {hoverCoord && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-900/80 text-white font-mono text-[11px] shadow-sm backdrop-blur-xs">
              x: {formatNumberOutput(hoverCoord.x, 2)}, y: {formatNumberOutput(hoverCoord.y, 2)}
            </div>
          )}

          {/* Zoom & Range controls overlay */}
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/90 dark:bg-slate-900/90 p-1 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm backdrop-blur-xs">
            <button
              type="button"
              title="Zoom In"
              onClick={() => handleZoom(0.8)}
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Zoom Out"
              onClick={() => handleZoom(1.25)}
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Reset View"
              onClick={handleResetZoom}
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Range Adjustment Inputs */}
        <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">X Range:</span>
            <input
              type="number"
              value={xMin}
              onChange={(e) => setXMin(Number(e.target.value))}
              className="w-14 px-2 py-1 rounded border bg-white dark:bg-slate-900 font-mono"
            />
            <span className="text-slate-400">to</span>
            <input
              type="number"
              value={xMax}
              onChange={(e) => setXMax(Number(e.target.value))}
              className="w-14 px-2 py-1 rounded border bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Y Range:</span>
            <input
              type="number"
              value={yMin}
              onChange={(e) => setYMin(Number(e.target.value))}
              className="w-14 px-2 py-1 rounded border bg-white dark:bg-slate-900 font-mono"
            />
            <span className="text-slate-400">to</span>
            <input
              type="number"
              value={yMax}
              onChange={(e) => setYMax(Number(e.target.value))}
              className="w-14 px-2 py-1 rounded border bg-white dark:bg-slate-900 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Right Column: Table of Values & Function Legend */}
      <div className="lg:col-span-4 space-y-4">
        {/* Legend Card */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Active Plot Curves
          </span>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-600" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">f₁(x):</span>
              <span className="font-mono text-indigo-600 font-bold">{f1Expr}</span>
            </div>
            {showF2 && f2Expr.trim() && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-600" />
                <span className="font-semibold text-slate-700 dark:text-slate-300">f₂(x):</span>
                <span className="font-mono text-emerald-600 font-bold">{f2Expr}</span>
              </div>
            )}
          </div>
        </div>

        {/* Table of Values */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Sample Table of Values (x, y)
          </span>

          <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden max-h-80 overflow-y-auto">
            <table className="w-full text-xs text-center font-mono">
              <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0">
                <tr>
                  <th className="p-2">x</th>
                  <th className="p-2 text-indigo-600">f₁(x)</th>
                  {showF2 && <th className="p-2 text-emerald-600">f₂(x)</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tablePoints.map((pt) => (
                  <tr key={pt.x} className="hover:bg-slate-50/50">
                    <td className="p-2 font-bold text-slate-700 dark:text-slate-300">{pt.x}</td>
                    <td className="p-2 text-indigo-600 font-semibold">
                      {pt.y1 !== null ? formatNumberOutput(pt.y1, 3) : '—'}
                    </td>
                    {showF2 && (
                      <td className="p-2 text-emerald-600 font-semibold">
                        {pt.y2 !== null ? formatNumberOutput(pt.y2, 3) : '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
