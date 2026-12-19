/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GeometryService } from '../../../services/math/geometryService';
import { MathResultCard } from '../MathResultCard';
import { MathHistoryService } from '../../../services/math/mathHistoryService';
import { EvaluationResult } from '../../../services/math/types';

interface GeometryToolProps {
  initialSubTool?: 'coord' | '2d' | '3d';
}

export const GeometryTool: React.FC<GeometryToolProps> = ({ initialSubTool = 'coord' }) => {
  const [subTool, setSubTool] = useState<'coord' | '2d' | '3d'>(initialSubTool);

  // Coordinate geometry state
  const [x1, setX1] = useState(2);
  const [y1, setY1] = useState(3);
  const [x2, setX2] = useState(6);
  const [y2, setY2] = useState(6);
  const [ratioM, setRatioM] = useState(1);
  const [ratioN, setRatioN] = useState(2);

  // 2D Shape state
  const [shape2D, setShape2D] = useState<'circle' | 'rectangle' | 'triangle' | 'trapezium'>('circle');
  const [radius, setRadius] = useState(7);
  const [rectL, setRectL] = useState(10);
  const [rectW, setRectW] = useState(6);
  const [triA, setTriA] = useState(3);
  const [triB, setTriB] = useState(4);
  const [triC, setTriC] = useState(5);
  const [trapA, setTrapA] = useState(8);
  const [trapB, setTrapB] = useState(12);
  const [trapH, setTrapH] = useState(5);

  // 3D Shape state
  const [shape3D, setShape3D] = useState<'sphere' | 'cylinder' | 'cone' | 'cuboid'>('sphere');
  const [solidR, setSolidR] = useState(5);
  const [solidH, setSolidH] = useState(10);
  const [cubeL, setCubeL] = useState(6);
  const [cubeW, setCubeW] = useState(4);
  const [cubeH, setCubeH] = useState(5);

  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [inputDesc, setInputDesc] = useState('');

  const handleCalculateCoord = () => {
    const res = GeometryService.pointCalculations(x1, y1, x2, y2);
    setResult(res);
    const desc = `A(${x1}, ${y1}) to B(${x2}, ${y2})`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'coordinate-geometry',
        toolName: 'Coordinate Geometry',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculateSection = () => {
    const res = GeometryService.sectionFormula(x1, y1, x2, y2, ratioM, ratioN);
    setResult(res);
    const desc = `Section P on AB in ratio ${ratioM}:${ratioN}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'coordinate-geometry',
        toolName: 'Section Formula',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculate2D = () => {
    let params: Record<string, number> = {};
    if (shape2D === 'circle') params = { r: radius };
    if (shape2D === 'rectangle') params = { l: rectL, w: rectW };
    if (shape2D === 'triangle') params = { a: triA, b: triB, c: triC };
    if (shape2D === 'trapezium') params = { a: trapA, b: trapB, h: trapH };

    const res = GeometryService.calculate2DShape(shape2D, params);
    setResult(res);
    const desc = `2D Shape: ${shape2D}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'geometry-shapes',
        toolName: '2D Mensuration',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  const handleCalculate3D = () => {
    let params: Record<string, number> = {};
    if (shape3D === 'sphere') params = { r: solidR };
    if (shape3D === 'cylinder') params = { r: solidR, h: solidH };
    if (shape3D === 'cone') params = { r: solidR, h: solidH };
    if (shape3D === 'cuboid') params = { l: cubeL, w: cubeW, h: cubeH };

    const res = GeometryService.calculate3DShape(shape3D, params);
    setResult(res);
    const desc = `3D Solid: ${shape3D}`;
    setInputDesc(desc);

    if (res.success) {
      MathHistoryService.addHistory({
        toolId: 'geometry-shapes',
        toolName: '3D Mensuration',
        input: desc,
        result: res.result,
        steps: res.steps,
        latex: res.latex,
      });
    }
  };

  return (
    <div id="geometry-tool" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Solvers */}
      <div className="lg:col-span-7 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setSubTool('coord');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === 'coord'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Coordinate Geometry
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('2d');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === '2d'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            2D Mensuration
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('3d');
              setResult(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTool === '3d'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            3D Mensuration
          </button>
        </div>

        {/* 1. Coordinate Geometry */}
        {subTool === 'coord' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Coordinate Geometry (2 Points & Line)
              </h4>
              <p className="text-xs text-slate-500">
                Distance $d$, midpoint $M$, slope $m$, line equation, and section ratio formula.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Point A */}
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-lg space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Point A (x₁, y₁)</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={x1}
                    onChange={(e) => setX1(Number(e.target.value))}
                    placeholder="x1"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={y1}
                    onChange={(e) => setY1(Number(e.target.value))}
                    placeholder="y1"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Point B */}
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-lg space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Point B (x₂, y₂)</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={x2}
                    onChange={(e) => setX2(Number(e.target.value))}
                    placeholder="x2"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={y2}
                    onChange={(e) => setY2(Number(e.target.value))}
                    placeholder="y2"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Section Ratio */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold">Section Ratio (m : n):</span>
              <input
                type="number"
                value={ratioM}
                onChange={(e) => setRatioM(Number(e.target.value))}
                className="w-14 px-2 py-1 text-xs font-mono rounded border bg-white dark:bg-slate-900"
              />
              <span>:</span>
              <input
                type="number"
                value={ratioN}
                onChange={(e) => setRatioN(Number(e.target.value))}
                className="w-14 px-2 py-1 text-xs font-mono rounded border bg-white dark:bg-slate-900"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculateSection}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 cursor-pointer"
              >
                Section Point P
              </button>
              <button
                type="button"
                id="calculate-coord-btn"
                onClick={handleCalculateCoord}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute Distance & Slope
              </button>
            </div>
          </div>
        )}

        {/* 2. 2D Mensuration */}
        {subTool === '2d' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                2D Shapes: Area & Perimeter Calculator
              </h4>
              <p className="text-xs text-slate-500">
                Supports Circle, Rectangle, Triangle (Heron&apos;s formula), and Trapezium.
              </p>
            </div>

            <div className="flex gap-2">
              {(['circle', 'rectangle', 'triangle', 'trapezium'] as const).map((sh) => (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setShape2D(sh)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    shape2D === sh
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sh}
                </button>
              ))}
            </div>

            {shape2D === 'circle' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Radius (r)</label>
                <input
                  type="number"
                  min={0.1}
                  value={radius}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            )}

            {shape2D === 'rectangle' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Length (l)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={rectL}
                    onChange={(e) => setRectL(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Width (w)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={rectW}
                    onChange={(e) => setRectW(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
            )}

            {shape2D === 'triangle' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Side a</label>
                  <input
                    type="number"
                    min={0.1}
                    value={triA}
                    onChange={(e) => setTriA(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Side b</label>
                  <input
                    type="number"
                    min={0.1}
                    value={triB}
                    onChange={(e) => setTriB(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Side c</label>
                  <input
                    type="number"
                    min={0.1}
                    value={triC}
                    onChange={(e) => setTriC(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
            )}

            {shape2D === 'trapezium' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Parallel a</label>
                  <input
                    type="number"
                    min={0.1}
                    value={trapA}
                    onChange={(e) => setTrapA(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Parallel b</label>
                  <input
                    type="number"
                    min={0.1}
                    value={trapB}
                    onChange={(e) => setTrapB(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Height h</label>
                  <input
                    type="number"
                    min={0.1}
                    value={trapH}
                    onChange={(e) => setTrapH(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculate2D}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute 2D Area
              </button>
            </div>
          </div>
        )}

        {/* 3. 3D Mensuration */}
        {subTool === '3d' && (
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                3D Solids: Volume & Surface Area
              </h4>
              <p className="text-xs text-slate-500">
                Calculates total surface area, curved surface area, and volume.
              </p>
            </div>

            <div className="flex gap-2">
              {(['sphere', 'cylinder', 'cone', 'cuboid'] as const).map((sh) => (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setShape3D(sh)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    shape3D === sh
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sh}
                </button>
              ))}
            </div>

            {shape3D === 'sphere' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Radius (r)</label>
                <input
                  type="number"
                  min={0.1}
                  value={solidR}
                  onChange={(e) => setSolidR(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                />
              </div>
            )}

            {(shape3D === 'cylinder' || shape3D === 'cone') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Radius (r)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={solidR}
                    onChange={(e) => setSolidR(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Height (h)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={solidH}
                    onChange={(e) => setSolidH(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono font-bold rounded-lg border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
            )}

            {shape3D === 'cuboid' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Length (l)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={cubeL}
                    onChange={(e) => setCubeL(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Width (w)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={cubeW}
                    onChange={(e) => setCubeW(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Height (h)</label>
                  <input
                    type="number"
                    min={0.1}
                    value={cubeH}
                    onChange={(e) => setCubeH(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border bg-slate-50 dark:bg-slate-850"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleCalculate3D}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                Compute 3D Volume
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Output Card */}
      <div className="lg:col-span-5">
        <MathResultCard
          toolName="Geometry Solver"
          inputDescription={inputDesc}
          result={result}
          onSaveCalculation={(title) => {
            if (result && result.success) {
              MathHistoryService.saveCalculation(
                title,
                'geometry-shapes',
                'Geometry Solver',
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
