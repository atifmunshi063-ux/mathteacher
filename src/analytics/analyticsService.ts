/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RevenueData {
  month: string;
  revenue: number;
}

export interface AttendanceTrendData {
  week: string;
  attendance: number;
}

export interface PerformanceData {
  subject: string;
  averageScore: number;
}

export function getRevenueData(): RevenueData[] {
  return [];
}

export function getAttendanceTrendData(): AttendanceTrendData[] {
  return [];
}

export function getPerformanceData(): PerformanceData[] {
  return [];
}
