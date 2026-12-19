/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  CalendarClock,
  UserCheck,
  Binary,
  User as UserIcon,
  Sun,
  Moon,
  Monitor,
  Menu,
  X,
  HelpCircle,
  Award,
  Receipt,
  LogOut,
  ShieldAlert,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Trophy,
  Bell,
} from 'lucide-react';
import { useNotices } from '../notices/useNotices';
import { useStudentContext } from './StudentContext';
import { ThemeSelectorDropdown } from '../components/common/ThemeSelectorDropdown';
import { FocusModeModal } from './FocusModeModal';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useHomework } from '../homework/useHomework';
import { useAttendance } from '../attendance/useAttendance';
import { Badge } from '../components/common/Badge';

interface StudentPortalLayoutProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  children: React.ReactNode;
}

export const StudentPortalLayout: React.FC<StudentPortalLayoutProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const { activeStudent } = useStudentContext();
  const { theme, setTheme, toggleTheme, visualTheme } = useTheme();
  const { logout, user } = useAuth();
  const { allAssignments } = useHomework();
  const { getStudentSummary } = useAttendance();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mathteacher_student_sidebar_collapsed') === 'true';
    }
    return false;
  });

  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('mathteacher_student_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Student specific pending homework count
  const pendingHomeworkCount = activeStudent
    ? allAssignments.filter((a) => {
        const matchesClass = a.className?.includes(activeStudent.className);
        const matchesBatch = !a.batchId || a.batchId === activeStudent.batchId;
        const sub = a.studentSubmissions?.[activeStudent.id];
        const isNotDone = !sub || sub.status === 'Not Started' || sub.status === 'In Progress';
        return matchesClass && matchesBatch && isNotDone && a.status !== 'Archived';
      }).length
    : 0;

  // Student attendance rate
  const attendanceRate = activeStudent
    ? getStudentSummary(activeStudent.id).attendancePercentage
    : 0;

  // Student specific unread notices count
  const { notices: studentNotices } = useNotices(activeStudent?.id, activeStudent?.batchId);
  const unreadNoticesCount = activeStudent
    ? studentNotices.filter((n) => !n.readBy?.includes(activeStudent.id)).length
    : 0;

  const isSuspended = activeStudent?.status === 'suspended';

  if (isSuspended) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-950 text-red-50 p-6">
        <div className="max-w-md w-full bg-red-900 border-2 border-red-500 rounded-2xl p-8 text-center shadow-2xl animate-pulse">
          <div className="w-20 h-20 bg-red-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <X className="w-10 h-10 text-red-200" />
          </div>
          <h1 className="text-3xl font-extrabold mb-4 tracking-tight">ACCOUNT SUSPENDED</h1>
          <p className="text-red-200 text-lg mb-8">
            Your access to the learning portal has been temporarily suspended by the teacher. 
            Please contact administration for further details.
          </p>
          <button 
            onClick={logout}
            className="px-6 py-3 bg-red-800 hover:bg-red-700 text-white rounded-xl font-bold border border-red-500 transition-colors cursor-pointer"
          >
            Sign Out / Return to Login
          </button>
        </div>
      </div>
    );
  }

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'batches', label: 'My Batches', icon: BookOpen },
    {
      id: 'notices',
      label: 'Notice Board',
      icon: Bell,
      badge: unreadNoticesCount > 0 ? `${unreadNoticesCount} New` : undefined,
      badgeColor: 'amber' as const,
    },
    {
      id: 'homework',
      label: 'My Homework',
      icon: BookOpen,
      badge: pendingHomeworkCount > 0 ? `${pendingHomeworkCount} Due` : undefined,
      badgeColor: 'amber' as const,
    },
    {
      id: 'exam-center',
      label: 'Exam Centre',
      icon: ShieldAlert,
      badge: 'Safe Exam',
      badgeColor: 'rose' as const,
    },
    { id: 'timetable', label: 'My Timetable', icon: CalendarClock },
    {
      id: 'attendance',
      label: 'My Attendance',
      icon: UserCheck,
      badge: `${attendanceRate}%`,
      badgeColor: attendanceRate >= 75 ? ('emerald' as const) : ('rose' as const),
    },
    { id: 'library', label: 'Math Library', icon: Binary },
    { id: 'doubts', label: 'Ask Sir', icon: HelpCircle },
    { id: 'report-card', label: 'Report Card', icon: Award },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
    { id: 'fees', label: 'My Fees', icon: Receipt },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const studentInitials = user?.name
    ? user.name.slice(0, 2).toUpperCase()
    : (activeStudent?.name?.slice(0, 2).toUpperCase() || 'ST');

  // Theme-adaptive classes for Student Portal shell
  const getPortalLayoutBg = () => {
    switch (visualTheme) {
      case 'glassmorphism':
      case 'blue-glass':
      case 'purple-aurora':
      case 'minimal-green':
      case 'midnight-academic':
      case 'playful-education':
        return 'bg-transparent text-slate-850 dark:text-slate-100';
      case 'claymorphism':
        return 'bg-[#faf5f3] dark:bg-[#111622] text-slate-800 dark:text-slate-100';
      case 'skeuomorphism':
        return 'bg-slate-200/50 dark:bg-[#0c121e] text-slate-900 dark:text-slate-100';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] text-slate-800 dark:text-slate-100';
      default:
        return 'bg-slate-50/80 dark:bg-slate-950 text-slate-800 dark:text-slate-100';
    }
  };

  const getPortalSidebarClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'backdrop-blur-2xl bg-white/60 dark:bg-slate-900/60 border-r border-white/60 dark:border-white/10 shadow-[4px_0_24px_rgba(31,38,135,0.06)]';
      case 'blue-glass':
        return 'backdrop-blur-xl bg-white/75 dark:bg-[#07152b]/80 border-r border-sky-200/70 dark:border-sky-900/50 shadow-[4px_0_24px_rgba(2,132,199,0.08)]';
      case 'purple-aurora':
        return 'backdrop-blur-xl bg-white/75 dark:bg-[#130b24]/85 border-r border-purple-200/70 dark:border-purple-900/50 shadow-[4px_0_24px_rgba(124,58,237,0.1)]';
      case 'minimal-green':
        return 'backdrop-blur-md bg-white/85 dark:bg-[#071f18]/85 border-r border-emerald-200/80 dark:border-emerald-900/60 shadow-xs';
      case 'midnight-academic':
        return 'backdrop-blur-xl bg-slate-900/90 dark:bg-[#080e1c]/95 border-r border-indigo-500/30 dark:border-indigo-500/25 shadow-[4px_0_24px_rgba(0,0,0,0.5)]';
      case 'playful-education':
        return 'backdrop-blur-md bg-white/85 dark:bg-[#20100a]/90 border-r border-orange-200/80 dark:border-orange-900/60 shadow-xs';
      case 'claymorphism':
        return 'bg-white/95 dark:bg-[#182030] border-r-2 border-white/90 dark:border-white/10 shadow-[6px_0_20px_rgba(225,29,72,0.05),inset_0_-4px_8px_rgba(0,0,0,0.02)]';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-950 border-r-2 border-slate-300 dark:border-black shadow-[inset_1px_0_0_rgba(255,255,255,0.8),inset_-1px_0_0_rgba(0,0,0,0.15)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] border-none shadow-[6px_0_14px_#c2cbe0] dark:shadow-[6px_0_16px_#0b0e14]';
      default:
        return 'bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800';
    }
  };

  const getPortalHeaderClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'backdrop-blur-2xl bg-white/60 dark:bg-slate-900/60 border-b border-white/60 dark:border-white/10 shadow-xs';
      case 'blue-glass':
        return 'backdrop-blur-xl bg-white/75 dark:bg-[#07152b]/80 border-b border-sky-200/70 dark:border-sky-900/50 shadow-xs';
      case 'purple-aurora':
        return 'backdrop-blur-xl bg-white/80 dark:bg-[#130b24]/85 border-b border-purple-200/70 dark:border-purple-900/50 shadow-xs';
      case 'minimal-green':
        return 'backdrop-blur-md bg-white/85 dark:bg-[#071f18]/90 border-b border-emerald-200/80 dark:border-emerald-900/60 shadow-xs';
      case 'midnight-academic':
        return 'backdrop-blur-xl bg-slate-900/90 dark:bg-[#080e1c]/95 border-b border-indigo-500/30 dark:border-indigo-500/25 shadow-md';
      case 'playful-education':
        return 'backdrop-blur-md bg-white/85 dark:bg-[#20100a]/90 border-b border-orange-200/80 dark:border-orange-900/60 shadow-xs';
      case 'claymorphism':
        return 'bg-white/95 dark:bg-[#182030] border-b-2 border-white/90 dark:border-white/10 shadow-[0_6px_16px_rgba(0,0,0,0.04)]';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-slate-50 to-slate-200 dark:from-slate-850 dark:to-slate-950 border-b-2 border-slate-300 dark:border-black shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_8px_rgba(0,0,0,0.1)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] border-none shadow-[0_6px_14px_#c2cbe0] dark:shadow-[0_6px_14px_#0b0e14]';
      default:
        return 'bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80';
    }
  };

  const getPortalActiveNavClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'bg-sky-500/15 text-sky-800 dark:text-sky-200 border border-sky-400/50 backdrop-blur-md shadow-xs font-bold';
      case 'blue-glass':
        return 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 font-bold border-0';
      case 'purple-aurora':
        return 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/25 font-bold border-0';
      case 'minimal-green':
        return 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 font-bold border-0';
      case 'midnight-academic':
        return 'bg-gradient-to-r from-indigo-600 to-indigo-800 text-amber-300 font-bold shadow-md shadow-indigo-900/50 border border-amber-400/30';
      case 'playful-education':
        return 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md shadow-orange-500/25 font-bold border-0';
      case 'claymorphism':
        return 'bg-gradient-to-r from-rose-500 to-pink-500 text-white rounded-xl shadow-[0_6px_14px_rgba(244,63,94,0.35),inset_0_2px_4px_rgba(255,255,255,0.4)] font-bold';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-slate-300 to-slate-100 dark:from-black dark:to-slate-900 text-slate-900 dark:text-emerald-400 font-bold border-t-2 border-slate-400 dark:border-black border-b border-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] text-indigo-600 dark:text-indigo-400 font-extrabold shadow-[inset_4px_4px_8px_#c2cbe0,inset_-4px_-4px_8px_#ffffff] dark:shadow-[inset_4px_4px_8px_#0b0e14,inset_-4px_-4px_8px_#1f2632] border-none';
      default:
        return 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs font-bold border border-emerald-200/60 dark:border-emerald-800/40';
    }
  };

  return (
    <div
      data-student-portal="true"
      className={`student-portal-root min-h-screen flex flex-col ${getPortalLayoutBg()} antialiased transition-colors duration-200`}
    >
      <div className="flex-1 flex">
        {/* Student Sidebar for Desktop (Collapsible) */}
        <aside
          className={`hidden lg:flex flex-col ${
            isSidebarCollapsed ? 'w-20' : 'w-64'
          } ${getPortalSidebarClasses()} shrink-0 sticky top-0 h-screen select-none transition-all duration-300 ease-in-out z-30`}
        >
          {/* Branding & Collapse Toggle */}
          <div
            className={`py-4 border-b border-slate-100/60 dark:border-slate-800/60 flex items-center ${
              isSidebarCollapsed ? 'px-3 justify-center' : 'px-5 justify-between'
            }`}
          >
            <div className={`flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center' : 'min-w-0'}`}>
              <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 p-1 border border-emerald-100 dark:border-emerald-900/60 shadow-2xs">
                <img src="/logo.png" alt="MEC Logo" className="w-8 h-8 object-contain drop-shadow-sm rounded-lg" />
              </div>
              {!isSidebarCollapsed && (
                <div className="min-w-0 overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-base text-slate-900 dark:text-slate-100 tracking-tight">
                      MEC
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                      Student
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">Student Learning Portal</p>
                </div>
              )}
            </div>

            {/* Desktop Collapse Toggle */}
            {!isSidebarCollapsed && (
              <button
                onClick={handleToggleCollapse}
                className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Collapse Sidebar"
                aria-label="Collapse Sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Expand Button when collapsed */}
          {isSidebarCollapsed && (
            <div className="hidden lg:flex justify-center py-2 border-b border-slate-100/60 dark:border-slate-800/60">
              <button
                onClick={handleToggleCollapse}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Expand Sidebar"
                aria-label="Expand Sidebar"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Navigation items */}
          <div className={`flex-1 p-2 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800`}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <div key={item.id} className="relative group">
                  <button
                    onClick={() => onSelectTab(item.id)}
                    className={`relative w-full flex items-center ${
                      isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3.5 py-2.5'
                    } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? getPortalActiveNavClasses()
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900'
                    }`}
                  >
                    {isActive && visualTheme !== 'neumorphism' && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-emerald-600 dark:bg-emerald-400" />
                    )}

                    <div className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                        }`}
                      />
                      {!isSidebarCollapsed && <span>{item.label}</span>}
                    </div>

                    {!isSidebarCollapsed && item.badge && (
                      <Badge variant={item.badgeColor} size="sm" className="font-mono text-[10px]">
                        {item.badge}
                      </Badge>
                    )}
                  </button>

                  {/* Tooltip on Collapsed Mode */}
                  {isSidebarCollapsed && (
                    <div className="hidden lg:flex absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 items-center gap-2 border border-slate-700/60">
                      <span>{item.label}</span>
                      {item.badge && (
                        <Badge variant={item.badgeColor} size="sm" className="font-mono text-[10px]">
                          {item.badge}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Student Bottom Card */}
          {activeStudent && (
            <div className={`p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 ${
              isSidebarCollapsed ? 'flex justify-center' : ''
            }`}>
              <div
                onClick={() => onSelectTab('profile')}
                className={`flex items-center ${isSidebarCollapsed ? 'justify-center p-1.5' : 'gap-3 p-2'} rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 cursor-pointer transition-colors group relative`}
              >
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center font-mono border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                  {activeStudent.name.charAt(0)}
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {activeStudent.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      Roll #{activeStudent.rollNumber} • {activeStudent.className}
                    </div>
                  </div>
                )}

                {/* Floating Tooltip in Collapsed Mode */}
                {isSidebarCollapsed && (
                  <div className="hidden lg:block absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 border border-slate-700/60">
                    <div className="font-bold">{activeStudent.name}</div>
                    <div className="text-[10px] text-slate-300 font-normal">Roll #{activeStudent.rollNumber}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer Navigation overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200"
              onClick={() => setMobileMenuOpen(false)}
            />

            <aside className={`relative flex flex-col w-72 max-w-[85vw] ${getPortalSidebarClasses()} h-full select-none z-50 shadow-2xl animate-in slide-in-from-left duration-200`}>
              <div className="px-5 py-4 border-b border-slate-100/70 dark:border-slate-800/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="MEC Logo" className="w-7 h-7 object-contain" />
                  <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">MEC Student Portal</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? getPortalActiveNavClasses()
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <Badge variant={item.badgeColor} size="sm" className="font-mono text-[10px]">
                          {item.badge}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        )}

        {/* Main Container */}
        <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden math-grid-pattern">
          {/* Top Header */}
          <header className={`sticky top-0 z-20 ${getPortalHeaderClasses()} transition-colors`}>
            <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
              {/* Left: Mobile hamburger & Page Title */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2 truncate">
                    <span>Student Learning Portal</span>
                    {activeStudent && (
                      <span className="text-[10px] font-mono font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 shrink-0">
                        {activeStudent.className}
                      </span>
                    )}
                  </h1>
                  <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                    Mathematics Classwork, Homework & Attendance Routine
                  </p>
                </div>
              </div>

              {/* Right: Controls & Student Account Menu */}
              <div className="flex items-center gap-2 shrink-0">
                {/* 🧠 Distraction-Free Focus Mode Quick Launcher */}
                <button
                  onClick={() => setIsFocusModeOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-all cursor-pointer shadow-2xs"
                  title="Enter Distraction-Free Study Focus Mode"
                >
                  <span className="text-sm">🧠</span>
                  <span className="hidden sm:inline">Focus Mode</span>
                </button>

                {/* 5-Theme Dual Selector Dropdown */}
                <ThemeSelectorDropdown userRole="student" align="right" variant="button" />

                {/* Notice Board Quick Bell */}
                <button
                  id="student-header-notices-btn"
                  onClick={() => onSelectTab('notices')}
                  className="relative p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                  title="Notice Board & Announcements"
                  aria-label="Notice Board"
                >
                  <Bell className="w-4 h-4 text-amber-500" />
                  {unreadNoticesCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900 animate-ping" />
                  )}
                </button>

                {/* Theme Toggle Button */}
                <button
                  onClick={toggleTheme}
                  className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                  title="Toggle Theme"
                  aria-label="Toggle Theme"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
                </button>

                <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

                {/* Student Account Menu Popover */}
                <div className="relative" ref={accountMenuRef}>
                  <button
                    onClick={() => setShowAccountMenu(!showAccountMenu)}
                    className="flex items-center gap-2 sm:gap-2.5 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all cursor-pointer group"
                    aria-label="Student Account Menu"
                  >
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center text-xs font-mono font-bold shadow-2xs ring-2 ring-emerald-500/20 group-hover:ring-emerald-500/40 transition-all">
                      {studentInitials}
                    </div>
                    <div className="hidden sm:block text-left">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none truncate max-w-[120px]">
                        {user?.name || activeStudent?.name || 'Student'}
                      </div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-mono font-medium">
                        Student Portal
                      </div>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform duration-200 ${
                      showAccountMenu ? 'rotate-180' : ''
                    }`} />
                  </button>

                  {/* Student Account Popover */}
                  {showAccountMenu && (
                    <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                      <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center text-sm font-mono font-bold shadow-xs">
                            {studentInitials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {user?.name || activeStudent?.name || 'Student'}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {user?.email || activeStudent?.phone || 'student@mec.app'}
                            </div>
                            {activeStudent && (
                              <div className="mt-1">
                                <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/50">
                                  Roll #{activeStudent.rollNumber} • {activeStudent.className}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Navigation Options */}
                      <div className="p-2 space-y-1">
                        <button
                          onClick={() => {
                            setShowAccountMenu(false);
                            onSelectTab('profile');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                        >
                          <UserIcon className="w-4 h-4 text-slate-400" />
                          <span>My Student Profile</span>
                        </button>
                      </div>

                      {/* Theme Selection */}
                      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30">
                        <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                          Appearance
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                          <button
                            onClick={() => setTheme('light')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                              theme === 'light'
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            <Sun className="w-3.5 h-3.5 text-amber-500" />
                            <span>Light</span>
                          </button>
                          <button
                            onClick={() => setTheme('dark')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                              theme === 'dark'
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            <Moon className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Dark</span>
                          </button>
                          <button
                            onClick={() => setTheme('system')}
                            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                              theme === 'system'
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold'
                                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            <Monitor className="w-3.5 h-3.5 text-slate-400" />
                            <span>Auto</span>
                          </button>
                        </div>
                      </div>

                      {/* Sign Out */}
                      <div className="p-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => {
                            setShowAccountMenu(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Content Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
          {isFocusModeOpen && (
            <FocusModeModal
              isOpen={isFocusModeOpen}
              onClose={() => setIsFocusModeOpen(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
