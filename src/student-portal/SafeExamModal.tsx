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
  Wifi,
  WifiOff,
  Monitor,
  MousePointer2,
  KeyRound,
  CloudOff,
  Check,
  Send,
} from 'lucide-react';
import { QuestionPaperItem, ExamActivityEvent } from '../exams/types';
import {
  startOrResumeStudentExamSession,
  syncStudentExamSession,
  submitStudentExamSession,
  fetchProtectedExamPaper,
  subscribeToMyExamSession,
  getOrCreateDeviceId,
  createExamSessionToken,
} from '../exams/examService';
import {
  getShuffledQuestionsForStudent,
  mapShuffledAnswerToCanonical,
} from '../exams/examShuffle';
import { formatIstDateTime } from '../exams/examTimeGate';
import { setExamModeActive } from '../lib/api';
import { Student } from '../students/types';
import { ProtectedPdfViewer } from './ProtectedPdfViewer';

interface SafeExamModalProps {
  exam: QuestionPaperItem;
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_MAX_GRACE_STRIKES = 3;
// Optimized from 12s -> 30s (60% fewer Firestore heartbeat writes; critical events still sync immediately)
const HEARTBEAT_INTERVAL_SECONDS = 30;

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

  if (wRatio < 0.85) return true;
  if (wRatio >= 0.95 && hRatio >= 0.65) return false;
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
  const existingMySession = exam.liveSessions?.[student.id];
  const needsEntryPin =
    Boolean(exam.requiresEntryPin || exam.entryPin) &&
    !(existingMySession?.startedAtMs || existingMySession?.startedAt);
  const answersStorageKey = `mec_exam_answers_${exam.id}_${student.id}`;

  // Pre-flight check states
  const [dndChecked, setDndChecked] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);
  const [entryPinInput, setEntryPinInput] = useState('');
  const [startError, setStartError] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // Submission confirmation state
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Live session states
  const initialDurationSeconds = (exam.duration || 60) * 60;
  const [remainingSeconds, setRemainingSeconds] = useState(initialDurationSeconds);
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Live IST watermark clock
  const [liveTimeLabel, setLiveTimeLabel] = useState(() => formatIstDateTime(new Date()));

  // Security & Activity states
  const [isBlurred, setIsBlurred] = useState(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number | null>(null);
  const [violationReason, setViolationReason] = useState<string>('Left exam window');
  const [isLockedByTeacher, setIsLockedByTeacher] = useState(false);
  const [isSessionTakenOver, setIsSessionTakenOver] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(
    Number(existingMySession?.tabSwitchCount) || 0
  );
  const [tabWarningBanner, setTabWarningBanner] = useState<string | null>(null);
  const [isFullscreenWarning, setIsFullscreenWarning] = useState(false);

  // Network / Offline state
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Desktop Multi-monitor & Mouse-leave state
  const [multiMonitorWarning, setMultiMonitorWarning] = useState(false);
  const [isCursorOutside, setIsCursorOutside] = useState(false);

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
  const [answersSyncState, setAnswersSyncState] = useState<'idle' | 'saving' | 'pending' | 'synced'>('idle');
  const [currentQuestion, setCurrentQuestion] = useState<number>(
    Number(existingMySession?.currentQuestion) || 1
  );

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

  // Violation / activity / environment refs
  const countdownTimerRef = useRef<any>(null);
  const graceTimerRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);
  const graceActiveRef = useRef<boolean>(false);
  const violationCountRef = useRef<number>(0);
  const tabSwitchCountRef = useRef<number>(Number(existingMySession?.tabSwitchCount) || 0);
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
  const selectedAnswersRef = useRef<Record<string, string>>(selectedAnswers);
  const pendingAnswersSyncRef = useRef<boolean>(false);
  const fullscreenExitsRef = useRef<number>(Number(existingMySession?.fullscreenExits) || 0);
  const currentQuestionRef = useRef<number>(currentQuestion);
  const activityQueueRef = useRef<ExamActivityEvent[]>([]);

  const queueActivityEvent = useCallback((type: ExamActivityEvent['type'], detail?: string) => {
    activityQueueRef.current.push({
      type,
      timestamp: new Date().toISOString(),
      ...(detail ? { detail } : {}),
    });
    if (activityQueueRef.current.length > 20) {
      activityQueueRef.current = activityQueueRef.current.slice(-20);
    }
  }, []);

  const drainActivityEvents = (): ExamActivityEvent[] | undefined => {
    if (activityQueueRef.current.length === 0) return undefined;
    const batch = [...activityQueueRef.current];
    activityQueueRef.current = [];
    return batch;
  };

  useEffect(() => {
    selectedAnswersRef.current = selectedAnswers;
  }, [selectedAnswers]);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  useEffect(() => {
    lockedRef.current = isLockedByTeacher;
  }, [isLockedByTeacher]);

  useEffect(() => {
    timeUpRef.current = isTimeUp;
  }, [isTimeUp]);

  useEffect(() => {
    sessionTakenOverRef.current = isSessionTakenOver;
  }, [isSessionTakenOver]);

  // Notify global app state so background dashboard polling pauses while exam is active
  useEffect(() => {
    setExamModeActive(Boolean(isOpen && hasStarted && !isTimeUp));
    return () => {
      setExamModeActive(false);
    };
  }, [isOpen, hasStarted, isTimeUp]);

  // Cleanup timers and orientation lock when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      clearInterval(graceTimerRef.current);
      clearInterval(countdownTimerRef.current);
      clearTimeout(blurDebounceRef.current);
      hasFetchedPaperRef.current = false;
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
      setTabWarningBanner(null);
      setShowSubmitConfirm(false);
      setIsSubmitted(false);
    }
  }, [isOpen]);

  const computeRemainingFromServerClock = useCallback((): number => {
    if (!startedAtMsRef.current) return initialDurationSeconds;
    const approxServerNow = Date.now() + serverClockOffsetMsRef.current;
    const elapsedSeconds = Math.max(0, Math.floor((approxServerNow - startedAtMsRef.current) / 1000));
    return Math.max(0, durationSecondsRef.current + extraSecondsRef.current - elapsedSeconds);
  }, [initialDurationSeconds]);

  const triggerSessionTakeoverLock = useCallback(() => {
    if (sessionTakenOverRef.current) return;
    clearInterval(graceTimerRef.current);
    clearInterval(countdownTimerRef.current);
    graceActiveRef.current = false;
    sessionTakenOverRef.current = true;
    lockedRef.current = true;
    setGraceSecondsLeft(null);
    setIsSessionTakenOver(true);
    setIsLockedByTeacher(true);
    setViolationReason('Exam session opened on another device');
  }, []);

  const triggerViolation = useCallback(
    (reason: string, needsFullscreen = false) => {
      if (timeUpRef.current || lockedRef.current || sessionTakenOverRef.current) return;

      violationReasonRef.current = reason;
      setViolationReason(reason);
      setIsFullscreenWarning(needsFullscreen);
      setIsBlurred(true);

      if (graceActiveRef.current) return;

      violationCountRef.current += 1;
      setViolationCount(violationCountRef.current);
      if (needsFullscreen) {
        fullscreenExitsRef.current += 1;
      }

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
          tabSwitchCount: tabSwitchCountRef.current,
          fullscreenExits: fullscreenExitsRef.current,
          activityEvents: drainActivityEvents(),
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
          clearInterval(graceTimerRef.current);
          graceActiveRef.current = false;
          setGraceSecondsLeft(null);
          lockedRef.current = true;
          setIsLockedByTeacher(true);
          syncStudentExamSession(exam.id, student.id, {
            status: 'locked',
            lockReason: `${violationReasonRef.current} for > 5 seconds`,
            violationCount: violationCountRef.current,
            tabSwitchCount: tabSwitchCountRef.current,
            fullscreenExits: fullscreenExitsRef.current,
            activityEvents: drainActivityEvents(),
            sessionToken: sessionTokenRef.current || undefined,
          });
        }
      }, 1000);
    },
    [exam.id, student.id, maxGraceStrikes]
  );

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

  // 1. Narrow single-document subscription for student session updates (no full exam list polling)
  useEffect(() => {
    if (!isOpen || !hasStarted) return;

    const unsubscribe = subscribeToMyExamSession(exam.id, student.id, (mySession, serverNowMs) => {
      if (!mySession) return;
      serverClockOffsetMsRef.current = serverNowMs - Date.now();

      if (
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
      }

      const serverExtra = Number(mySession.extraSeconds) || 0;
      if (serverExtra > extraSecondsRef.current) {
        const addedMins = Math.round((serverExtra - extraSecondsRef.current) / 60);
        extraSecondsRef.current = serverExtra;
        const updatedRem = computeRemainingFromServerClock();
        setRemainingSeconds(updatedRem);
        setIsTimeUp(false);
        timeUpRef.current = false;
        setPeriodicToast(`Time Extended (+${addedMins}m): ${Math.round(updatedRem / 60)} minutes remaining.`);
        setTimeout(() => setPeriodicToast(null), 6000);
      }
    });

    return () => unsubscribe();
  }, [isOpen, hasStarted, exam.id, student.id, computeRemainingFromServerClock, triggerSessionTakeoverLock]);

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

  // 3. Online / Offline Disconnect Detection & Answer Queue Flush
  useEffect(() => {
    if (!hasStarted || isTimeUp || isSessionTakenOver) return;

    const handleOffline = () => {
      setIsOffline(true);
      offlineStartedAtRef.current = Date.now();
      queueActivityEvent('disconnected', 'Browser went offline');
    };

    const handleOnline = () => {
      setIsOffline(false);
      const started = offlineStartedAtRef.current;
      offlineStartedAtRef.current = null;
      const now = Date.now();
      const gapSeconds = started ? Math.max(1, Math.round((now - started) / 1000)) : 0;

      queueActivityEvent('reconnected', gapSeconds > 0 ? `Reconnected after ${gapSeconds}s` : 'Reconnected');

      const offlineDisconnect = started
        ? {
            startedAt: new Date(started).toISOString(),
            endedAt: new Date(now).toISOString(),
            durationSeconds: gapSeconds,
          }
        : undefined;

      syncStudentExamSession(exam.id, student.id, {
        sessionToken: sessionTokenRef.current || undefined,
        isOffline: false,
        offlineDisconnect,
        violationCount: violationCountRef.current,
        tabSwitchCount: tabSwitchCountRef.current,
        fullscreenExits: fullscreenExitsRef.current,
        currentQuestion: currentQuestionRef.current,
        answers: pendingAnswersSyncRef.current ? selectedAnswersRef.current : undefined,
        activityEvents: drainActivityEvents(),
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
  }, [hasStarted, isTimeUp, isSessionTakenOver, exam.id, student.id, queueActivityEvent, triggerSessionTakeoverLock]);

  // 4. Authoritative Server-Anchored Countdown Timer + 12s Heartbeat + Live IST Watermark Clock
  useEffect(() => {
    if (!hasStarted || isTimeUp || isSessionTakenOver) return;

    countdownTimerRef.current = setInterval(() => {
      setLiveTimeLabel(formatIstDateTime(new Date()));

      const next = computeRemainingFromServerClock();
      setRemainingSeconds(next);

      if (next <= 0 && !timeUpRef.current) {
        clearInterval(countdownTimerRef.current);
        timeUpRef.current = true;
        setIsTimeUp(true);
        queueActivityEvent('session_timeout', 'Exam timer expired');
        syncStudentExamSession(exam.id, student.id, {
          status: 'completed',
          violationCount: violationCountRef.current,
          tabSwitchCount: tabSwitchCountRef.current,
          answers: selectedAnswersRef.current,
          activityEvents: drainActivityEvents(),
          sessionToken: sessionTokenRef.current || undefined,
        });
        return;
      }

      if (next > 0 && next % 600 === 0) {
        const minsLeft = Math.round(next / 60);
        if (lastReminderMinRef.current !== minsLeft) {
          lastReminderMinRef.current = minsLeft;
          setPeriodicToast(
            minsLeft === 10
              ? 'Last 10 Minutes! Review your answers and prepare to submit.'
              : `Time Reminder: ${minsLeft} minutes remaining.`
          );
          setTimeout(() => setPeriodicToast(null), 6000);
        }
      }

      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec - lastHeartbeatSecRef.current >= HEARTBEAT_INTERVAL_SECONDS) {
        lastHeartbeatSecRef.current = nowSec;
        syncStudentExamSession(exam.id, student.id, {
          violationCount: violationCountRef.current,
          tabSwitchCount: tabSwitchCountRef.current,
          fullscreenExits: fullscreenExitsRef.current,
          currentQuestion: currentQuestionRef.current,
          answers: pendingAnswersSyncRef.current ? selectedAnswersRef.current : undefined,
          activityEvents: drainActivityEvents(),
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
          }
        });
      }
    }, 1000);

    return () => clearInterval(countdownTimerRef.current);
  }, [hasStarted, isTimeUp, isSessionTakenOver, exam.id, student.id, computeRemainingFromServerClock, queueActivityEvent, triggerSessionTakeoverLock]);

  // 5. Desktop Multi-Monitor & Mouse-Leave Check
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
      if (e.relatedTarget === null && (e.clientY <= 0 || e.clientX <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        setIsCursorOutside(true);
      }
    };

    const handleMouseEnter = () => setIsCursorOutside(false);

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

  // 6. Tab visibility logging (clear warning, NOT auto-disqualification) + fullscreen/split-screen guards
  useEffect(() => {
    if (!hasStarted || isTimeUp || isLockedByTeacher) return;

    const handleWindowBlur = () => {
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
        clearTimeout(blurDebounceRef.current);
        tabSwitchCountRef.current += 1;
        setTabSwitchCount(tabSwitchCountRef.current);
        setTabWarningBanner(
          `Tab switch detected (#${tabSwitchCountRef.current}). This activity has been recorded for your teacher.`
        );
        queueActivityEvent('visibility_changed', `Tab hidden / minimized (#${tabSwitchCountRef.current})`);
        syncStudentExamSession(exam.id, student.id, {
          sessionToken: sessionTokenRef.current || undefined,
          tabSwitchCount: tabSwitchCountRef.current,
          activityEvents: drainActivityEvents(),
        });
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
  }, [hasStarted, isTimeUp, isLockedByTeacher, exam.id, student.id, triggerViolation, clearViolationIfRestored, queueActivityEvent]);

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

  if (!isOpen) return null;

  const handleStartExam = async () => {
    if (!dndChecked || !rulesChecked || isStarting) return;
    if (needsEntryPin && !/^\d{4}$/.test(entryPinInput.trim())) {
      setStartError('Please enter the 4-digit Classroom Entry PIN given by Sir.');
      return;
    }
    setStartError(null);
    setIsStarting(true);

    const enteredFs = await requestDocFullscreen();
    if (enteredFs && getFullscreenElement()) {
      hasEnteredFullscreenRef.current = true;
    }

    if (!isDesktopDevice()) {
      try {
        (window.screen?.orientation as any)?.lock?.('portrait')?.catch?.(() => {});
      } catch {
        // unsupported on some browsers
      }
    }

    const deviceId = getOrCreateDeviceId();
    const sessionToken = createExamSessionToken(deviceId);
    deviceIdRef.current = deviceId;
    sessionTokenRef.current = sessionToken;

    const initialMultiMonitor = checkIsMultiMonitor();
    multiMonitorRef.current = initialMultiMonitor;
    if (initialMultiMonitor) {
      setMultiMonitorWarning(true);
    }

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
    tabSwitchCountRef.current = Number(serverSession?.tabSwitchCount) || 0;
    setViolationCount(violationCountRef.current);
    setTabSwitchCount(tabSwitchCountRef.current);

    if (serverSession?.answers && Object.keys(serverSession.answers).length > 0) {
      const mergedAnswers = { ...serverSession.answers, ...selectedAnswersRef.current };
      setSelectedAnswers(mergedAnswers);
      selectedAnswersRef.current = mergedAnswers;
    }

    const serverRemaining = computeRemainingFromServerClock();
    setRemainingSeconds(serverRemaining);

    if (serverSession?.status === 'locked') {
      lockedRef.current = true;
      setIsLockedByTeacher(true);
    } else if (serverRemaining <= 0 || serverSession?.status === 'completed') {
      timeUpRef.current = true;
      setIsTimeUp(true);
    } else if (!hasFetchedPaperRef.current && !protectedPaperUrl && !protectedQuestions?.length) {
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

    setTimeout(() => {
      baselineViewportRef.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    }, 800);
  };

  const handleReturnToFullscreen = async () => {
    const ok = await requestDocFullscreen();
    if (ok && getFullscreenElement()) {
      hasEnteredFullscreenRef.current = true;
      setIsFullscreenWarning(false);
      clearViolationIfRestored();
    }
  };

  const handleJumpToQuestion = (qNumber: number) => {
    setCurrentQuestion(qNumber);
    currentQuestionRef.current = qNumber;
    queueActivityEvent('question_changed', `Moved to Q${qNumber}`);
    const target = document.getElementById(`mec-exam-q-${qNumber}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    setCurrentQuestion(q.displayNumber);
    currentQuestionRef.current = q.displayNumber;

    try {
      localStorage.setItem(answersStorageKey, JSON.stringify(nextAnswers));
    } catch {
      // ignore storage quota errors
    }

    queueActivityEvent('answer_saved', `Saved answer for Q${q.displayNumber}`);

    if (!navigator.onLine) {
      pendingAnswersSyncRef.current = true;
      setAnswersSyncState('pending');
      return;
    }

    pendingAnswersSyncRef.current = true;
    setAnswersSyncState('saving');
    syncStudentExamSession(exam.id, student.id, {
      sessionToken: sessionTokenRef.current || undefined,
      answers: nextAnswers,
      currentQuestion: q.displayNumber,
      violationCount: violationCountRef.current,
      tabSwitchCount: tabSwitchCountRef.current,
      fullscreenExits: fullscreenExitsRef.current,
      activityEvents: drainActivityEvents(),
    }).then((res) => {
      if (res?.conflict) {
        triggerSessionTakeoverLock();
        return;
      }
      if (res?.session) {
        pendingAnswersSyncRef.current = false;
        setAnswersSyncState('synced');
      } else {
        setAnswersSyncState('pending');
      }
    });
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    await submitStudentExamSession(exam.id, student.id, selectedAnswersRef.current);
    try {
      localStorage.removeItem(answersStorageKey);
    } catch {
      // ignore
    }
    setIsSubmitting(false);
    setShowSubmitConfirm(false);
    setIsSubmitted(true);
    timeUpRef.current = true;
    setIsTimeUp(true);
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

  const answeredCount = shuffledQuestions.filter((q) => Boolean(selectedAnswers[q.originalQuestionId])).length;

  // ── PHASE 1: CLEAN PRE-FLIGHT CHECKLIST (NO CAMERA / NO SELFIE) ───
  if (!hasStarted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto font-sans">
        <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 text-slate-900 dark:text-slate-100 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold">{exam.title}</h3>
                <p className="text-xs text-slate-500">MEC Safe Exam Hall • {exam.duration} Minutes • Privacy-Friendly</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
            <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Exam Instructions &amp; Fair-Play Rules</span>
            </h4>
            <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1.5 list-disc pl-4">
              <li>
                <strong>No Camera or Microphone:</strong> This exam never accesses your camera, microphone, or personal photos.
              </li>
              <li>
                <strong>Single Active Device:</strong> Opening this exam on another phone, laptop, or tab locks the older session automatically.
              </li>
              <li>
                <strong>Activity Monitoring:</strong> Tab switches, fullscreen exits, and offline disconnects are recorded for teacher review.
              </li>
              <li>
                <strong>Server-Controlled Timer &amp; Autosave:</strong> Your remaining time runs on the server (IST). MCQ answers autosave locally if your network drops.
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
              <input
                type="checkbox"
                checked={dndChecked}
                onChange={(e) => setDndChecked(e.target.checked)}
                className="mt-0.5 rounded text-indigo-600 w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                I have muted calls/notifications (Do Not Disturb) so my exam is not interrupted.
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
                I agree to stay on one device, remain in fullscreen, and follow all examination rules.
              </span>
            </label>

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
                (needsEntryPin && entryPinInput.length !== 4) ||
                isStarting
              }
              onClick={handleStartExam}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              {isStarting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isStarting ? 'Starting Session...' : 'Start Exam'}</span>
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

      {/* Subtle Drifting Watermark (Name + Roll + Live IST Timestamp) */}
      <div className="pointer-events-none fixed inset-[-10%] z-20 flex flex-wrap items-center justify-around opacity-[0.14] overflow-hidden select-none mec-watermark-layer">
        {Array.from({ length: 42 }).map((_, i) => (
          <div
            key={i}
            className="transform -rotate-24 text-xs sm:text-sm font-mono font-black text-rose-700/90 drop-shadow-[0_0_1px_rgba(255,255,255,0.9)] p-5 tracking-wider whitespace-nowrap"
          >
            {student.name} • #{student.rollNumber} • {liveTimeLabel}
          </div>
        ))}
      </div>

      {/* Top HUD: Title, Connection, Autosave, Timer, Submit */}
      <header className="relative z-30 px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-xs sm:text-sm text-slate-100 truncate">{exam.title}</h3>
            <p className="text-[10px] text-slate-400 truncate">
              <strong>{student.name}</strong> • Roll #{student.rollNumber}
              {tabSwitchCount > 0 && (
                <span className="ml-2 text-amber-400 font-semibold">• Tab Switches: {tabSwitchCount}</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Autosave status */}
          {answersSyncState === 'pending' && (
            <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
              <CloudOff className="w-3 h-3" />
              Queued
            </span>
          )}
          {answersSyncState === 'saving' && (
            <span className="px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[10px] font-bold flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              Saving
            </span>
          )}
          {answersSyncState === 'synced' && shuffledQuestions.length > 0 && (
            <span className="hidden sm:flex px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold items-center gap-1">
              <Check className="w-3 h-3" />
              Saved
            </span>
          )}

          {/* Connection status */}
          {isOffline ? (
            <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
              <WifiOff className="w-3 h-3" />
              Offline
            </span>
          ) : (
            <span className="hidden md:flex px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold items-center gap-1">
              <Wifi className="w-3 h-3" />
              Online
            </span>
          )}

          {/* Live Timer Pill */}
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

          {!isTimeUp && !isLockedByTeacher && (
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Submit</span>
            </button>
          )}
        </div>
      </header>

      {/* Non-Disqualifying Tab Visibility Warning Banner */}
      {tabWarningBanner && !isLockedByTeacher && !isTimeUp && (
        <div className="relative z-30 flex items-center justify-between gap-2 px-4 py-1.5 bg-amber-500/95 text-slate-950 text-[11px] font-bold">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {tabWarningBanner}
          </span>
          <button
            type="button"
            onClick={() => setTabWarningBanner(null)}
            className="text-slate-900 hover:text-black font-black cursor-pointer px-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Secondary Warning Banners (Multi-monitor / Offline) */}
      {(multiMonitorWarning || isOffline) && !isLockedByTeacher && !isTimeUp && (
        <div className="relative z-30 flex flex-wrap items-center justify-center gap-3 px-4 py-1.5 bg-slate-800 border-b border-slate-700 text-amber-300 text-[11px] font-semibold">
          {multiMonitorWarning && (
            <span className="flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5" />
              Secondary display detected — logged for teacher review.
            </span>
          )}
          {isOffline && (
            <span className="flex items-center gap-1.5">
              <WifiOff className="w-3.5 h-3.5" />
              Connection lost — answers are queued safely and will sync on reconnect.
            </span>
          )}
        </div>
      )}

      {/* Question Navigation Bar (when structured questions exist) */}
      {shuffledQuestions.length > 0 && !isTimeUp && !isLockedByTeacher && (
        <div className="relative z-30 px-4 py-2 bg-slate-900/75 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] font-mono text-slate-400 shrink-0 mr-1">
            Questions ({answeredCount}/{shuffledQuestions.length}):
          </span>
          {shuffledQuestions.map((q) => {
            const isAnswered = Boolean(selectedAnswers[q.originalQuestionId]);
            const isCurrent = currentQuestion === q.displayNumber;
            return (
              <button
                key={q.originalQuestionId}
                type="button"
                onClick={() => handleJumpToQuestion(q.displayNumber)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors shrink-0 cursor-pointer border ${
                  isCurrent
                    ? 'bg-indigo-600 text-white border-indigo-400'
                    : isAnswered
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                Q{q.displayNumber}
              </button>
            );
          })}
        </div>
      )}

      {periodicToast && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xl animate-bounce">
          {periodicToast}
        </div>
      )}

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
        <div className="absolute inset-0 z-40 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mb-4 animate-ping">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-rose-500 mb-2">WARNING: {violationReason.toUpperCase()}!</h2>
          <p className="text-sm text-slate-300 max-w-md mb-4">
            Return to the full exam screen immediately to continue.
          </p>
          <p className="text-xs font-mono font-bold text-amber-300 mb-5">
            Alert {violationCount} of {maxGraceStrikes}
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
          <p className="text-xs text-slate-400">Exam will lock for teacher review in {graceSecondsLeft} seconds.</p>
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
            Your student ID ({student.name} • #{student.rollNumber}) started this exam on another device or tab. This older session has been locked.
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

      {/* TEACHER LOCK OVERLAY */}
      {isLockedByTeacher && !isSessionTakenOver && (
        <div className="absolute inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-rose-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-rose-500 mb-3 tracking-tight">EXAM SESSION LOCKED</h2>
          <p className="text-sm text-slate-300 max-w-lg mb-6 leading-relaxed">
            Reason: <strong>{violationReason}</strong>.
          </p>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300 max-w-md mb-6 text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Student:</span>
              <strong className="text-white">{student.name} (#{student.rollNumber})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Time Remaining (Server):</span>
              <strong className="text-indigo-400 font-mono">{formatTimer(remainingSeconds)}</strong>
            </div>
            <p className="text-amber-400 font-semibold pt-1 border-t border-white/10">
              Please inform Sir in the classroom to unlock your screen and resume.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 animate-pulse">
            <RotateCcw className="w-3.5 h-3.5 animate-spin" />
            <span>Waiting for Sir to unlock your screen...</span>
          </div>
        </div>
      )}

      {/* SUBMISSION CONFIRMATION MODAL */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-[55] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold">Submit Exam?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {shuffledQuestions.length > 0
                ? `You have answered ${answeredCount} of ${shuffledQuestions.length} questions.`
                : 'Make sure you have completed your answer sheet before submitting.'}{' '}
              Once submitted, you cannot re-enter this exam.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Keep Working
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSubmit}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{isSubmitting ? 'Submitting...' : 'Confirm Submit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBMITTED / TIME UP OVERLAY */}
      {isTimeUp && (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-emerald-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-white mb-2">
            {isSubmitted ? 'EXAM SUBMITTED!' : 'TIME IS UP!'}
          </h2>
          <p className="text-base text-slate-300 max-w-md mb-6">
            {isSubmitted
              ? 'Your exam session has been recorded safely. Thank you!'
              : 'The examination period has ended. Put down your pen and submit your physical answer sheet to Sir.'}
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

      {/* QUESTION PAPER CONTENT DISPLAY */}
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

        {shuffledQuestions.length > 0 && (
          <div className="w-full max-w-4xl space-y-4">
            {shuffledQuestions.map((q, qIdx) => {
              const chosenCanonical = selectedAnswers[q.originalQuestionId];
              return (
                <div
                  id={`mec-exam-q-${q.displayNumber}`}
                  key={q.originalQuestionId}
                  className="bg-white text-slate-900 rounded-2xl shadow-xl p-5 border border-slate-200 space-y-3 scroll-mt-4"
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
