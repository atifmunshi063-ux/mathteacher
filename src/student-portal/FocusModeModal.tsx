/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  CheckCircle2,
  BookOpen,
  Sigma,
  Sparkles,
  Volume2,
  VolumeX,
  Clock,
  ChevronRight,
  Flame,
  FileText,
} from 'lucide-react';
import { useStudentContext } from './StudentContext';
import { useHomework } from '../homework/useHomework';
import { MathMarkdown } from '../components/common/MathView';
import { Badge } from '../components/common/Badge';

interface FocusModeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COMMON_FORMULAS = [
  {
    topic: 'Quadratic Roots',
    latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
  },
  {
    topic: 'Pythagorean Identity',
    latex: '\\sin^2\\theta + \\cos^2\\theta = 1',
  },
  {
    topic: 'Arithmetic Progression Sum',
    latex: 'S_n = \\frac{n}{2}[2a + (n-1)d]',
  },
  {
    topic: 'Calculus Derivative Power Rule',
    latex: '\\frac{d}{dx}(x^n) = n x^{n-1}',
  },
  {
    topic: 'Logarithm Product Rule',
    latex: '\\log_b(xy) = \\log_b(x) + \\log_b(y)',
  },
];

export const FocusModeModal: React.FC<FocusModeModalProps> = ({ isOpen, onClose }) => {
  const { activeStudent } = useStudentContext();
  const { allAssignments } = useHomework();

  // Preset durations in minutes
  const [selectedDuration, setSelectedDuration] = useState<number>(25);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [activeSideTab, setActiveSideTab] = useState<'homework' | 'formulas' | 'scratchpad'>('homework');
  const [scratchpadText, setScratchpadText] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mathteacher_focus_scratchpad') || '';
    }
    return '';
  });

  // Filter pending homework for this student
  const studentHomework = allAssignments.filter((a) => {
    const matchesClass = a.className?.includes(activeStudent?.className || '');
    const matchesBatch = !a.batchId || a.batchId === activeStudent?.batchId;
    const sub = a.studentSubmissions?.[activeStudent?.id || ''];
    return matchesClass && matchesBatch && (!sub || sub.status !== 'Checked');
  });

  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string>(
    studentHomework[0]?.id || ''
  );

  const selectedHomework = allAssignments.find((a) => a.id === selectedHomeworkId);

  // Timer interval
  useEffect(() => {
    let interval: any = null;
    if (isRunning && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            setIsCompleted(true);
            playChime();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsRemaining]);

  // Audio tone chime using Web Audio API
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2); // A5
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.8);
    } catch {
      // audio failed or blocked
    }
  };

  const handleStartPause = () => {
    setIsRunning(!isRunning);
    if (isCompleted) {
      setSecondsRemaining(selectedDuration * 60);
      setIsCompleted(false);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsCompleted(false);
    setSecondsRemaining(selectedDuration * 60);
  };

  const handleSetDuration = (mins: number) => {
    setSelectedDuration(mins);
    setSecondsRemaining(mins * 60);
    setIsRunning(false);
    setIsCompleted(false);
  };

  const handleAddMinutes = (mins: number) => {
    setSecondsRemaining((prev) => prev + mins * 60);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleScratchpadChange = (val: string) => {
    setScratchpadText(val);
    localStorage.setItem('mathteacher_focus_scratchpad', val);
  };

  if (!isOpen) return null;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const totalSeconds = selectedDuration * 60;
  const progressPercent = totalSeconds > 0 ? ((totalSeconds - secondsRemaining) / totalSeconds) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col text-slate-100 select-none animate-in fade-in duration-300">
      {/* Top HUD Bar */}
      <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-4 bg-slate-900/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/40 flex items-center justify-center font-bold">
            🧠
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-white tracking-tight">
                Distraction-Free Focus Mode
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Study Zone
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Student: {activeStudent?.name || 'Scholar'} • Deep Math Practice
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute Chime' : 'Enable Chime'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer ml-2"
            title="Exit Focus Mode"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Pomodoro Timer & Controls */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 relative overflow-y-auto">
          {/* Circular / Ambient Glow */}
          <div className="absolute w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Duration Preset Selector */}
          <div className="flex items-center gap-2 mb-8 bg-slate-900/90 border border-slate-800 p-1 rounded-2xl">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                onClick={() => handleSetDuration(mins)}
                disabled={isRunning}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedDuration === mins
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 disabled:opacity-50'
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>

          {/* Big Digital Timer Display */}
          <div className="relative text-center my-4">
            <div className="text-7xl sm:text-9xl font-black font-mono tracking-tight text-white drop-shadow-md">
              {timeFormatted}
            </div>

            {/* Linear Progress Bar */}
            <div className="w-64 sm:w-80 h-2 bg-slate-800 rounded-full mx-auto mt-6 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-1000"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {isCompleted && (
              <div className="mt-4 text-emerald-400 text-sm font-bold flex items-center justify-center gap-1.5 animate-bounce">
                <CheckCircle2 className="w-4 h-4" />
                <span>Session Finished! Excellent focus session.</span>
              </div>
            )}
          </div>

          {/* Timer Action Buttons */}
          <div className="flex items-center gap-4 mt-8">
            <button
              onClick={handleStartPause}
              className={`px-8 py-3.5 rounded-2xl font-bold text-sm flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                isRunning
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:scale-105'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5" />
                  <span>Pause Timer</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>{isCompleted ? 'Start Next' : 'Begin Focus'}</span>
                </>
              )}
            </button>

            <button
              onClick={handleReset}
              className="p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-all cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={() => handleAddMinutes(5)}
              className="px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold transition-all cursor-pointer"
              title="Add 5 Minutes"
            >
              +5 min
            </button>
          </div>

          <div className="flex items-center gap-2 mt-8 text-xs text-slate-500 font-mono">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>Maintain momentum • All notifications muted in Focus Mode</span>
          </div>
        </div>

        {/* Right Side: Study Companion Drawer (Homework / Formulas / Scratchpad) */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-800/80 bg-slate-900/50 flex flex-col">
          {/* Tab Switcher */}
          <div className="flex border-b border-slate-800 bg-slate-900/80 p-2 gap-1">
            <button
              onClick={() => setActiveSideTab('homework')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                activeSideTab === 'homework'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 inline mr-1" />
              Task
            </button>
            <button
              onClick={() => setActiveSideTab('formulas')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                activeSideTab === 'formulas'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sigma className="w-3.5 h-3.5 inline mr-1" />
              Formulas
            </button>
            <button
              onClick={() => setActiveSideTab('scratchpad')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                activeSideTab === 'scratchpad'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1" />
              Scratchpad
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {/* Homework View */}
            {activeSideTab === 'homework' && (
              <div className="space-y-4">
                {studentHomework.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1.5">
                      Select Homework to Solve:
                    </label>
                    <select
                      value={selectedHomeworkId}
                      onChange={(e) => setSelectedHomeworkId(e.target.value)}
                      className="w-full text-xs font-medium px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {studentHomework.map((hw) => (
                        <option key={hw.id} value={hw.id}>
                          {hw.title} ({hw.expectedMarks} pts)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedHomework ? (
                  <div className="space-y-3 p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-indigo-300">
                        {selectedHomework.title}
                      </span>
                      <Badge variant="amber" size="sm">
                        Due: {selectedHomework.dueDate}
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {selectedHomework.description}
                    </p>

                    {selectedHomework.teacherNotes && (
                      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                        <strong className="text-slate-300 block mb-1">Faculty Guidelines:</strong>
                        {selectedHomework.teacherNotes}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No active homework selected. Use this session for textbook practice.
                  </div>
                )}
              </div>
            )}

            {/* Quick Formulas View */}
            {activeSideTab === 'formulas' && (
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-400 block mb-2">
                  Key Reference Formulas:
                </span>
                {COMMON_FORMULAS.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-1.5"
                  >
                    <div className="text-[11px] font-bold text-indigo-400">
                      {f.topic}
                    </div>
                    <div className="text-xs text-white overflow-x-auto">
                      <MathMarkdown content={`$${f.latex}$`} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Scratchpad View */}
            {activeSideTab === 'scratchpad' && (
              <div className="space-y-2 h-full flex flex-col">
                <span className="text-xs font-bold text-slate-400 flex items-center justify-between">
                  <span>Rough Working / Scratchpad:</span>
                  <span className="text-[10px] text-slate-500 font-mono">Autosaved</span>
                </span>
                <textarea
                  rows={14}
                  value={scratchpadText}
                  onChange={(e) => handleScratchpadChange(e.target.value)}
                  placeholder="Jot down formulas, step-by-step calculations, or quick ideas here during focus..."
                  className="w-full flex-1 p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono leading-relaxed resize-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
