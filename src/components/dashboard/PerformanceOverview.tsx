/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, BarChart2, Activity } from 'lucide-react';
import { WEEKLY_PERFORMANCE_DATA } from '../../data/dashboardData';
import { PerformanceDataPoint } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { MathWatermark } from '../common/MathWatermark';

interface PerformanceOverviewProps {
  data?: PerformanceDataPoint[];
}

export const PerformanceOverview: React.FC<PerformanceOverviewProps> = ({
  data = WEEKLY_PERFORMANCE_DATA,
}) => {
  const { theme } = useTheme();
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#e2e8f0';
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#1e293b' : '#e2e8f0';

  const averageScore =
    data && data.length > 0
      ? Math.round(data.reduce((acc, curr) => acc + curr.score, 0) / data.length)
      : 0;

  return (
    <div
      id="performance-overview-panel"
      className="relative group bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xs hover:shadow-xs transition-all duration-200 flex flex-col justify-between overflow-hidden"
    >
      <MathWatermark symbol="x̄" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />

      <div>
        {/* Header with Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Student Performance Overview</span>
              </h3>
              <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200/60 dark:border-emerald-800/60">
                Avg {averageScore}%
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Weekly class assessment averages vs target benchmark (75%)
            </p>
          </div>

          {/* Toggle between Area / Bar Chart */}
          <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium self-start sm:self-auto">
            <button
              onClick={() => setChartType('area')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all ${
                chartType === 'area'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3 h-3" />
              Trend
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all ${
                chartType === 'bar'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <BarChart2 className="w-3 h-3" />
              Bars
            </button>
          </div>
        </div>

        {/* Chart Visualization */}
        <div className="h-60 w-full pt-2">
          {(!data || data.length === 0) ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <BarChart2 className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                No performance analytics yet
              </p>
              <p className="text-[11px] text-slate-400 max-w-xs">
                Performance curves and test averages will automatically plot here as you grade homework and unit tests.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={[40, 100]}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length >= 2) {
                        const current = payload[0].payload as PerformanceDataPoint;
                        return (
                          <div
                            style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                            className="border rounded-lg shadow-xl p-3 text-xs min-w-[140px] animate-in fade-in zoom-in-95 duration-200"
                          >
                            <p className="font-bold text-slate-800 dark:text-slate-200 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                              {label}
                            </p>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                                  <span className="text-slate-500 dark:text-slate-400 font-medium">Marks</span>
                                </div>
                                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                  {current.score}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                  <span className="text-slate-500 dark:text-slate-400 font-medium">Attendance</span>
                                </div>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  {current.attendanceRate}%
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="attendanceRate"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#attendanceGradient)"
                    animationDuration={1500}
                    animationEasing="ease-in-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGradient)"
                    animationDuration={1500}
                    animationEasing="ease-in-out"
                  />
                </AreaChart>
              ) : (
                <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={[40, 100]}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? '#1e293b' : '#f1f5f9', opacity: 0.6 }}
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length >= 2) {
                        const current = payload[0].payload as PerformanceDataPoint;
                        return (
                          <div
                            style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                            className="border rounded-lg shadow-xl p-3 text-xs min-w-[140px] animate-in fade-in zoom-in-95 duration-200"
                          >
                            <p className="font-bold text-slate-800 dark:text-slate-200 mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                              {label}
                            </p>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                                  <span className="text-slate-500 dark:text-slate-400 font-medium">Marks</span>
                                </div>
                                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                  {current.score}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                  <span className="text-slate-500 dark:text-slate-400 font-medium">Attendance</span>
                                </div>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  {current.attendanceRate}%
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="attendanceRate"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    barSize={12}
                    animationDuration={1500}
                    animationEasing="ease-in-out"
                  />
                  <Bar
                    dataKey="score"
                    fill="#4f46e5"
                    radius={[4, 4, 0, 0]}
                    barSize={12}
                    animationDuration={1500}
                    animationEasing="ease-in-out"
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Footer Details */}
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-indigo-600" />
          <span>Calculated from daily diagnostic quizzes</span>
        </div>
        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
          +7.0% Weekly Gain
        </span>
      </div>
    </div>
  );
};
