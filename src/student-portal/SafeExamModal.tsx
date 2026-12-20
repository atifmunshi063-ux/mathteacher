/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  ShieldAlert,
  Clock,
  AlertTriangle,
  Maximize2,
  Lock,
  CheckCircle2,
  RotateCcw,
  Loader2,
  WifiOff,
  Monitor,
  Camera,
  MousePointer2,
  KeyRound,
  CloudOff,
  Check,
} from 'lucide-react';
import { QuestionPaperItem } from '../exams/types';
import {
  startOrResumeStudentExamSession,
  syncStudentExamSession,
  fetchProtectedExamPaper,
  subscribeToLiveExam,
  getOrCreateDeviceId,
  createExamSessionToken,
} from '../exams/examService';
import {
  getShuffledQuestionsForStudent,
  mapShuffledAnswerToCanonical,
} from '../exams/examShuffle';
import { Student } from '../students/types';
import { ProtectedPdfViewer } from './ProtectedPdfViewer';

interface SafeExamModalProps {
  exam: QuestionPaperItem;
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_MAX_GRACE_STRIKES = 3;
const HEARTBEAT_INTERVAL_SECONDS = 12;

const getFullscreenElement = (): Element | null => {
  const doc = document as any;
  return (
    document.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
};

const requestDocFullscreen = async (): Promise<boolean> => {
  const el = document.documentElement as any;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
    if (el.mozRequestFullScreen) {
      await el.mozRequestFullScreen();
      return true;
    }
    if (el.msRequestFullscreen) {
      await el.msRequestFullscreen();
      return true;
    }
  } catch {
    // Fullscreen blocked or unsupported
  }
  return false;
};

const formatLiveWatermarkTime = (date: Date): string =>
  date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

const isDesktopDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);
  if (isMobileUa) return false;
  return window.matchMedia?.('(pointer: fine)').matches ?? true;
};

const isTextFieldFocused = (): boolean => {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
};

/**
 * Returns true only when viewport shrink looks like real split-screen / floating window,
 * ignoring minor height-only shifts from mobile browser toolbars or software keyboards.
 */
const isSplitScreenShrunk = (
  curW: number,
  curH: number,
  baseline: { width: number; height: number }
): boolean => {
  if (isTextFieldFocused()) return false;
  const wRatio = curW / baseline.width;
  const hRatio = curH / baseline.height;
  const areaRatio = (curW * curH) / (baseline.width * baseline.height);

  // Significant width drop (>15%) almost always means split-screen / floating window
  if (wRatio < 0.85) return true;

  // Height-only change while width stays virtually full: ignore mobile toolbar/keyboard shifts
  if (wRatio >= 0.95 && hRatio >= 0.65) return false;

  // Otherwise flag only when usable area drops substantially (>28%)
  return areaRatio < 0.72;
};

const checkIsMultiMonitor = (): boolean => {
  if (typeof window === 'undefined' || !isDesktopDevice()) return false;
  return Boolean((window.screen as any)?.isExtended);
};

export const SafeExamModal: React.FC<SafeExamModalProps> = ({
  exam,
  student,
  isOpen,
  onClose,
}) => {
  const maxGraceStrikes = exam.maxGraceStrikes ?? DEFAULT_MAX_GRACE_STRIKES;
  const requireSelfie = Boolean(exam.requirePeriodicSelfie);
  const existingMySession = exam.liveSessions?.[student.id];
  const needsEntryPin =
    Boolean(exam.requiresEntryPin || exam.entryPin) &&
    !(existingMySession?.startedAtMs || existingMySession?.startedAt);
  const answersStorageKey = `mec_exam_answers_${exam.id}_${student.id}`;

  // Pre-flight check states
  const [dndChecked, setDndChecked] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);
  const [cameraConsentChecked, setCameraConsentChecked] = useState(false);
  const [entryPinInput, setEntryPinInput] = useState('');
  const [startError, setStartError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // Live session states
  const initialDurationSeconds = (exam.duration || 60) * 60;
  const [remainingSeconds, setRemainingSeconds] = useState(initialDurationSeconds);
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Live watermark clock
  const [liveTimeLabel, setLiveTimeLabel] = useState(() => formatLiveWatermarkTime(new Date()));

  // Security & Lock states
  const [isBlurred, setIsBlurred] = useState(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number | null>(null);
  const [violationReason, setViolationReason] = useState<string>('Left exam window');
  const [isLockedByTeacher, setIsLockedByTeacher] = useState(false);
  const [isSessionTakenOver, setIsSessionTakenOver] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [isFullscreenWarning, setIsFullscreenWarning] = useState(false);

  // Network / Offline state
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Desktop Multi-monitor & Mouse-leave state
  const [multiMonitorWarning, setMultiMonitorWarning] = useState(false);
  const [isCursorOutside, setIsCursorOutside] = useState(false);

  // Periodic selfie status indicator
  const [selfieStatus, setSelfieStatus] = useState<'idle' | 'active' | 'captured' | 'denied'>('idle');

  // Protected paper payload (fetched only after session becomes active)
  const [protectedPaperUrl, setProtectedPaperUrl] = useState<string | undefined>(exam.questionFileUrl);
  const [protectedPaperType, setProtectedPaperType] = useState<'pdf' | 'image' | undefined>(exam.questionFileType);
  const [protectedQuestions, setProtectedQuestions] = useState<QuestionPaperItem['questions']>(exam.questions);

  useEffect(() => {
    setProtectedPaperUrl(exam.questionFileUrl);
    setProtectedPaperType(exam.questionFileType);
    setProtectedQuestions(exam.questions);
  }, [exam.id, exam.questionFileUrl, exam.questionFileType, exam.questions]);

  // Structured MCQ answers mapped to canonical IDs (persisted locally for offline queue)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(answersStorageKey);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore invalid JSON
    }
    return existingMySession?.answers || {};
  });
  const [answersSyncState, setAnswersSyncState] = useState<'idle' | 'pending' | 'synced'>('idle');
  const selectedAnswersRef = useRef<Record<string, string>>(selectedAnswers);
  const pendingAnswersSyncRef = useRef<boolean>(false);
  const fullscreenExitsRef = useRef<number>(Number(existingMySession?.fullscreenExits) || 0);

  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers;
  }, [selectedAnswers]);

  // Periodic Reminder state
  const [periodicToast, setPeriodicToast] = useState<string | null>(null);

  // Deterministic per-student question & option shuffle (consistent across refreshes)
  const shuffledQuestions = useMemo(() => {
    if (!Array.isArray(protectedQuestions) || protectedQuestions.length === 0) return [];
    const seedKey = `${student.rollNumber || student.id}`;
    return getShuffledQuestionsForStudent(protectedQuestions, exam.id, seedKey);
  }, [protectedQuestions, exam.id, student.rollNumber, student.id]);

  // Authoritative server-side timer & single-device refs
  const startedAtMsRef = useRef<number | null>(null);
  const durationSecondsRef = useRef<number>(initialDurationSeconds);
  const extraSecondsRef = useRef<number>(0);
  const serverClockOffsetMsRef = useRef<number>(0);
  const sessionTokenRef = useRef<string | null>(null);
  const deviceIdRef = useRef<string | null>(null);
  const sessionTakenOverRef = useRef<boolean>(false);

  // Violation / grace / environment / offline refs
  const countdownTimerRef = useRef<any>(null);
  const graceTimerRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);
  const graceActiveRef = useRef<boolean>(false);
  const violationCountRef = useRef<number>(0);
  const violationReasonRef = useRef<string>('Left exam window');
  const lockedRef = useRef<boolean>(false);
  const timeUpRef = useRef<boolean>(false);
  const hasEnteredFullscreenRef = useRef<boolean>(false);
  const baselineViewportRef = useRef<{ width: number; height: number } | null>(null);
  const blurDebounceRef = useRef<any>(null);
  const hasFetchedPaperRef = useRef<boolean>(false);
  const lastReminderMinRef = useRef<number>(-1);
  const lastHeartbeatSecRef = useRef<number>(0);
  const offlineStartedAtRef = useRef<number | null>(null);
  const multiMonitorRef = useRef<boolean>(false);

  // Camera / selfie refs
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const selfieTimersRef = useRef<any[]>([]);

  const stopCameraStream = useCallback(() => {
    selfieTimersRef.current.forEach((t) => clearTimeout(t));
    selfieTimersRef.current = [];
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore track stop errors
        }
      });
      cameraStreamRef.current = null;
    }
  }, []);

  // Keep state-mirror refs synchronized
  useEffect(() => {
    lockedRef.current = isLockedByTeacher;
  }, [isLockedByTeacher]);

  useEffect(() => {
    timeUpRef.current = isTimeUp;
  }, [isTimeUp]);

  useEffect(() => {
    sessionTakenOverRef.current = isSessionTakenOver;
  }, [isSessionTakenOver]);

  // Cleanup camera, timers, and transient states when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      clearInterval(graceTimerRef.current);
      clearInterval(countdownTimerRef.current);
      clearTimeout(blurDebounceRef.current);
      hasFetchedPaperRef.current = false;
      stopCameraStream();
      try {
        (window.screen?.orientation as any)?.unlock?.();
      } catch {
        // ignore unsupported orientation unlock
      }
      graceActiveRef.current = false;
      hasEnteredFullscreenRef.current = false;
      baselineViewportRef.current = null;
      sessionTokenRef.current = null;
      sessionTakenOverRef.current = false;
      setHasStarted(false);
      setIsBlurred(false);
      setGraceSecondsLeft(null);
      setIsFullscreenWarning(false);
      setIsSessionTakenOver(false);
      setIsCursorOutside(false);
      setMultiMonitorWarning(false);
      setSelfieStatus('idle');
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen, stopCameraStream]);

  // Helper: compute tamper-proof remaining seconds from server-anchored clock
  const computeRemainingFromServerClock = useCallback((): number => {
    if (!startedAtMsRef.current) return initialDurationSeconds;
    const approxServerNow = Date.now() + serverClockOffsetMsRef.current;
    const elapsedSeconds = Math.max(0, Math.floor((approxServerNow - startedAtMsRef.current) / 1000));
    return Math.max(0, durationSecondsRef.current + extraSecondsRef.current - elapsedSeconds);
  }, [initialDurationSeconds]);

  // Helper: immediately lock older session when another device/tab takes over
  const triggerSessionTakeoverLock = useCallback(() => {
    if (sessionTakenOverRef.current) return;
    clearInterval(graceTimerRef.current);
    clearInterval(countdownTimerRef.current);
    stopCameraStream();
    graceActiveRef.current = false;
    sessionTakenOverRef.current = true;
    lockedRef.current = true;
    setGraceSecondsLeft(null);
    setIsSessionTakenOver(true);
    setIsLockedByTeacher(true);
    setViolationReason('Exam session opened on another device');
  }, [stopCameraStream]);

  // Helper: start 5-second grace warning countdown OR instant lock after MAX_GRACE_STRIKES
  const triggerViolation = useCallback(
    (reason: string, needsFullscreen = false) => {
      if (timeUpRef.current || lockedRef.current || sessionTakenOverRef.current) return;

      violationReasonRef.current = reason;
      setViolationReason(reason);
      setIsFullscreenWarning(needsFullscreen);
      setIsBlurred(true);

      if (graceActiveRef.current) {
        return;
      }

      violationCountRef.current += 1;
      setViolationCount(violationCountRef.current);
      if (needsFullscreen) {
        fullscreenExitsRef.current += 1;
      }

      // Feature 3: Strike Limit — zero grace once violation count reaches/exceeds MAX_GRACE_STRIKES
      if (violationCountRef.current >= maxGraceStrikes) {
        clearInterval(graceTimerRef.current);
        graceActiveRef.current = false;
        setGraceSecondsLeft(null);
        lockedRef.current = true;
        setIsLockedByTeacher(true);
        const lockReason = 'Maximum violation limit reached';
        violationReasonRef.current = lockReason;
        setViolationReason(lockReason);
        syncStudentExamSession(exam.id, student.id, {
          status: 'locked',
          lockReason,
          violationCount: violationCountRef.current,
          fullscreenExits: fullscreenExitsRef.current,
          sessionToken: sessionTokenRef.current || undefined,
        });
        return;
      }

      graceActiveRef.current = true;
      setGraceSecondsLeft(5);

      clearInterval(graceTimerRef.current);
      let count = 5;
      graceTimerRef.current = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setGraceSecondsLeft(count);
        } else {
          // Grace period expired (> 5 seconds) -> LOCK EXAM!
          clearInterval(graceTimerRef.current);
          graceActiveRef.current = false;
          setGraceSecondsLeft(null);
          lockedRef.current = true;
          setIsLockedByTeacher(true);
          syncStudentExamSession(exam.id, student.id, {
            status: 'locked',
            lockReason: `${violationReasonRef.current} for > 5 seconds`,
            violationCount: violationCountRef.current,
            sessionToken: sessionTokenRef.current || undefined,
          });
        }
      }, 1000);
    },
    [exam.id, student.id, maxGraceStrikes]
  );

  // Helper: cancel active grace warning ONLY when environment is genuinely restored
  const clearViolationIfRestored = useCallback(() => {
    if (!graceActiveRef.current) return;
    if (document.hidden) return;
    if (hasEnteredFullscreenRef.current && !getFullscreenElement()) {
      setIsFullscreenWarning(true);
      return;
    }

    const baseline = baselineViewportRef.current;
    if (baseline && isSplitScreenShrunk(window.innerWidth, window.innerHeight, baseline)) {
      return;
    }

    clearInterval(graceTimerRef.current);
    graceActiveRef.current = false;
    setGraceSecondsLeft(null);
    setIsBlurred(false);
    setIsFullscreenWarning(false);
  }, []);

  // 1. Subscribe to live updates (single-device sessionToken, teacher unlock, extra time)
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = subscribeToLiveExam(exam.id, (current) => {
      const mySession = current.liveSessions?.[student.id];
      if (!mySession) return;

      // Feature 1: Single-Device Session Lock — detect if another device/tab overwrote sessionToken
      if (
        hasStarted &&
        sessionTokenRef.current &&
        mySession.sessionToken &&
        mySession.sessionToken !== sessionTokenRef.current
      ) {
        triggerSessionTakeoverLock();
        return;
      }

      if (mySession.status === 'locked') {
        lockedRef.current = true;
        setIsLockedByTeacher(true);
      } else if (mySession.status === 'in_exam' && !sessionTakenOverRef.current) {
        lockedRef.current = false;
        setIsLockedByTeacher(false);
        setIsBlurred(false);
        setGraceSecondsLeft(null);
        graceActiveRef.current = false;
      } else if (mySession.status === 'completed') {
        timeUpRef.current = true;
        setIsTimeUp(true);
        stopCameraStream();
      }

      // Sync teacher-granted extra time without letting client overwrite server start
      const serverExtra = Number(mySession.extraSeconds) || 0;
      if (serverExtra > extraSecondsRef.current) {
        const addedMins = Math.round((serverExtra - extraSecondsRef.current) / 60);
        extraSecondsRef.current = serverExtra;
        const updatedRem = computeRemainingFromServerClock();
        setRemainingSeconds(updatedRem);
        setIsTimeUp(false);
        timeUpRef.current = false;
        setPeriodicToast(`⏰ Time Extended (+${addedMins}m): ${Math.round(updatedRem / 60)} minutes remaining.`);
        setTimeout(() => setPeriodicToast(null), 6000);
      }
    });

    return () => unsubscribe();
  }, [isOpen, hasStarted, exam.id, student.id, computeRemainingFromServerClock, triggerSessionTakeoverLock, stopCameraStream]);

  // 2. Request Wake Lock when exam is active
  useEffect(() => {
    if (!hasStarted || isTimeUp) return;

    const acquireWakeLock = async () => {
      if ('wakeLock' in navigator) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        } catch (err) {
          console.warn('Wake Lock request error:', err);
        }
      }
    };
    acquireWakeLock();

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [hasStarted, isTimeUp]);

  // 3. Online / Offline Disconnect Detection & Gap Logging (Feature 2)
  useEffect(() => {
    if (!hasStarted || isTimeUp || isSessionTakenOver) return;

    const handleOffline = () => {
      setIsOffline(true);
      offlineStartedAtRef.current = Date.now();
    };

    const handleOnline = () => {
      setIsOffline(false);
      const started = offlineStartedAtRef.current;
      offlineStartedAtRef.current = null;
      const now = Date.now();

      const offlineDisconnect = started
        ? {
            startedAt: new Date(started).toISOString(),
            endedAt: new Date(now).toISOString(),
            durationSeconds: Math.max(1, Math.round((now - started) / 1000)),
          }
        : undefined;

      syncStudentExamSession(exam.id, student.id, {
        sessionToken: sessionTokenRef.current || undefined,
        isOffline: false,
        offlineDisconnect,
        violationCount: violationCountRef.current,
        fullscreenExits: fullscreenExitsRef.current,
        answers: pendingAnswersSyncRef.current ? selectedAnswersRef.current : undefined,
      }).then((res) => {
        if (res?.conflict) {
          triggerSessionTakeoverLock();
          return;
        }
        if (res?.session && pendingAnswersSyncRef.current) {
          pendingAnswersSyncRef.current = false;
          setAnswersSyncState('synced');
        }
      });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [hasStarted, isTimeUp, isSessionTakenOver, exam.id, student.id, triggerSessionTakeoverLock]);

  // 4. Authoritative Server-Anchored Countdown Timer + 12s Heartbeat + Live Watermark Clock
  useEffect(() => {
    if (!hasStarted || isTimeUp || isSessionTakenOver) return;

    countdownTimerRef.current = setInterval(() => {
      setLiveTimeLabel(formatLiveWatermarkTime(new Date()));

      const next = computeRemainingFromServerClock();
      setRemainingSeconds(next);

      if (next <= 0 && !timeUpRef.current) {
        clearInterval(countdownTimerRef.current);
        timeUpRef.current = true;
        setIsTimeUp(true);
        stopCameraStream();
        syncStudentExamSession(exam.id, student.id, {
          status: 'completed',
          violationCount: violationCountRef.current,
          sessionToken: sessionTokenRef.current || undefined,
        });
        return;
      }

      // Every 10 minutes (600 seconds), trigger periodic toast reminder once
      if (next > 0 && next % 600 === 0) {
        const minsLeft = Math.round(next / 60);
        if (lastReminderMinRef.current !== minsLeft) {
          lastReminderMinRef.current = minsLeft;
          if (minsLeft === 10) {
            setPeriodicToast('⚠️ Last 10 Minutes! Finish writing on your physical sheet.');
          } else {
            setPeriodicToast(`⏰ Time Reminder: ${minsLeft} minutes remaining.`);
          }
          setTimeout(() => setPeriodicToast(null), 6000);
        }
      }

      // Feature 2: Heartbeat every 12 seconds (also checks single-device token conflict)
      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec - lastHeartbeatSecRef.current >= HEARTBEAT_INTERVAL_SECONDS) {
        lastHeartbeatSecRef.current = nowSec;
        syncStudentExamSession(exam.id, student.id, {
          violationCount: violationCountRef.current,
          fullscreenExits: fullscreenExitsRef.current,
          answers: pendingAnswersSyncRef.current ? selectedAnswersRef.current : undefined,
          sessionToken: sessionTokenRef.current || undefined,
          isOffline: !navigator.onLine,
          multiMonitorDetected: multiMonitorRef.current || undefined,
        }).then((res) => {
          if (!res) return;
          if (res.conflict) {
            triggerSessionTakeoverLock();
            return;
          }
          if (!res.session) return;
          if (pendingAnswersSyncRef.current && navigator.onLine) {
            pendingAnswersSyncRef.current = false;
            setAnswersSyncState('synced');
          }
          serverClockOffsetMsRef.current = res.serverNowMs - Date.now();
          if (res.session.startedAtMs) startedAtMsRef.current = res.session.startedAtMs;
          if (res.session.durationSeconds) durationSecondsRef.current = res.session.durationSeconds;
          if (res.session.extraSeconds !== undefined) {
            extraSecondsRef.current = Number(res.session.extraSeconds) || 0;
          }
          if (res.session.status === 'locked') {
            lockedRef.current = true;
            setIsLockedByTeacher(true);
          } else if (res.session.status === 'in_exam' && lockedRef.current && !sessionTakenOverRef.current) {
            lockedRef.current = false;
            setIsLockedByTeacher(false);
            setIsBlurred(false);
            setGraceSecondsLeft(null);
            graceActiveRef.current = false;
          } else if (res.session.status === 'completed') {
            timeUpRef.current = true;
            setIsTimeUp(true);
            stopCameraStream();
          }
        });
      }
    }, 1000);

    return () => clearInterval(countdownTimerRef.current);
  }, [hasStarted, isTimeUp, isSessionTakenOver, exam.id, student.id, computeRemainingFromServerClock, triggerSessionTakeoverLock, stopCameraStream]);

  // 5. Desktop Multi-Monitor & Mouse-Leave Check (Feature 5)
  useEffect(() => {
    if (!hasStarted || isTimeUp || isLockedByTeacher || !isDesktopDevice()) return;

    const evaluateMultiMonitor = () => {
      const extended = checkIsMultiMonitor();
      if (extended && !multiMonitorRef.current) {
        multiMonitorRef.current = true;
        setMultiMonitorWarning(true);
        syncStudentExamSession(exam.id, student.id, {
          sessionToken: sessionTokenRef.current || undefined,
          multiMonitorDetected: true,
          violationCount: violationCountRef.current,
        });
      } else if (extended) {
        setMultiMonitorWarning(true);
      }
    };

    evaluateMultiMonitor();

    const handleMouseLeave = (e: MouseEvent) => {
      // Only trigger when cursor actually exits the viewport boundary
      if (e.relatedTarget === null && (e.clientY <= 0 || e.clientX <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        setIsCursorOutside(true);
      }
    };

    const handleMouseEnter = () => {
      setIsCursorOutside(false);
    };

    const screenObj = window.screen as any;
    screenObj?.addEventListener?.('change', evaluateMultiMonitor);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      screenObj?.removeEventListener?.('change', evaluateMultiMonitor);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [hasStarted, isTimeUp, isLockedByTeacher, exam.id, student.id]);

  // 6. Tab-switch, Window Blur, Fullscreen Exit, and Split-Screen Resize Detection
  useEffect(() => {
    if (!hasStarted || isTimeUp || isLockedByTeacher) return;

    const handleWindowBlur = () => {
      // Short 400ms debounce prevents false-locks from transient OS/browser overlays
      clearTimeout(blurDebounceRef.current);
      blurDebounceRef.current = setTimeout(() => {
        triggerViolation('Switched app or left exam window');
      }, 400);
    };

    const handleWindowFocus = () => {
      clearTimeout(blurDebounceRef.current);
      clearViolationIfRestored();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Real tab/app switch: immediate violation (no debounce)
        clearTimeout(blurDebounceRef.current);
        triggerViolation('Minimized browser or switched tab');
      } else {
        clearViolationIfRestored();
      }
    };

    const handleFullscreenChange = () => {
      const fsEl = getFullscreenElement();
      if (fsEl) {
        hasEnteredFullscreenRef.current = true;
        setIsFullscreenWarning(false);
        clearViolationIfRestored();
      } else if (hasEnteredFullscreenRef.current) {
        triggerViolation('Exited fullscreen mode', true);
      }
    };

    const handleResize = () => {
      const baseline = baselineViewportRef.current;
      if (!baseline) return;

      const curW = window.innerWidth;
      const curH = window.innerHeight;

      if (curW > baseline.width && curH >= baseline.height) {
        baselineViewportRef.current = { width: curW, height: curH };
        return;
      }

      if (isSplitScreenShrunk(curW, curH, baseline)) {
        triggerViolation('Split-screen or floating window detected');
      } else {
        clearViolationIfRestored();
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      clearTimeout(blurDebounceRef.current);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [hasStarted, isTimeUp, isLockedByTeacher, triggerViolation, clearViolationIfRestored]);

  // 7. Anti-cheat event blockers (Right click, copy, print, printscreen, shortcuts)
  useEffect(() => {
    if (!hasStarted) return;

    const preventContext = (e: MouseEvent) => e.preventDefault();
    const preventKeys = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key)) ||
        (e.ctrlKey && ['p', 'c', 's', 'u'].includes(e.key.toLowerCase())) ||
        (e.metaKey && ['p', 'c', 's', 'u'].includes(e.key.toLowerCase())) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        triggerViolation('Attempted screenshot or forbidden shortcut');
      }
    };

    document.addEventListener('contextmenu', preventContext);
    document.addEventListener('keydown', preventKeys);

    return () => {
      document.removeEventListener('contextmenu', preventContext);
      document.removeEventListener('keydown', preventKeys);
    };
  }, [hasStarted, triggerViolation]);

  // 8. Optional Periodic Selfie Snapshot scheduling (remote/online exams only)
  const captureAndUploadSelfie = useCallback(async () => {
    const stream = cameraStreamRef.current;
    if (!stream || timeUpRef.current || sessionTakenOverRef.current) return;

    try {
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();

      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.55);
      video.pause();
      video.srcObject = null;

      await syncStudentExamSession(exam.id, student.id, {
        sessionToken: sessionTokenRef.current || undefined,
        selfieSnapshot: {
          capturedAt: new Date().toISOString(),
          dataUrl,
        },
      });
      setSelfieStatus('captured');
    } catch (err) {
      console.warn('Selfie snapshot capture failed:', err);
    }
  }, [exam.id, student.id]);

  if (!isOpen) return null;

  const handleStartExam = async () => {
    if (!dndChecked || !rulesChecked || (requireSelfie && !cameraConsentChecked) || isStarting) {
      return;
    }
    if (needsEntryPin && !/^\d{4}$/.test(entryPinInput.trim())) {
      setStartError('Please enter the 4-digit Classroom Entry PIN given by Sir.');
      return;
    }
    setStartError(null);
    setIsStarting(true);

    // Optional camera stream (only when exam requires periodic selfie)
    if (requireSelfie && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
          audio: false,
        });
        cameraStreamRef.current = stream;
        setSelfieStatus('active');
      } catch (err) {
        console.warn('Camera permission denied for periodic selfie:', err);
        setSelfieStatus('denied');
      }
    }

    // Request fullscreen directly inside click gesture
    const enteredFs = await requestDocFullscreen();
    if (enteredFs && getFullscreenElement()) {
      hasEnteredFullscreenRef.current = true;
    }

    // Mobile portrait orientation lock (prevents accidental rotation split-screen/layout breaks)
    if (!isDesktopDevice()) {
      try {
        (window.screen?.orientation as any)?.lock?.('portrait')?.catch?.(() => {});
      } catch {
        // unsupported on some browsers (e.g. iOS Safari)
      }
    }

    // Single-device token + persistent deviceId
    const deviceId = getOrCreateDeviceId();
    const sessionToken = createExamSessionToken(deviceId);
    deviceIdRef.current = deviceId;
    sessionTokenRef.current = sessionToken;

    // Initial desktop multi-monitor check
    const initialMultiMonitor = checkIsMultiMonitor();
    multiMonitorRef.current = initialMultiMonitor;
    if (initialMultiMonitor) {
      setMultiMonitorWarning(true);
    }

    // Start or resume authoritative server-side exam session
    const res = await startOrResumeStudentExamSession(
      exam.id,
      { id: student.id, name: student.name, rollNumber: student.rollNumber },
      initialDurationSeconds,
      {
        sessionToken,
        deviceId,
        multiMonitorDetected: initialMultiMonitor,
        entryPin: needsEntryPin ? entryPinInput.trim() : undefined,
      }
    );

    if (res.error) {
      stopCameraStream();
      setStartError(res.error);
      setIsStarting(false);
      return;
    }

    const serverSession = res.session;
    serverClockOffsetMsRef.current = res.serverNowMs - Date.now();
    startedAtMsRef.current = serverSession?.startedAtMs || Date.now();
    durationSecondsRef.current = serverSession?.durationSeconds || initialDurationSeconds;
    extraSecondsRef.current = Number(serverSession?.extraSeconds) || 0;
    violationCountRef.current = Number(serverSession?.violationCount) || 0;
    setViolationCount(violationCountRef.current);

    const serverRemaining = computeRemainingFromServerClock();
    setRemainingSeconds(serverRemaining);

    if (serverSession?.status === 'locked') {
      lockedRef.current = true;
      setIsLockedByTeacher(true);
    } else if (serverRemaining <= 0 || serverSession?.status === 'completed') {
      timeUpRef.current = true;
      setIsTimeUp(true);
      stopCameraStream();
    } else if (!hasFetchedPaperRef.current && !protectedPaperUrl && !protectedQuestions?.length) {
      // Fetch protected paper once only when neither PDF/image nor questions are already loaded
      hasFetchedPaperRef.current = true;
      const paper = await fetchProtectedExamPaper(exam.id);
      if (paper) {
        if (paper.questionFileUrl) setProtectedPaperUrl(paper.questionFileUrl);
        if (paper.questionFileType) setProtectedPaperType(paper.questionFileType);
        if (Array.isArray(paper.questions) && paper.questions.length > 0) {
          setProtectedQuestions(paper.questions);
        }
      }
    }

    lastHeartbeatSecRef.current = Math.floor(Date.now() / 1000);
    setHasStarted(true);
    setIsStarting(false);

    // Capture baseline viewport after fullscreen transition settles (~800ms)
    setTimeout(() => {
      baselineViewportRef.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    }, 800);

    // Schedule 2 random low-res selfie snapshots if camera active
    if (requireSelfie && cameraStreamRef.current && serverRemaining > 30) {
      const firstDelayMs = Math.floor((0.15 + Math.random() * 0.2) * Math.min(serverRemaining, 1800) * 1000);
      const secondDelayMs = Math.floor((0.5 + Math.random() * 0.25) * Math.min(serverRemaining, 2400) * 1000);
      const t1 = setTimeout(() => captureAndUploadSelfie(), Math.max(15000, firstDelayMs));
      const t2 = setTimeout(() => {
        captureAndUploadSelfie().finally(() => stopCameraStream());
      }, Math.max(45000, secondDelayMs));
      selfieTimersRef.current = [t1, t2];
    }
  };

  const handleReturnToFullscreen = async () => {
    const ok = await requestDocFullscreen();
    if (ok && getFullscreenElement()) {
      hasEnteredFullscreenRef.current = true;
      setIsFullscreenWarning(false);
      clearViolationIfRestored();
    }
  };

  const handleSelectShuffledOption = (questionIdx: number, selectedOptionId: string) => {
    const q = shuffledQuestions[questionIdx];
    if (!q) return;
    const mapped = mapShuffledAnswerToCanonical(q, selectedOptionId);
    const nextAnswers = {
      ...selectedAnswersRef.current,
      [mapped.canonicalQuestionId]: mapped.canonicalOptionId,
    };
    setSelectedAnswers(nextAnswers);
    selectedAnswersRef.current = nextAnswers;

    // Always persist locally immediately so offline drops never lose answers
    try {
      localStorage.setItem(answersStorageKey, JSON.stringify(nextAnswers));
    } catch {
      // ignore storage quota errors
    }

    if (!navigator.onLine) {
      pendingAnswersSyncRef.current = true;
      setAnswersSyncState('pending');
      return;
    }

    pendingAnswersSyncRef.current = true;
    setAnswersSyncState('pending');
    syncStudentExamSession(exam.id, student.id, {
      sessionToken: sessionTokenRef.current || undefined,
      answers: nextAnswers,
      violationCount: violationCountRef.current,
      fullscreenExits: fullscreenExitsRef.current,
    }).then((res) => {
      if (res?.conflict) {
        triggerSessionTakeoverLock();
        return;
      }
      if (res?.session) {
        pendingAnswersSyncRef.current = false;
        setAnswersSyncState('synced');
      }
    });
  };

  const formatTimer = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ── PHASE 1: PRE-FLIGHT CHECKLIST (DND, RULES, OPTIONAL CAMERA CONSENT) ──
  if (!hasStarted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto font-sans">
        <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 text-slate-900 dark:text-slate-100 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold">{exam.title}</h3>
                <p className="text-xs text-slate-500">MEC Secure Exam Hall • {exam.duration} Minutes</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
            <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Mandatory Anti-Cheat &amp; DND Instructions</span>
            </h4>
            <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1.5 list-disc pl-4">
              <li>
                <strong>Single Device Only:</strong> Opening this exam on another phone, laptop, or tab will automatically lock the older session.
              </li>
              <li>
                <strong>Fullscreen &amp; Strike Limit ({maxGraceStrikes} Strikes):</strong> You get a 5-second grace warning for the first {maxGraceStrikes - 1} violations. On strike #{maxGraceStrikes}, your exam locks <strong>instantly</strong> with zero grace.
              </li>
              <li>
                <strong>Tamper-Proof Server Timer &amp; Heartbeat:</strong> Your remaining time runs on the server. Offline disconnects are logged and reported to Sir.
              </li>
              <li>
                <strong>Watermarked Protected Paper:</strong> Question pages render as protected images stamped with your Name, Roll #{student.rollNumber}, and live timestamp.
              </li>
            </ul>
          </div>

          {/* Mandatory Checkboxes */}
          <div className="space-y-3 text-xs">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
              <input
                type="checkbox"
                checked={dndChecked}
                onChange={(e) => setDndChecked(e.target.checked)}
                className="mt-0.5 rounded text-indigo-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                🔕 I have enabled Do Not Disturb (DND) / muted all calls and notifications on my device.
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
              <input
                type="checkbox"
                checked={rulesChecked}
                onChange={(e) => setRulesChecked(e.target.checked)}
                className="mt-0.5 rounded text-indigo-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                🛡️ I agree to stay on one device, keep fullscreen active, avoid split-screen/extra monitors, and follow the {maxGraceStrikes}-strike rule.
              </span>
            </label>

            {requireSelfie && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cameraConsentChecked}
                  onChange={(e) => setCameraConsentChecked(e.target.checked)}
                  className="mt-0.5 rounded text-indigo-600 w-4 h-4 cursor-pointer"
                />
                <span className="font-semibold text-indigo-950 dark:text-indigo-200 flex items-start gap-1.5">
                  <Camera className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600" />
                  <span>
                    I consent to 1–2 low-resolution webcam verification snapshots during this remote exam. The camera turns off automatically after capture or exam end.
                  </span>
                </span>
              </label>
            )}
            {needsEntryPin && (
              <div className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/30 space-y-2">
                <label className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-indigo-600" />
                  <span>4-Digit Classroom Entry PIN</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={entryPinInput}
                  onChange={(e) => {
                    setEntryPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setStartError(null);
                  }}
                  placeholder="Enter PIN (e.g. 4821)"
                  className="w-full px-3 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-sm tracking-[0.4em] text-center font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {startError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {startError}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                !dndChecked ||
                !rulesChecked ||
                (requireSelfie && !cameraConsentChecked) ||
                (needsEntryPin && entryPinInput.length !== 4) ||
                isStarting
              }
              onClick={handleStartExam}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              {isStarting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isStarting ? 'Starting Secure Session...' : 'Enter Safe Exam Mode'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── PHASE 2: ACTIVE SAFE EXAM ENVIRONMENT ─────────────────────────
  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col select-none overflow-hidden font-sans">
      <style>{`
        @media print {
          body, * { display: none !important; }
        }
        @keyframes mecWatermarkDrift {
          0%   { transform: translate(-2%, -2%); }
          25%  { transform: translate(2%, -1%); }
          50%  { transform: translate(1.5%, 2%); }
          75%  { transform: translate(-2%, 1.5%); }
          100% { transform: translate(-2%, -2%); }
        }
        .mec-watermark-layer {
          animation: mecWatermarkDrift 22s ease-in-out infinite;
        }
      `}</style>

      {/* Stronger Drifting Dynamic Watermark Overlay (Name + Roll + Live Timestamp) */}
      <div className="pointer-events-none fixed inset-[-10%] z-20 flex flex-wrap items-center justify-around opacity-[0.16] overflow-hidden select-none mec-watermark-layer">
        {Array.from({ length: 42 }).map((_, i) => (
          <div
            key={i}
            className="transform -rotate-24 text-xs sm:text-sm font-mono font-black text-rose-700/90 drop-shadow-[0_0_1px_rgba(255,255,255,0.9)] p-5 tracking-wider whitespace-nowrap"
          >
            {student.name} • #{student.rollNumber} • {liveTimeLabel}
          </div>
        ))}
      </div>

      {/* Top HUD: Title, Student Info, Strikes, Live Server-Anchored Timer */}
      <header className="relative z-30 px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-xs sm:text-sm text-slate-100 truncate">{exam.title}</h3>
            <p className="text-[10px] text-slate-400 truncate">
              Candidate: <strong>{student.name}</strong> • Roll #{student.rollNumber}
              <span
                className={`ml-2 font-mono font-semibold ${
                  violationCount >= maxGraceStrikes - 1 ? 'text-rose-400' : 'text-amber-400'
                }`}
              >
                • Strikes: {violationCount}/{maxGraceStrikes}
              </span>
              {requireSelfie && selfieStatus === 'active' && (
                <span className="ml-2 text-indigo-300 font-semibold">• Cam Check Active</span>
              )}
            </p>
          </div>
        </div>

        {/* Live Timer Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {answersSyncState === 'pending' && (
            <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
              <CloudOff className="w-3 h-3" />
              Queued
            </span>
          )}
          {answersSyncState === 'synced' && shuffledQuestions.length > 0 && (
            <span className="hidden sm:flex px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold items-center gap-1">
              <Check className="w-3 h-3" />
              Saved
            </span>
          )}
          {isOffline && (
            <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
              <WifiOff className="w-3 h-3" />
              Offline
            </span>
          )}
          <div
            className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs sm:text-sm flex items-center gap-1.5 border shadow-inner ${
              remainingSeconds <= 600
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse'
                : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
        </div>
      </header>

      {/* Secondary Warning Banners (Multi-monitor / Offline) */}
      {(multiMonitorWarning || isOffline) && !isLockedByTeacher && !isTimeUp && (
        <div className="relative z-30 flex flex-wrap items-center justify-center gap-3 px-4 py-1.5 bg-amber-600/90 text-white text-[11px] font-semibold">
          {multiMonitorWarning && (
            <span className="flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5" />
              Secondary display detected — this has been logged for Sir.
            </span>
          )}
          {isOffline && (
            <span className="flex items-center gap-1.5">
              <WifiOff className="w-3.5 h-3.5" />
              Internet disconnected — reconnect soon (offline duration is logged).
            </span>
          )}
        </div>
      )}

      {/* Periodic 10-Minute Reminder Toast */}
      {periodicToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xl animate-bounce">
          {periodicToast}
        </div>
      )}

      {/* SOFT DESKTOP MOUSE-LEAVE WARNING */}
      {isCursorOutside && !isBlurred && !isLockedByTeacher && !isTimeUp && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-6 text-center">
          <div className="px-5 py-3 rounded-2xl bg-slate-900/95 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-2 shadow-2xl">
            <MousePointer2 className="w-4 h-4 text-amber-400" />
            <span>Cursor left the exam window — move back inside to keep viewing the paper.</span>
          </div>
        </div>
      )}

      {/* 5-SECOND GRACE ALERT OVERLAY */}
      {isBlurred && graceSecondsLeft !== null && graceSecondsLeft > 0 && !isLockedByTeacher && (
        <div className="absolute inset-0 z-40 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mb-4 animate-ping">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-rose-500 mb-2">WARNING: {violationReason.toUpperCase()}!</h2>
          <p className="text-sm text-slate-300 max-w-md mb-4">
            Leaving fullscreen, opening split-screen / floating windows, or switching apps is forbidden. Return to the full exam screen immediately.
          </p>
          <p className="text-xs font-mono font-bold text-amber-300 mb-5">
            Strike {violationCount} of {maxGraceStrikes} (next violation after limit locks immediately!)
          </p>
          <div className="w-24 h-24 rounded-full border-4 border-rose-500 flex items-center justify-center text-3xl font-mono font-black text-rose-400 mb-5 animate-pulse">
            00:0{graceSecondsLeft}
          </div>
          {isFullscreenWarning && (
            <button
              type="button"
              onClick={handleReturnToFullscreen}
              className="mb-4 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Return to Fullscreen Now</span>
            </button>
          )}
          <p className="text-xs text-slate-400">Exam will automatically lock in {graceSecondsLeft} seconds.</p>
        </div>
      )}

      {/* SINGLE-DEVICE TAKEOVER LOCK OVERLAY */}
      {isSessionTakenOver && (
        <div className="absolute inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-amber-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-amber-400 mb-3 tracking-tight">
            Exam session opened on another device.
          </h2>
          <p className="text-sm text-slate-300 max-w-lg mb-6 leading-relaxed">
            Your student ID ({student.name} • #{student.rollNumber}) started this exam on another phone, laptop, or browser tab. This older session has been locked to prevent duplicate access.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close This Tab
          </button>
        </div>
      )}

      {/* TEACHER / STRIKE-LIMIT LOCK OVERLAY */}
      {isLockedByTeacher && !isSessionTakenOver && (
        <div className="absolute inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-rose-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-rose-500 mb-3 tracking-tight">EXAM SESSION LOCKED</h2>
          <p className="text-sm text-slate-300 max-w-lg mb-6 leading-relaxed">
            Your examination has been locked because of: <strong>{violationReason}</strong>.
          </p>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300 max-w-md mb-6 text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Student:</span>
              <strong className="text-white">{student.name} (#{student.rollNumber})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Strikes Recorded:</span>
              <strong className="text-amber-400 font-mono">{violationCount} / {maxGraceStrikes}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Time Remaining (Server):</span>
              <strong className="text-indigo-400 font-mono">{formatTimer(remainingSeconds)}</strong>
            </div>
            <p className="text-amber-400 font-semibold pt-1 border-t border-white/10">
              👉 Please inform Sir in the classroom. Sir will tap &quot;Unlock&quot; from his dashboard to resume your test.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 animate-pulse">
            <RotateCcw className="w-3.5 h-3.5 animate-spin" />
            <span>Waiting for Sir to unlock your screen...</span>
          </div>
        </div>
      )}

      {/* TIME UP OVERLAY */}
      {isTimeUp && (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-indigo-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-white mb-2">TIME IS UP!</h2>
          <p className="text-base text-slate-300 max-w-md mb-6">
            The examination period has ended. Put down your pen and submit your physical answer sheet to Sir.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Exit Exam Hall
          </button>
        </div>
      )}

      {/* QUESTION PAPER CONTENT DISPLAY (Protected Canvas Images + Shuffled Structured Questions) */}
      <main
        className={`relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-start gap-6 transition-all duration-200 ${
          isCursorOutside ? 'blur-md' : ''
        }`}
      >
        {protectedPaperUrl && (
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-4 sm:p-6 overflow-hidden relative select-none">
            {protectedPaperType === 'image' || protectedPaperUrl.startsWith('data:image') ? (
              <img
                src={protectedPaperUrl}
                alt="Exam Paper"
                className="w-full h-auto object-contain rounded-lg pointer-events-none select-none"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
              />
            ) : (
              <ProtectedPdfViewer
                fileUrl={protectedPaperUrl}
                studentName={student.name}
                rollNumber={student.rollNumber}
              />
            )}
          </div>
        )}

        {/* Per-student deterministically shuffled structured/MCQ questions */}
        {shuffledQuestions.length > 0 && (
          <div className="w-full max-w-4xl space-y-4">
            {shuffledQuestions.map((q, qIdx) => {
              const chosenCanonical = selectedAnswers[q.originalQuestionId];
              return (
                <div
                  key={q.originalQuestionId}
                  className="bg-white text-slate-900 rounded-2xl shadow-xl p-5 border border-slate-200 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold leading-relaxed">
                      <span className="font-mono text-indigo-600 mr-2">Q{q.displayNumber}.</span>
                      {q.prompt}
                    </p>
                    {q.marks !== undefined && (
                      <span className="shrink-0 text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {q.marks}m
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isSelected = chosenCanonical === opt.originalOptionId;
                      return (
                        <button
                          key={opt.originalOptionId}
                          type="button"
                          onClick={() => handleSelectShuffledOption(qIdx, opt.id)}
                          className={`text-left p-3 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                            isSelected
                              ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="font-mono font-bold text-indigo-600">{opt.displayLabel}.</span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!protectedPaperUrl && shuffledQuestions.length === 0 && (
          <div className="w-full max-w-2xl bg-white/5 border border-white/10 rounded-2xl p-8 text-center space-y-4">
            <h3 className="text-xl font-bold">{exam.title}</h3>
            <p className="text-xs text-slate-400">{exam.description || 'Answer all questions on your physical answer paper.'}</p>
            {exam.instructions && (
              <div className="p-4 bg-white/5 rounded-xl text-left text-xs text-slate-300">
                <strong className="text-white block mb-1">Instructions:</strong>
                {exam.instructions}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
