import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { 
  Search, 
  Users, 
  BookOpen, 
  Calendar, 
  CheckCircle, 
  FileText, 
  Calculator, 
  Settings, 
  LogOut,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStudentContext } from '../../student-portal/StudentContext';

interface CommandPaletteProps {
  onNavigate: (route: string) => void;
  onOpenCalculator: () => void;
}

export function CommandPalette({ onNavigate, onOpenCalculator }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const { logout, user } = useAuth();
  const { role, setRole } = useStudentContext();

  const isTeacher = role === 'teacher' || user?.role === 'TEACHER';

  // Toggle the menu when ⌘K is pressed
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const handleSelect = (action: () => void) => {
    action();
    setOpen(false);
  };

  const navigateTo = (route: string) => {
    onNavigate(route);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] sm:pt-[20vh] bg-slate-900/50 backdrop-blur-sm p-4">
      {/* Background overlay to close */}
      <div 
        className="fixed inset-0" 
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <Command 
          label="Global Command Menu"
          className="flex flex-col w-full h-full"
          shouldFilter={true}
        >
          <div className="flex items-center px-4 border-b border-slate-100 dark:border-slate-800">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <Command.Input 
              autoFocus
              placeholder="Search or type a command..." 
              className="flex-1 px-4 py-4 bg-transparent outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-lg w-full"
            />
            <div className="flex items-center gap-1 text-xs text-slate-400 font-medium">
              <kbd className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-sans">esc</kbd>
              <span>to close</span>
            </div>
          </div>

          <Command.List className="max-h-[60vh] sm:max-h-[400px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
            <Command.Empty className="py-12 text-center text-slate-500 text-sm">
              No results found.
            </Command.Empty>

            {isTeacher && (
              <Command.Group heading="Teacher Tools" className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <Command.Item 
                  onSelect={() => handleSelect(() => navigateTo('students'))}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Users className="w-4 h-4 text-indigo-500" />
                  <span className="flex-1 font-medium">Manage Students</span>
                  <span className="text-xs text-slate-400">Go to Students</span>
                </Command.Item>

                <Command.Item 
                  onSelect={() => handleSelect(() => navigateTo('classes'))}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                  <span className="flex-1 font-medium">Manage Batches & Classes</span>
                </Command.Item>

                <Command.Item 
                  onSelect={() => handleSelect(() => navigateTo('attendance'))}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <CheckCircle className="w-4 h-4 text-blue-500" />
                  <span className="flex-1 font-medium">Take Attendance</span>
                </Command.Item>

                <Command.Item 
                  onSelect={() => handleSelect(() => navigateTo('homework'))}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <FileText className="w-4 h-4 text-amber-500" />
                  <span className="flex-1 font-medium">Assign Homework</span>
                </Command.Item>
              </Command.Group>
            )}

            {isTeacher && (
              <Command.Group heading="Previews" className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <Command.Item 
                  onSelect={() => handleSelect(() => {
                    setRole('student');
                    localStorage.setItem('mathteacher_user_role', 'student');
                  })}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Users className="w-4 h-4 text-emerald-500" />
                  <span className="flex-1 font-medium">Preview Student Portal</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => handleSelect(() => {
                    setRole('parent');
                    localStorage.setItem('mathteacher_user_role', 'parent');
                  })}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Users className="w-4 h-4 text-amber-500" />
                  <span className="flex-1 font-medium">Preview Parent Portal</span>
                </Command.Item>
              </Command.Group>
            )}

            <Command.Group heading="General" className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2">
              <Command.Item 
                onSelect={() => handleSelect(() => navigateTo('dashboard'))}
                className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-slate-400" />
                <span className="flex-1 font-medium">Go to Dashboard</span>
              </Command.Item>

              <Command.Item 
                onSelect={() => handleSelect(() => navigateTo('routine'))}
                className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Calendar className="w-4 h-4 text-purple-500" />
                <span className="flex-1 font-medium">View Schedule</span>
              </Command.Item>

              <Command.Item 
                onSelect={() => handleSelect(() => onOpenCalculator())}
                className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Calculator className="w-4 h-4 text-pink-500" />
                <span className="flex-1 font-medium">Quick Calculator</span>
              </Command.Item>

              <Command.Item 
                onSelect={() => handleSelect(() => navigateTo('settings'))}
                className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 aria-selected:bg-slate-100 dark:aria-selected:bg-slate-800/50 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                <span className="flex-1 font-medium">Settings & Preferences</span>
              </Command.Item>
            </Command.Group>
            
            <Command.Group heading="Account" className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2">
              <Command.Item 
                onSelect={() => handleSelect(() => logout())}
                className="flex items-center gap-3 px-3 py-3 rounded-lg cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-900/20 aria-selected:bg-rose-50 dark:aria-selected:bg-rose-900/20 text-rose-600 dark:text-rose-400 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="flex-1 font-medium">Sign Out</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
