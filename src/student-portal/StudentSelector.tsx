import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStudentContext } from './StudentContext';
import { useAuth } from '../context/AuthContext';
import { User, ChevronDown, Check } from 'lucide-react';

interface StudentSelectorProps {
  compact?: boolean;
}

export function StudentSelector({ compact = false }: StudentSelectorProps) {
  const { user } = useAuth();
  const { activeStudent, allActiveStudents, setActiveStudentId } = useStudentContext();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // If the user is a Parent or Student, they cannot view or switch other students
  if (user?.role === 'PARENT' || user?.role === 'STUDENT') {
    return null;
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (allActiveStudents.length === 0) {
    return null;
  }

  // If there's only one student, we might just show it without a dropdown
  // But let's keep it as a dropdown for consistency.

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between text-left transition-all ${
          compact 
            ? 'p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800' 
            : 'p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-amber-400 dark:hover:border-amber-500/50'
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="truncate">
            <p className={`font-semibold text-slate-800 dark:text-slate-200 truncate ${compact ? 'text-sm' : 'text-sm'}`}>
              {activeStudent ? activeStudent.name : 'Select Child'}
            </p>
            {!compact && (
              <p className="text-xs text-slate-500 truncate">
                {activeStudent ? activeStudent.className : 'View academic records'}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-50 py-1"
          >
            <div className="max-h-64 overflow-y-auto">
              {allActiveStudents.map(student => (
                <button
                  key={student.id}
                  onClick={() => {
                    setActiveStudentId(student.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                    activeStudent?.id === student.id ? 'bg-amber-50 dark:bg-amber-900/10' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{student.name}</p>
                      <p className="text-xs text-slate-500">{student.className}</p>
                    </div>
                  </div>
                  {activeStudent?.id === student.id && (
                    <Check className="w-4 h-4 text-amber-600" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
