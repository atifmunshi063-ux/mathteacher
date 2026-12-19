import React from 'react';
import { Flame, BookOpen, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from '../common/animations/AnimatedNumber';
import { useCelebration } from '../../context/CelebrationContext';

interface StreakWidgetProps {
  type: 'student' | 'teacher';
  streakValue: number;
}

export function StreakWidget({ type, streakValue }: StreakWidgetProps) {
  const isStudent = type === 'student';
  const label = isStudent ? 'Day Study Streak' : 'Classes Completed';
  const Icon = isStudent ? Flame : BookOpen;
  const color = isStudent ? 'text-orange-500' : 'text-blue-500';
  const bgGlow = isStudent ? 'bg-orange-500/10' : 'bg-blue-500/10';
  const { triggerReward } = useCelebration();

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => triggerReward(isStudent ? '1 Week Streak!' : 'Milestone Reached!')}
      className={`relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between group cursor-pointer`}
    >
      <div className={`absolute -right-6 -top-6 w-32 h-32 rounded-full blur-3xl ${bgGlow} transition-opacity duration-700 opacity-50 group-hover:opacity-100`} />
      
      <div className="flex items-center gap-4 relative z-10">
        <motion.div 
          initial={{ rotate: -15, scale: 0.8 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', delay: 0.2, bounce: 0.6 }}
          className={`p-3 rounded-xl ${bgGlow} ${color} flex items-center justify-center`}
        >
          <Icon className="w-8 h-8 fill-current" />
        </motion.div>
        
        <div>
          <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {label}
          </h4>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-3xl font-black font-mono text-slate-900 dark:text-slate-100">
              <AnimatedNumber value={streakValue} duration={2} />
            </span>
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
            >
              <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400/20" />
            </motion.div>
          </div>
        </div>
      </div>
      
      <div className="relative z-10 text-right">
        <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {isStudent ? 'Keep it up! 🔥' : 'Great Job! 🌟'}
        </div>
      </div>
    </motion.div>
  );
}
