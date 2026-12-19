import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, Circle, Minimize2, Maximize2, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageTransition } from '../common/animations/PageTransition';
import { useCelebration } from '../../context/CelebrationContext';

interface Task {
  id: string;
  title: string;
  completed: boolean;
}

const DEFAULT_TASKS: Task[] = [
  { id: '1', title: 'Complete Algebra Chapter 4 Exercises', completed: false },
  { id: '2', title: 'Review Calculus Formulas', completed: false },
  { id: '3', title: 'Finish Physics Assignment', completed: false },
];

interface FocusModeViewProps {
  onExit: () => void;
}

export function FocusModeView({ onExit }: FocusModeViewProps) {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isRunning, setIsRunning] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(DEFAULT_TASKS);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { triggerCelebration } = useCelebration();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsRunning(false);
      triggerCelebration();
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, triggerCelebration]);

  const toggleTimer = () => setIsRunning(!isRunning);
  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(25 * 60);
  };

  const toggleTask = (taskId: string) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        if (!t.completed) {
          triggerCelebration();
        }
        return { ...t, completed: !t.completed };
      }
      return t;
    }));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progress = ((25 * 60 - timeLeft) / (25 * 60)) * 100;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <PageTransition className="fixed inset-0 z-[100] bg-slate-900 text-white flex flex-col h-screen overflow-hidden">
      {/* Top Navigation */}
      <div className="flex items-center justify-between p-6 bg-slate-900/50 backdrop-blur-md">
        <button 
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen();
            onExit();
          }}
          className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Exit Focus Mode</span>
        </button>
        <button 
          onClick={toggleFullscreen}
          className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-slate-800"
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row items-center justify-center p-6 gap-12 lg:gap-24 max-w-6xl mx-auto w-full">
        
        {/* Timer Section */}
        <div className="flex-1 flex flex-col items-center">
          <div className="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center mb-10">
            {/* SVG Circle Progress */}
            <svg className="absolute inset-0 w-full h-full -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r="45%"
                className="fill-none stroke-slate-800"
                strokeWidth="8"
              />
              <motion.circle
                cx="50%"
                cy="50%"
                r="45%"
                className="fill-none stroke-indigo-500"
                strokeWidth="8"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: progress / 100 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                style={{
                  strokeDasharray: '283%',
                  strokeDashoffset: `${283 - (283 * progress) / 100}%`
                }}
              />
            </svg>
            <div className="text-6xl sm:text-7xl font-black font-mono tracking-wider tabular-nums">
              {formatTime(timeLeft)}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button 
              onClick={toggleTimer}
              className={`flex items-center justify-center w-16 h-16 rounded-full text-white transition-transform active:scale-95 ${
                isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isRunning ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
            </button>
            <button 
              onClick={resetTimer}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tasks Section */}
        <div className="flex-1 w-full max-w-md">
          <h2 className="text-2xl font-bold mb-6 text-slate-100 flex items-center gap-3">
            Today's Focus
            <span className="text-sm font-medium bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full">
              {tasks.filter(t => t.completed).length} / {tasks.length}
            </span>
          </h2>
          
          <div className="space-y-4">
            <AnimatePresence>
              {tasks.map(task => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all ${
                    task.completed 
                      ? 'bg-slate-800/50 border border-slate-700/50 opacity-60' 
                      : 'bg-slate-800 border border-slate-700 hover:border-slate-600'
                  }`}
                  onClick={() => toggleTask(task.id)}
                >
                  <button className={`shrink-0 transition-colors ${
                    task.completed ? 'text-emerald-400' : 'text-slate-500 hover:text-indigo-400'
                  }`}>
                    {task.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                  </button>
                  <span className={`flex-1 text-lg transition-all ${
                    task.completed ? 'text-slate-400 line-through' : 'text-slate-200'
                  }`}>
                    {task.title}
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
        
      </div>
    </PageTransition>
  );
}
