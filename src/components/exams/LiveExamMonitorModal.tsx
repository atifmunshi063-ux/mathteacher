/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ShieldAlert,
  Clock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Share2,
  ExternalLink,
  Plus,
  Volume2,
  VolumeX,
  WifiOff,
  Monitor,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  History,
} from 'lucide-react';
import { QuestionPaperItem, StudentExamSession, ExamActivityEvent } from '../../exams/types';
import {
  unlockStudentExam,
  unlockAllStudents,
  addStudentExtraTime,
  addBatchExtraTime,
  forceCompleteStudentExam,
  toggleStudentWhitelist,
  publishExamQuestionPaper,
  generateRandomFourDigitPin,
  setExamEntryPin,
  fetchStudentActivityLog,
  subscribeToTeacherExamSessions,
} from '../../exams/examService';
import { formatIstDateTime } from '../../exams/examTimeGate';
import { getAllStudents } from '../../students/service';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

interface LiveExamMonitorModalProps {
  exam: QuestionPaperItem;
  isOpen: boolean;
  onClose: () => void;
  onUpdateExam: (updated: QuestionPaperItem) => void;
}

// 2x 30s heartbeat interval + 5s jitter buffer prevents false Offline flags
const HEARTBEAT_STALE_MS = 65000;
const SOUND_MUTE_STORAGE_KEY = 'mec_exam_monitor_muted';

function isSessionOffline(session: StudentExamSession | undefined, nowMs: number): boolean {
  if (!session || session.status !== 'in_exam') return false;
  if (session.isOffline) return true;
  const hbMs =
    Number(session.lastHeartbeatAtMs) ||
    (session.lastHeartbeatAt ? Date.parse(session.lastHeartbeatAt) : NaN);
  if (!Number.isFinite(hbMs) || hbMs <= 0) return false;
  return nowMs - hbMs > HEARTBEAT_STALE_MS;
}

function computeStudentRiskBadge(session: StudentExamSession | undefined): {
  label: 'Clean' | 'Review' | 'High Risk';
  classes: string;
  detail: string;
} {
  if (!session) {
    return {
      label: 'Clean',
      classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      detail: 'No activity flags recorded.',
    };
  }
  const violations = Number(session.violationCount) || 0;
  const disconnects = Array.isArray(session.offlineDisconnects) ? session.offlineDisconnects.length : 0;
  const fullscreenExits = Number(session.fullscreenExits) || 0;
  const multiMonitor = Boolean(session.multiMonitorDetected);

  const score =
    violations +
    (disconnects > 0 ? Math.min(2, disconnects) : 0) +
    (fullscreenExits > 0 ? 1 : 0) +
    (multiMonitor ? 2 : 0);

  const detail = `Violations: ${violations} • Fullscreen Exits: ${fullscreenExits} • Offline Drops: ${disconnects} • Multi-Monitor: ${multiMonitor ? 'Yes' : 'No'}`;

  if (score >= 3 || session.lockReason?.toLowerCase().includes('maximum violation')) {
    return {
      label: 'High Risk',
      classes: 'bg-rose-600 text-white',
      detail,
    };
  }
  if (score >= 1) {
    return {
      label: 'Review',
      classes: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
      detail,
    };
  }
  return {
    label: 'Clean',
    classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    detail,
  };
}

function playMonitorAlertChime(kind: 'locked' | 'offline'): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'locked' ? 'triangle' : 'sine';
    const baseFreq = kind === 'locked' ? 880 : 587;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
    if (kind === 'locked') {
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.14);
    }
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // Audio playback blocked by browser policy until user interacts
  }
}

export const LiveExamMonitorModal: React.FC<LiveExamMonitorModalProps> = ({
  exam: initialExam,
  isOpen,
  onClose,
  onUpdateExam,
}) => {
  const [activeTab, setActiveTab] = useState<'monitoring' | 'whitelist' | 'paper'>('monitoring');
  const [exam, setExam] = useState<QuestionPaperItem>(initialExam);
  const [liveSessionsMap, setLiveSessionsMap] = useState<Record<string, StudentExamSession>>(
    initialExam.liveSessions || {}
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activityLogStudent, setActivityLogStudent] = useState<{
    name: string;
    rollNumber: string;
    events: ExamActivityEvent[];
  } | null>(null);
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const prevStatusMapRef = useRef<Record<string, { status: string; offline: boolean }>>({});

  useEffect(() => {
    setExam(initialExam);
    setLiveSessionsMap(initialExam.liveSessions || {});
  }, [initialExam]);

  // 5-second ticker so stale heartbeats (> 30s) show Offline badge promptly
  useEffect(() => {
    if (!isOpen) return;
    const ticker = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(ticker);
  }, [isOpen]);

  // Narrow polling subscription to independent subcollection endpoint (zero full exam list reads)
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToTeacherExamSessions(initialExam.id, (sessions) => {
      setLiveSessionsMap(sessions);
    });
    return () => unsub();
  }, [isOpen, initialExam.id]);

  // Teacher Dashboard Live Sound Alert: chime on transition to 'locked' or 'offline'
  useEffect(() => {
    if (!isOpen) {
      prevStatusMapRef.current = {};
      return;
    }

    const sessions = liveSessionsMap;
    const prev = prevStatusMapRef.current;
    const hasBaseline = Object.keys(prev).length > 0;
    let lockedAlert = false;
    let offlineAlert = false;
    const nextMap: Record<string, { status: string; offline: boolean }> = {};

    Object.entries(sessions).forEach(([stdId, s]) => {
      const offline = isSessionOffline(s, nowMs);
      nextMap[stdId] = { status: s.status, offline };
      if (hasBaseline) {
        const old = prev[stdId];
        if (s.status === 'locked' && old?.status !== 'locked') {
          lockedAlert = true;
        } else if (offline && !old?.offline) {
          offlineAlert = true;
        }
      }
    });

    prevStatusMapRef.current = nextMap;

    if (!isSoundMuted) {
      if (lockedAlert) playMonitorAlertChime('locked');
      else if (offlineAlert) playMonitorAlertChime('offline');
    }
  }, [liveSessionsMap, nowMs, isOpen, isSoundMuted]);

  const handleToggleSoundMute = () => {
    setIsSoundMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_MUTE_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleRotateEntryPin = () => {
    const updated = setExamEntryPin(exam.id, generateRandomFourDigitPin());
    if (updated) {
      setExam(updated);
      onUpdateExam(updated);
    }
  };

  const handleClearEntryPin = () => {
    const updated = setExamEntryPin(exam.id, undefined);
    if (updated) {
      setExam(updated);
      onUpdateExam(updated);
    }
  };

  if (!isOpen) return null;

  const allBatchStudents = getAllStudents().filter((s) => {
    if (!exam.targetBatchId || exam.targetBatchId === 'all') {
      return s.className.includes(exam.academicClass);
    }
    return s.batchId === exam.targetBatchId || s.className.includes(exam.academicClass);
  });

  const whitelistedSet = new Set(exam.whitelistedStudentIds || []);
  const sessions = liveSessionsMap;

  const handleUnlock = (studentId: string) => {
    unlockStudentExam(exam.id, studentId);
  };

  const handleUnlockAll = () => {
    unlockAllStudents(exam.id);
  };

  const handleAddExtraTime = (studentId: string, mins: number) => {
    addStudentExtraTime(exam.id, studentId, mins);
  };

  const handleAddBatchExtraTime = (mins: number) => {
    addBatchExtraTime(exam.id, mins);
  };

  const handleForceComplete = (studentId: string, studentName: string) => {
    if (window.confirm(`Are you sure you want to end ${studentName}'s exam session and collect their sheet?`)) {
      forceCompleteStudentExam(exam.id, studentId);
    }
  };

  const handleToggleWhitelist = (studentId: string, allow: boolean) => {
    toggleStudentWhitelist(exam.id, studentId, allow);
  };

  const handleAllowAll = () => {
    allBatchStudents.forEach((s) => {
      toggleStudentWhitelist(exam.id, s.id, true);
    });
  };

  const handleTogglePublish = () => {
    const next = !exam.isQuestionPublished;
    const updated = publishExamQuestionPaper(exam.id, next);
    if (updated) onUpdateExam(updated);
  };

  const formatTimer = (sec?: number) => {
    if (sec === undefined || sec === null) return '--:--';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const lockedCount = Object.values(sessions).filter((s) => s.status === 'locked').length;
  const inExamCount = Object.values(sessions).filter((s) => s.status === 'in_exam').length;
  const offlineCount = Object.values(sessions).filter((s) => isSessionOffline(s, nowMs)).length;
  const completedCount = Object.values(sessions).filter((s) => s.status === 'completed').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto font-sans">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base tracking-tight">{exam.title}</h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {exam.paperCode}
                </span>
                {lockedCount > 0 && (
                  <span className="animate-pulse text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {lockedCount} Locked
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {exam.academicClass} • {exam.targetBatchName || 'General'} • Full Marks: {exam.maximumMarks} • Duration: {exam.duration}m
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSoundMute}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                isSoundMuted
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
              title={isSoundMuted ? 'Unmute live lock/offline sound alerts' : 'Mute live lock/offline sound alerts'}
            >
              {isSoundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isSoundMuted ? 'Muted' : 'Alerts On'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Quick Action Bar & Real-time Remote Controls */}
        <div className="px-6 py-3 bg-indigo-50/60 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                In Exam: <strong className="font-mono">{inExamCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                Locked: <strong className="font-mono">{lockedCount}</strong>
              </span>
            </div>
            {offlineCount > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  Offline: <strong className="font-mono">{offlineCount}</strong>
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Completed: <strong className="font-mono">{completedCount}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">
                Permitted: <strong className="font-mono">{whitelistedSet.size}</strong>/{allBatchStudents.length}
              </span>
            </div>

            {/* Batch Time Controls */}
            {inExamCount > 0 && (
              <div className="flex items-center gap-1.5 border-l border-indigo-200 dark:border-indigo-800 pl-3">
                <span className="text-[11px] text-slate-500 font-semibold">Batch Time:</span>
                <button
                  type="button"
                  onClick={() => handleAddBatchExtraTime(5)}
                  className="px-2 py-0.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[11px] transition-colors cursor-pointer"
                  title="Add 5 minutes to all active candidates"
                >
                  +5m All
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBatchExtraTime(10)}
                  className="px-2 py-0.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[11px] transition-colors cursor-pointer"
                  title="Add 10 minutes to all active candidates"
                >
                  +10m All
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Unlock All Button when any student is locked */}
            {lockedCount > 0 && (
              <Button
                size="sm"
                variant="primary"
                onClick={handleUnlockAll}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-1.5 px-3 rounded-xl flex items-center gap-1.5 shadow-sm animate-pulse cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock All Locked ({lockedCount})</span>
              </Button>
            )}

            {/* 4-Digit Classroom Entry PIN Control */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
              <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              {exam.entryPin ? (
                <>
                  <span className="font-mono font-black text-xs tracking-widest text-indigo-700 dark:text-indigo-300 px-1">
                    {exam.entryPin}
                  </span>
                  <button
                    type="button"
                    onClick={handleRotateEntryPin}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Rotate 4-digit Classroom Entry PIN"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClearEntryPin}
                    className="text-[10px] text-rose-500 hover:text-rose-700 font-bold px-1 cursor-pointer"
                    title="Disable Entry PIN"
                  >
                    Off
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleRotateEntryPin}
                  className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                  title="Generate a 4-digit Classroom Entry PIN"
                >
                  Set PIN
                </button>
              )}
            </div>

            {/* Post-Exam Question Paper Publish Button */}
            <button
              type="button"
              onClick={handleTogglePublish}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                exam.isQuestionPublished
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50'
              }`}
              title={
                exam.isQuestionPublished
                  ? 'Question paper is currently downloadable for all students'
                  : 'Publish question paper so students can download it for practice'
              }
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>
                {exam.isQuestionPublished ? 'Paper Live (Click to Unpublish)' : 'Publish Question Paper'}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="px-6 pt-3 border-b border-slate-200 dark:border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('monitoring')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'monitoring'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Live Student Sessions ({whitelistedSet.size})
          </button>
          <button
            onClick={() => setActiveTab('whitelist')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'whitelist'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Student Whitelist &amp; Access ({whitelistedSet.size}/{allBatchStudents.length})
          </button>
          <button
            onClick={() => setActiveTab('paper')}
            className={`px-4 py-2 font-bold text-xs border-b-2 transition-all cursor-pointer ${
              activeTab === 'paper'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            Uploaded Question Paper Preview
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* TAB 1: Live Monitoring & Unlock Control */}
          {activeTab === 'monitoring' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>
                  Real-time status of whitelisted candidates. If a candidate leaves the window for &gt; 5s, they are automatically locked.
                </span>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Live Sync Active
                </span>
              </div>

              {allBatchStudents.filter((s) => whitelistedSet.has(s.id)).length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  No students have been permitted yet for this exam session. Go to the <strong>&quot;Student Whitelist&quot;</strong> tab to allow students.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allBatchStudents
                    .filter((s) => whitelistedSet.has(s.id))
                    .map((std) => {
                      const session: StudentExamSession | undefined = sessions[std.id];
                      const status = session?.status || 'not_started';
                      const isLocked = status === 'locked';
                      const isInExam = status === 'in_exam';
                      const isCompleted = status === 'completed';
                      const isOffline = isSessionOffline(session, nowMs);
                      const disconnectCount =
                        (session as any)?.offlineDisconnectCount ?? session?.offlineDisconnects?.length ?? 0;
                      const tabSwitches = Number(session?.tabSwitchCount) || 0;
                      const activityEvents = session?.activityLog || [];
                      const activityCount = (session as any)?.activityCount ?? activityEvents.length;
                      const lastActivityTs = session?.lastActivityAt || session?.lastActiveAt;
                      const riskBadge = computeStudentRiskBadge(session);

                      return (
                        <div
                          key={std.id}
                          className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                            isLocked
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 shadow-md ring-2 ring-rose-500/50'
                              : isOffline
                              ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 shadow-sm ring-2 ring-amber-400/40'
                              : isInExam
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/80 shadow-2xs'
                              : isCompleted
                              ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/80'
                              : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-750'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 truncate">
                                <span className="font-bold text-sm truncate">{std.name}</span>
                                <span className="font-mono text-[10px] text-slate-500">#{std.rollNumber}</span>
                              </div>

                              {/* Time Pill */}
                              {session && (isInExam || isLocked) && (
                                <span
                                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 ${
                                    isLocked
                                      ? 'bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                                      : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                                  }`}
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>{formatTimer(session.remainingSeconds)}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {isLocked ? (
                                <span className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>Locked: {session?.lockReason || 'Left App > 5s'}</span>
                                </span>
                              ) : isOffline ? (
                                <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                                  <WifiOff className="w-3.5 h-3.5" />
                                  <span>Disconnected</span>
                                </span>
                              ) : isInExam ? (
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                  <span>In progress</span>
                                </span>
                              ) : isCompleted ? (
                                <span className="font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Submitted</span>
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium">Not started</span>
                              )}

                              {tabSwitches > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold">
                                  {tabSwitches} Tab {tabSwitches === 1 ? 'Switch' : 'Switches'}
                                </span>
                              )}

                              {session && session.violationCount > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold">
                                  {session.violationCount} {session.violationCount === 1 ? 'Alert' : 'Alerts'}
                                </span>
                              )}

                              {session && (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${riskBadge.classes}`}
                                  title={riskBadge.detail}
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                  {riskBadge.label}
                                </span>
                              )}

                              {isOffline && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white flex items-center gap-1 animate-pulse">
                                  <WifiOff className="w-3 h-3" />
                                  Offline / Disconnected
                                </span>
                              )}

                              {!isOffline && session?.lastOfflineGapSeconds ? (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                                  Last Gap: {session.lastOfflineGapSeconds}s ({disconnectCount}×)
                                </span>
                              ) : null}

                              {session?.multiMonitorDetected && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 flex items-center gap-1">
                                  <Monitor className="w-3 h-3" />
                                  Multi-Monitor
                                </span>
                              )}
                            </div>

                            {session && (
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                                <span>Last activity: {formatIstDateTime(lastActivityTs)}</span>
                                {activityCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const events =
                                        activityEvents.length > 0
                                          ? activityEvents
                                          : await fetchStudentActivityLog(exam.id, std.id);
                                      setActivityLogStudent({
                                        name: std.name,
                                        rollNumber: std.rollNumber,
                                        events,
                                      });
                                    }}
                                    className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    <History className="w-3 h-3" />
                                    Log ({activityCount})
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Candidate Actions */}
                          <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {isInExam && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleAddExtraTime(std.id, 5)}
                                    className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                                    title="Add 5 minutes for this candidate"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>5m</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleForceComplete(std.id, std.name)}
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-750 text-slate-700 dark:text-slate-300 text-[10px] font-semibold transition-colors cursor-pointer"
                                    title="Finish and collect physical sheet"
                                  >
                                    Collect Sheet
                                  </button>
                                </>
                              )}
                            </div>

                            <div>
                              {isLocked ? (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleUnlock(std.id)}
                                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-1.5 px-3 rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                  <span>Unlock Candidate</span>
                                </Button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleWhitelist(std.id, false)}
                                  className="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                                  title="Revoke exam access"
                                >
                                  Exclude
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Whitelist Management */}
          {activeTab === 'whitelist' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Exam Attendance &amp; Access Whitelist
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Select students who are present in class to take this exam. Unchecked students cannot view or leak the paper.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={handleAllowAll} className="text-xs font-bold cursor-pointer">
                    <UserCheck className="w-3.5 h-3.5 mr-1" /> Permit All Present ({allBatchStudents.length})
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {allBatchStudents.map((std) => {
                  const isPermitted = whitelistedSet.has(std.id);
                  return (
                    <div
                      key={std.id}
                      onClick={() => handleToggleWhitelist(std.id, !isPermitted)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${
                        isPermitted
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 shadow-2xs font-semibold'
                          : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs truncate">{std.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Roll #{std.rollNumber}</p>
                      </div>
                      <div className="shrink-0">
                        {isPermitted ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-700" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Question Paper Preview */}
          {activeTab === 'paper' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold">Question Paper Document</h4>
                  <p className="text-xs text-slate-500">
                    Status: {exam.isQuestionPublished ? 'Published (Downloadable)' : 'Secured (Exam Mode Only)'}
                  </p>
                </div>
                {exam.questionFileUrl && (
                  <a
                    href={exam.questionFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <span>Open in Full Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {exam.questionFileUrl ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-950 p-2 min-h-[400px] flex items-center justify-center">
                  {exam.questionFileType === 'image' || exam.questionFileUrl.startsWith('data:image') ? (
                    <img
                      src={exam.questionFileUrl}
                      alt="Question Paper"
                      className="max-h-[600px] w-auto rounded-lg shadow-md object-contain mx-auto"
                    />
                  ) : (
                    <iframe
                      src={exam.questionFileUrl}
                      title="Question Paper Preview"
                      className="w-full h-[550px] rounded-lg border-none"
                    />
                  )}
                </div>
              ) : (
                <div className="p-12 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  No question paper file uploaded yet. Click &quot;Edit Exam&quot; to upload a PDF or image file.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Privacy-Friendly Student Activity Log Modal */}
      {activityLogStudent && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivityLogStudent(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 max-w-lg w-full max-h-[80vh] flex flex-col gap-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Activity Log — {activityLogStudent.name} (#{activityLogStudent.rollNumber})
                </h4>
                <p className="text-[11px] text-slate-500">All timestamps shown in IST (Asia/Kolkata)</p>
              </div>
              <button
                type="button"
                onClick={() => setActivityLogStudent(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pr-1">
              {[...activityLogStudent.events].reverse().map((evt, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-[11px] text-indigo-700 dark:text-indigo-300">
                      {evt.type}
                    </span>
                    {evt.detail && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{evt.detail}</p>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {formatIstDateTime(evt.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
