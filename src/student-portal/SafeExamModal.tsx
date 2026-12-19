/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ShieldAlert,
  Clock,
  AlertTriangle,
  BellOff,
  Maximize2,
  Lock,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { QuestionPaperItem, StudentExamSession } from '../exams/types';
import {
  updateStudentExamSession,
  subscribeToLiveExam,
} from '../exams/examService';
import { Student } from '../students/types';

interface SafeExamModalProps {
  exam: QuestionPaperItem;
  student: Student;
  isOpen: boolean;
  onClose: () => void;
}

export const SafeExamModal: React.FC<SafeExamModalProps> = ({
  exam,
  student,
  isOpen,
  onClose,
}) => {
  // Pre-flight check states
  const [dndChecked, setDndChecked] = useState(false);
  const [rulesChecked, setRulesChecked] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Live session states
  const initialDurationSeconds = (exam.duration || 60) * 60;
  const [remainingSeconds, setRemainingSeconds] = useState(initialDurationSeconds);
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Security & Lock states
  const [isBlurred, setIsBlurred] = useState(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number | null>(null);
  const [isLockedByTeacher, setIsLockedByTeacher] = useState(false);
  const [violationCount, setViolationCount] = useState(0);

  // Periodic Reminder state
  const [periodicToast, setPeriodicToast] = useState<string | null>(null);

  // Refs for timers and wakeLock
  const countdownTimerRef = useRef<any>(null);
  const graceTimerRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);

  // 1. Subscribe to teacher's live updates (e.g. Sir unlocking the exam or extending time)
  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = subscribeToLiveExam(exam.id, (current) => {
      const mySession = current.liveSessions?.[student.id];
      if (mySession) {
        if (mySession.status === 'locked') {
          setIsLockedByTeacher(true);
        } else if (mySession.status === 'in_exam') {
          setIsLockedByTeacher(false);
          setIsBlurred(false);
          setGraceSecondsLeft(null);
        } else if (mySession.status === 'completed') {
          setIsTimeUp(true);
        }

        // Realtime sync if Sir extended time (+5m or +10m)
        if (
          mySession.remainingSeconds !== undefined &&
          mySession.remainingSeconds > 0 &&
          Math.abs(mySession.remainingSeconds - remainingSeconds) > 10
        ) {
          setRemainingSeconds(mySession.remainingSeconds);
          setIsTimeUp(false);
          setPeriodicToast(`⏰ Time Extended: ${Math.round(mySession.remainingSeconds / 60)} minutes remaining.`);
          setTimeout(() => setPeriodicToast(null), 6000);
        }
      }
    });

    return () => unsubscribe();
  }, [isOpen, exam.id, student.id, remainingSeconds]);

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

  // 3. Main Exam Countdown Timer & 10-Minute Periodic Reminders
  useEffect(() => {
    if (!hasStarted || isLockedByTeacher || isTimeUp) return;

    countdownTimerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current);
          setIsTimeUp(true);
          updateStudentExamSession(exam.id, student.id, {
            status: 'completed',
            remainingSeconds: 0,
          });
          return 0;
        }

        const next = prev - 1;

        // Every 10 minutes (600 seconds), trigger periodic toast reminder
        if (next % 600 === 0 && next > 0) {
          const minsLeft = Math.round(next / 60);
          setPeriodicToast(`⏰ Time Reminder: ${minsLeft} minutes remaining.`);
          setTimeout(() => setPeriodicToast(null), 5000);
        }

        // 10 minutes warning alert
        if (next === 600) {
          setPeriodicToast('⚠️ Last 10 Minutes! Finish writing on your physical sheet.');
          setTimeout(() => setPeriodicToast(null), 8000);
        }

        // Periodically sync remaining time to Firestore
        if (next % 30 === 0) {
          updateStudentExamSession(exam.id, student.id, {
            remainingSeconds: next,
            status: 'in_exam',
          });
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(countdownTimerRef.current);
  }, [hasStarted, isLockedByTeacher, isTimeUp, exam.id, student.id]);

  // 4. Tab-switch, Window Blur, and 5-Second Grace Rule
  useEffect(() => {
    if (!hasStarted || isTimeUp || isLockedByTeacher) return;

    const handleWindowBlur = () => {
      setIsBlurred(true);
      setViolationCount((v) => v + 1);

      // Start 5-second grace countdown
      setGraceSecondsLeft(5);

      clearInterval(graceTimerRef.current);
      let count = 5;
      graceTimerRef.current = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setGraceSecondsLeft(count);
        } else {
          // Grace period expired (> 5 seconds out) -> LOCK EXAM!
          clearInterval(graceTimerRef.current);
          setGraceSecondsLeft(null);
          setIsLockedByTeacher(true);
          updateStudentExamSession(exam.id, student.id, {
            status: 'locked',
            lockReason: 'Left exam window for > 5 seconds',
            violationCount: violationCount + 1,
          });
        }
      }, 1000);
    };

    const handleWindowFocus = () => {
      // Returned within grace period?
      if (graceSecondsLeft !== null && graceSecondsLeft > 0) {
        clearInterval(graceTimerRef.current);
        setGraceSecondsLeft(null);
        setIsBlurred(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleWindowBlur();
      } else {
        handleWindowFocus();
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(graceTimerRef.current);
    };
  }, [hasStarted, isTimeUp, isLockedByTeacher, graceSecondsLeft, violationCount, exam.id, student.id]);

  // 5. Anti-cheat event blockers (Right click, copy, print, printscreen, screenshots)
  useEffect(() => {
    if (!hasStarted) return;

    const preventContext = (e: MouseEvent) => e.preventDefault();
    const preventKeys = (e: KeyboardEvent) => {
      // Block PrintScreen, Ctrl+P, Ctrl+C, Ctrl+S, F12, macOS Screenshot (Cmd+Shift+3/4/5)
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key)) ||
        (e.ctrlKey && ['p', 'c', 's', 'u'].includes(e.key.toLowerCase())) ||
        (e.metaKey && ['p', 'c', 's', 'u'].includes(e.key.toLowerCase())) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        setIsBlurred(true);
      }
    };

    document.addEventListener('contextmenu', preventContext);
    document.addEventListener('keydown', preventKeys);

    return () => {
      document.removeEventListener('contextmenu', preventContext);
      document.removeEventListener('keydown', preventKeys);
    };
  }, [hasStarted]);

  if (!isOpen) return null;

  const handleStartExam = () => {
    if (!dndChecked || !rulesChecked) return;

    // Try requesting fullscreen
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // fullscreen optional fallback
    }

    setHasStarted(true);
    updateStudentExamSession(exam.id, student.id, {
      studentName: student.name,
      rollNumber: student.rollNumber,
      status: 'in_exam',
      startedAt: new Date().toISOString(),
      remainingSeconds: initialDurationSeconds,
      violationCount: 0,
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

  // ── PHASE 1: PRE-FLIGHT CHECKLIST (DND & RULES) ──────────────────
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
                <strong>Turn on Do Not Disturb (DND) / Mute Calls:</strong> If a phone call or notification interrupts your screen, the exam will immediately blackout.
              </li>
              <li>
                <strong>5-Second Grace Rule:</strong> If you accidentally switch apps or minimize, you must return within <strong>5 seconds</strong>. After 5 seconds, your exam will be locked permanently until Sir unlocks it.
              </li>
              <li>
                <strong>No Screenshots or Screen Shares:</strong> Screenshots, copy, and split-screen are strictly prohibited and watermarked with your Roll #{student.rollNumber}.
              </li>
              <li>
                <strong>Auto-Close:</strong> When the timer hits 00:00, the question paper will disappear automatically.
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
                🔕 I have enabled Do Not Disturb (DND) / muted all calls and notifications on my phone.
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
                🛡️ I agree to the 5-second grace rule and understand that leaving the exam window will lock my exam.
              </span>
            </label>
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
              disabled={!dndChecked || !rulesChecked}
              onClick={handleStartExam}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Enter Safe Exam Mode</span>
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
      `}</style>

      {/* Dynamic Watermark Background (Name & Roll Number repeated) */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-wrap items-center justify-around opacity-4 overflow-hidden select-none">
        {Array.from({ length: 48 }).map((_, i) => (
          <div key={i} className="transform -rotate-25 text-sm font-mono font-black text-white p-6 tracking-widest">
            {student.name} • #{student.rollNumber}
          </div>
        ))}
      </div>

      {/* Top HUD: Title, Student Info, Live Timer */}
      <header className="relative z-30 px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-xs sm:text-sm text-slate-100">{exam.title}</h3>
            <p className="text-[10px] text-slate-400">
              Candidate: <strong>{student.name}</strong> • Roll #{student.rollNumber}
            </p>
          </div>
        </div>

        {/* Live Timer Pill */}
        <div className="flex items-center gap-2">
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

      {/* Periodic 10-Minute Reminder Toast */}
      {periodicToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xl animate-bounce">
          {periodicToast}
        </div>
      )}

      {/* 5-SECOND GRACE ALERT OVERLAY */}
      {isBlurred && graceSecondsLeft !== null && graceSecondsLeft > 0 && !isLockedByTeacher && (
        <div className="absolute inset-0 z-40 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mb-4 animate-ping">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-rose-500 mb-2">WARNING: YOU LEFT THE EXAM!</h2>
          <p className="text-sm text-slate-300 max-w-md mb-6">
            Switching apps, minimizing, or clicking notifications is forbidden. Return to the exam screen immediately.
          </p>
          <div className="w-24 h-24 rounded-full border-4 border-rose-500 flex items-center justify-center text-3xl font-mono font-black text-rose-400 mb-4 animate-pulse">
            00:0{graceSecondsLeft}
          </div>
          <p className="text-xs text-slate-400">Exam will automatically lock in {graceSecondsLeft} seconds.</p>
        </div>
      )}

      {/* TEACHER LOCK OVERLAY (Left app > 5s) */}
      {isLockedByTeacher && (
        <div className="absolute inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-rose-600 text-white flex items-center justify-center mb-6 shadow-2xl">
            <Lock className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-black text-rose-500 mb-3 tracking-tight">EXAM SESSION LOCKED</h2>
          <p className="text-sm text-slate-300 max-w-lg mb-6 leading-relaxed">
            Your examination has been locked because you stayed outside the exam window for more than 5 seconds.
          </p>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300 max-w-md mb-6 text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Student:</span>
              <strong className="text-white">{student.name} (#{student.rollNumber})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Time Paused At:</span>
              <strong className="text-indigo-400 font-mono">{formatTimer(remainingSeconds)} remaining</strong>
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

      {/* QUESTION PAPER CONTENT DISPLAY (Protected & Non-downloadable) */}
      <main className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-start">
        {exam.questionFileUrl ? (
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl p-4 sm:p-6 overflow-hidden relative select-none">
            {exam.questionFileType === 'image' || exam.questionFileUrl.startsWith('data:image') ? (
              <img
                src={exam.questionFileUrl}
                alt="Exam Paper"
                className="w-full h-auto object-contain rounded-lg pointer-events-none select-none"
                onContextMenu={(e) => e.preventDefault()}
                draggable={false}
              />
            ) : (
              <iframe
                src={`${exam.questionFileUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                title="Protected Exam Paper"
                className="w-full h-[80vh] rounded-lg border-none"
              />
            )}
          </div>
        ) : (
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
