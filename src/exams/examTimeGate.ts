/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const EXAM_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';

export type ExamWindowState = 'open' | 'before' | 'ended';

export interface ExamWindowStatus {
  state: ExamWindowState;
  startMs: number | null;
  endMs: number | null;
  secondsUntilStart: number;
  secondsUntilEnd: number;
}

/**
 * Parses a YYYY-MM-DD date and optional HH:mm time explicitly in Asia/Kolkata (+05:30),
 * avoiding ambiguous UTC vs local browser Date parsing.
 */
export function parseIstDateTimeMs(scheduledDate: string, scheduledTime?: string): number {
  const datePart = String(scheduledDate).trim();
  const timePart =
    scheduledTime && /^\d{1,2}:\d{2}$/.test(scheduledTime.trim())
      ? scheduledTime.trim().padStart(5, '0')
      : '00:00';
  return Date.parse(`${datePart}T${timePart}:00${IST_OFFSET}`);
}

/**
 * Formats an ISO timestamp or epoch ms explicitly in Asia/Kolkata timezone.
 */
export function formatIstDateTime(
  value?: string | number | Date,
  options?: Intl.DateTimeFormatOptions
): string {
  if (value === undefined || value === null || value === '') return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    timeZone: EXAM_TIMEZONE,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    ...options,
  });
}

/**
 * Computes exam start/end window status explicitly in Asia/Kolkata timezone.
 * Returns 'open' if no valid schedule is configured.
 */
export function getExamWindowStatus(
  scheduledDate?: string,
  scheduledTime?: string,
  durationMinutes = 60,
  nowMs = Date.now()
): ExamWindowStatus {
  if (!scheduledDate) {
    return { state: 'open', startMs: null, endMs: null, secondsUntilStart: 0, secondsUntilEnd: 0 };
  }

  const startMs = parseIstDateTimeMs(scheduledDate, scheduledTime);
  if (!Number.isFinite(startMs)) {
    return { state: 'open', startMs: null, endMs: null, secondsUntilStart: 0, secondsUntilEnd: 0 };
  }

  const hasExplicitTime = Boolean(scheduledTime && /^\d{1,2}:\d{2}$/.test(scheduledTime.trim()));
  const durationMs = hasExplicitTime
    ? Math.max(1, Number(durationMinutes) || 60) * 60 * 1000
    : 24 * 60 * 60 * 1000;
  const endMs = startMs + durationMs;

  if (nowMs < startMs) {
    return {
      state: 'before',
      startMs,
      endMs,
      secondsUntilStart: Math.max(0, Math.ceil((startMs - nowMs) / 1000)),
      secondsUntilEnd: Math.max(0, Math.ceil((endMs - nowMs) / 1000)),
    };
  }

  if (nowMs > endMs) {
    return {
      state: 'ended',
      startMs,
      endMs,
      secondsUntilStart: 0,
      secondsUntilEnd: 0,
    };
  }

  return {
    state: 'open',
    startMs,
    endMs,
    secondsUntilStart: 0,
    secondsUntilEnd: Math.max(0, Math.ceil((endMs - nowMs) / 1000)),
  };
}

export function formatCountdown(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(sec / 86400);
  const hrs = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const s = sec % 60;

  if (days > 0) {
    return `${days}d ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  }
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
