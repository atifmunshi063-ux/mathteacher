/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createHash } from 'crypto';

export const EXAM_TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET = '+05:30';

export const MAX_ANSWER_KEYS = 200;
export const MAX_ID_LENGTH = 100;
export const MAX_ANSWERS_BYTES = 32 * 1024;
export const MAX_ACTIVITY_EVENTS = 60;
export const MAX_ACTIVITY_DETAIL_LENGTH = 160;
export const MAX_LOCK_REASON_LENGTH = 200;

export const PIN_ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
export const PIN_MAX_ATTEMPTS = 5;

export const ALLOWED_ACTIVITY_TYPES = new Set([
  'exam_started',
  'answer_saved',
  'question_changed',
  'visibility_changed',
  'disconnected',
  'reconnected',
  'exam_submitted',
  'session_timeout',
]);

/**
 * Parses YYYY-MM-DD + optional HH:mm explicitly in Asia/Kolkata (+05:30).
 */
export function parseIstDateTimeMs(scheduledDate, scheduledTime) {
  if (!scheduledDate) return NaN;
  const datePart = String(scheduledDate).trim();
  const rawTime = scheduledTime ? String(scheduledTime).trim() : '';
  const timePart = /^\d{1,2}:\d{2}$/.test(rawTime) ? rawTime.padStart(5, '0') : '00:00';
  return Date.parse(`${datePart}T${timePart}:00${IST_OFFSET}`);
}

/**
 * Computes exam start/end window status explicitly in Asia/Kolkata timezone.
 * Returns { state: 'open' } when no valid schedule is configured.
 */
export function getServerExamWindowState(exam, serverNowMs = Date.now()) {
  const scheduledDate = exam?.scheduledDate || exam?.date;
  if (!scheduledDate) return { state: 'open', startMs: null, endMs: null };

  const rawTime = exam?.scheduledTime ? String(exam.scheduledTime).trim() : '';
  const hasExplicitTime = /^\d{1,2}:\d{2}$/.test(rawTime);
  const startMs = parseIstDateTimeMs(scheduledDate, hasExplicitTime ? rawTime : undefined);
  if (!Number.isFinite(startMs)) return { state: 'open', startMs: null, endMs: null };

  const durationMs = hasExplicitTime
    ? Math.max(1, Number(exam?.duration) || 60) * 60 * 1000
    : 24 * 60 * 60 * 1000;
  const endMs = startMs + durationMs;

  if (serverNowMs < startMs) return { state: 'before', startMs, endMs };
  if (serverNowMs > endMs) return { state: 'ended', startMs, endMs };
  return { state: 'open', startMs, endMs };
}

/**
 * Computes authoritative remaining seconds from server-anchored startedAtMs.
 */
export function computeServerRemainingSeconds(session, defaultDurationSeconds, serverNowMs) {
  const durationSeconds = Number(session?.durationSeconds) || defaultDurationSeconds;
  const extraSeconds = Number(session?.extraSeconds) || 0;
  const startedAtMs = Number(session?.startedAtMs) || (session?.startedAt ? Date.parse(session.startedAt) : NaN);

  if (!Number.isFinite(startedAtMs) || startedAtMs <= 0) {
    return Math.max(0, durationSeconds + extraSeconds);
  }
  const elapsedSeconds = Math.max(0, Math.floor((serverNowMs - startedAtMs) / 1000));
  return Math.max(0, durationSeconds + extraSeconds - elapsedSeconds);
}

/**
 * Validates and sanitizes incoming MCQ answers payload.
 * Returns { valid: true, answers } or { valid: false, error }.
 */
export function validateExamAnswers(rawAnswers, examQuestions) {
  if (rawAnswers === undefined || rawAnswers === null) {
    return { valid: true, answers: null };
  }
  if (typeof rawAnswers !== 'object' || Array.isArray(rawAnswers)) {
    return { valid: false, error: 'Answers must be an object mapping questionId to optionId.' };
  }

  let serializedSize = 0;
  try {
    serializedSize = Buffer.byteLength(JSON.stringify(rawAnswers), 'utf8');
  } catch {
    return { valid: false, error: 'Malformed answers payload.' };
  }

  if (serializedSize > MAX_ANSWERS_BYTES) {
    return { valid: false, error: 'Answers payload exceeds maximum allowed size (32 KB).' };
  }

  const entries = Object.entries(rawAnswers);
  if (entries.length > MAX_ANSWER_KEYS) {
    return { valid: false, error: `Too many answer keys (max ${MAX_ANSWER_KEYS}).` };
  }

  const validQuestionIds =
    Array.isArray(examQuestions) && examQuestions.length > 0
      ? new Set(examQuestions.map((q) => String(q.id)))
      : null;

  const clean = {};
  for (const [qId, optId] of entries) {
    const key = String(qId).trim();
    if (!key || key.length > MAX_ID_LENGTH) {
      return { valid: false, error: 'Invalid question ID length.' };
    }
    if (validQuestionIds && !validQuestionIds.has(key)) {
      return { valid: false, error: `Unknown question ID: ${key}` };
    }
    if (typeof optId !== 'string') {
      return { valid: false, error: `Answer for ${key} must be a string option ID.` };
    }
    const val = optId.trim();
    if (val.length > MAX_ID_LENGTH) {
      return { valid: false, error: `Option ID for ${key} exceeds maximum length.` };
    }
    clean[key] = val;
  }

  return { valid: true, answers: clean };
}

/**
 * Sanitizes incoming activity events and merges with existing log (capped at MAX_ACTIVITY_EVENTS).
 */
export function mergeActivityEvents(existingLog, incomingEvents, fallbackIso) {
  const base = Array.isArray(existingLog) ? existingLog : [];
  if (!Array.isArray(incomingEvents) || incomingEvents.length === 0) {
    return base.slice(-MAX_ACTIVITY_EVENTS);
  }

  const validIncoming = [];
  for (const evt of incomingEvents.slice(-20)) {
    if (!evt || typeof evt !== 'object') continue;
    const type = String(evt.type || '').trim();
    if (!ALLOWED_ACTIVITY_TYPES.has(type)) continue;
    const timestamp =
      typeof evt.timestamp === 'string' && !Number.isNaN(Date.parse(evt.timestamp))
        ? evt.timestamp
        : fallbackIso;
    const detail =
      typeof evt.detail === 'string' && evt.detail.trim()
        ? evt.detail.trim().slice(0, MAX_ACTIVITY_DETAIL_LENGTH)
        : undefined;
    validIncoming.push(detail ? { type, timestamp, detail } : { type, timestamp });
  }

  return [...base, ...validIncoming].slice(-MAX_ACTIVITY_EVENTS);
}

export function sanitizeLockReason(raw) {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, MAX_LOCK_REASON_LENGTH) : undefined;
}

export function sanitizeOfflineDisconnect(raw, defaultDurationSeconds, fallbackIso) {
  if (!raw || typeof raw !== 'object') return null;
  const duration = Number(raw.durationSeconds);
  if (!Number.isFinite(duration) || duration <= 0 || duration > defaultDurationSeconds * 2) {
    return null;
  }
  return {
    startedAt: typeof raw.startedAt === 'string' ? raw.startedAt.slice(0, 64) : fallbackIso,
    endedAt: typeof raw.endedAt === 'string' ? raw.endedAt.slice(0, 64) : fallbackIso,
    durationSeconds: Math.round(duration),
  };
}

/**
 * Deterministic hashed document ID for Firestore PIN attempt tracking.
 */
export function buildPinAttemptDocId(examId, studentId, ip) {
  const normalizedIp = String(ip || 'unknown').split(',')[0].trim();
  const digest = createHash('sha256')
    .update(`${examId}:${studentId}:${normalizedIp}`)
    .digest('hex')
    .slice(0, 32);
  return `pin_${digest}`;
}

/**
 * Checks Firestore-backed PIN rate limit (no reliance on in-memory Map alone).
 */
export async function checkFirestorePinRateLimit(firestore, docId, nowMs) {
  const ref = firestore.collection('exam_pin_attempts').doc(docId);
  const snap = await ref.get();
  if (!snap.exists) return { blocked: false, remaining: PIN_MAX_ATTEMPTS };

  const data = snap.data() || {};
  const expiresAtMs = Number(data.expiresAtMs) || 0;
  if (expiresAtMs <= nowMs) {
    // Expired — clean up asynchronously
    ref.delete().catch(() => {});
    return { blocked: false, remaining: PIN_MAX_ATTEMPTS };
  }

  const count = Number(data.count) || 0;
  if (count >= PIN_MAX_ATTEMPTS) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((expiresAtMs - nowMs) / 1000)),
    };
  }
  return { blocked: false, remaining: PIN_MAX_ATTEMPTS - count };
}

export async function recordFirestoreWrongPin(firestore, docId, nowMs) {
  const ref = firestore.collection('exam_pin_attempts').doc(docId);
  await firestore.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() || {} : null;
    const isExpired = !data || (Number(data.expiresAtMs) || 0) <= nowMs;
    const nextCount = isExpired ? 1 : (Number(data.count) || 0) + 1;
    const expiresAtMs = isExpired ? nowMs + PIN_ATTEMPT_WINDOW_MS : Number(data.expiresAtMs);
    tx.set(ref, {
      count: nextCount,
      expiresAtMs,
      updatedAt: new Date(nowMs).toISOString(),
    });
  });

  // Opportunistic cleanup of expired attempt records (small bounded batch)
  firestore
    .collection('exam_pin_attempts')
    .where('expiresAtMs', '<=', nowMs)
    .limit(10)
    .get()
    .then((qs) => {
      if (qs.empty) return;
      const batch = firestore.batch();
      qs.docs.forEach((d) => batch.delete(d.ref));
      return batch.commit();
    })
    .catch(() => {});
}

export async function clearFirestorePinAttempts(firestore, docId) {
  await firestore.collection('exam_pin_attempts').doc(docId).delete().catch(() => {});
}

/**
 * Strips any legacy base64 selfie data and unnecessary personal fields when returning sessions.
 */
export function stripLegacySelfieFields(session) {
  if (!session || typeof session !== 'object') return session;
  const { selfieSnapshots, selfieSnapshot, ...clean } = session;
  return clean;
}
