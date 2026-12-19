import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStudentContext } from '../student-portal/StudentContext';
import { useAuth } from '../context/AuthContext';
import { User, Activity, FileText, LayoutDashboard, CreditCard, Bell, LogOut, ArrowLeft } from 'lucide-react';
import { StudentSelector } from '../student-portal/StudentSelector';

interface ParentPortalLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
}

export function ParentPortalLayout({ children, activeTab, onSelectTab }: ParentPortalLayoutProps) {
  const { role, setRole, activeStudent } = useStudentContext();
  const { user, logout } = useAuth();
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'teacher';

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'attendance', label: 'Attendance', icon: <Activity className="w-5 h-5" /> },
    { id: 'report-card', label: 'Results', icon: <FileText className="w-5 h-5" /> },
    { id: 'fees', label: 'Fees & Dues', icon: <CreditCard className="w-5 h-5" /> },
    { id: 'notices', label: 'Notices', icon: <Bell className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row overflow-hidden font-sans text-slate-800 dark:text-slate-200">
      {/* Sidebar for Desktop / Bottom Nav for Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:relative md:w-64 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-row md:flex-col shrink-0 transition-all">
        {/* Top Header - Desktop only */}
        <div className="hidden md:flex flex-col p-6 border-b border-slate-200 dark:border-slate-800/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
          <div className="flex items-center gap-3 mb-2 z-10 relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-600 to-orange-500">
                Parent Space
              </h1>
              <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">MathTeacher App</p>
            </div>
          </div>
        </div>

        {/* Child Selector (Locked for Parents, Selector for Teacher Preview) */}
        <div className="hidden md:block px-4 pt-4 pb-2">
          {isTeacher ? (
            <StudentSelector />
          ) : activeStudent ? (
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="truncate">
                <p className="font-semibold text-sm text-slate-800 dark:text-slate-200 truncate">
                  {activeStudent.name}
                </p>
                <p className="text-xs text-slate-500 truncate">{activeStudent.className}</p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-row md:flex-col justify-around md:justify-start px-2 py-3 md:p-4 gap-1 md:gap-2 no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col md:flex-row items-center md:justify-start gap-1 md:gap-3 px-2 py-2 md:px-4 md:py-3 rounded-xl transition-all duration-200 relative group min-w-[64px] ${
                  isActive
                    ? 'text-amber-700 dark:text-amber-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="parentNavHighlight"
                    className="absolute inset-0 bg-amber-100 dark:bg-amber-900/30 rounded-xl md:rounded-2xl -z-10"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <div className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>
                  {item.icon}
                </div>
                <span className={`text-[10px] md:text-sm whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="hidden md:flex flex-col p-4 border-t border-slate-200 dark:border-slate-800/50 gap-2">
          {isTeacher && role === 'parent' && (
            <button
              onClick={() => {
                setRole('teacher');
                localStorage.setItem('mathteacher_user_role', 'teacher');
              }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Teacher</span>
            </button>
          )}

          <button
            onClick={() => logout()}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-w-0 h-[100dvh] pb-16 md:pb-0 overflow-y-auto no-scrollbar">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40">
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
              <User className="w-4 h-4" />
            </div>
            <h1 className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-600 to-orange-500">
              Parent Space
            </h1>
          </div>
           {isTeacher && role === 'parent' ? (
              <button
                onClick={() => {
                  setRole('teacher');
                  localStorage.setItem('mathteacher_user_role', 'teacher');
                }}
                className="p-2 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
               <button
                  onClick={() => logout()}
                  className="p-2 rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                >
                  <LogOut className="w-4 h-4" />
                </button>
            )}
        </div>
        
        {/* Mobile Student Selector (Locked for Parents, Selector for Teacher Preview) */}
        <div className="md:hidden px-4 py-2 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md sticky top-[65px] z-30 border-b border-slate-200 dark:border-slate-800/50 shadow-xs">
          {isTeacher ? (
            <StudentSelector compact />
          ) : activeStudent ? (
            <div className="flex items-center gap-2 p-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">{activeStudent.name} ({activeStudent.className})</span>
            </div>
          ) : null}
        </div>

        <div className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full relative z-0">
          {!activeStudent ? (
             <div className="flex flex-col items-center justify-center h-full text-slate-500 mt-20">
                <User className="w-16 h-16 mb-4 text-slate-300" />
                <h2 className="text-xl font-bold text-slate-700 dark:text-slate-200">No Child Selected</h2>
                <p className="text-sm mt-2 text-center max-w-sm">
                  Please select a child profile from the top left dropdown to view their academic records.
                </p>
             </div>
          ) : (
            <AnimatePresence mode="wait">
              {children}
            </AnimatePresence>
          )}
        </div>
      </main>
    </div>
  );
}
