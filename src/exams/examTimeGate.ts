/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ExamWindowState = 'open' | 'before' | 'ended';

export interface ExamWindowStatus {
  state: ExamWindowState;
  startMs: number | null;
  endMs: number | null;
  secondsUntilStart: number;
  secondsUntilEnd: number;
}

/**
 * Computes exam start/end window status from scheduledDate (YYYY-MM-DD),
 * scheduledTime (HH:mm), and duration (minutes).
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

  const timePart = scheduledTime && /^\d{1,2}:\d{2}$/.test(scheduledTime.trim())
    ? scheduledTime.trim().padStart(5, '0')
    : '00:00';
  const startMs = Date.parse(`${scheduledDate}T${timePart}:00`);

  if (!Number.isFinite(startMs)) {
    return { state: 'open', startMs: null, endMs: null, secondsUntilStart: 0, secondsUntilEnd: 0 };
  }

  // If no scheduledTime was set, keep the exam open for the entire scheduled day
  const durationMs = scheduledTime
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
