/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Menu,
  Search,
  Bell,
  Calendar,
  Sun,
  Moon,
  Monitor,
  Check,
  LogOut,
  User as UserIcon,
  Settings as SettingsIcon,
  ChevronDown,
  HelpCircle,
  BookOpen,
  UserPlus,
  CheckCheck,
  ArrowRight,
} from 'lucide-react';
import { ThemeSelectorDropdown } from '../common/ThemeSelectorDropdown';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { TeacherProfile } from '../../types';
import { useJoinRequests } from '../../students/useJoinRequests';
import { resolveJoinRequest, processJoinRequestApproval } from '../../students/joinRequestService';
import { getBatchName } from '../../teaching/teachingService';
import { useDoubts } from '../../doubts/useDoubts';
import { useHomework } from '../../homework/useHomework';

interface TopHeaderProps {
  pageTitle: string;
  pageSubtitle?: string;
  teacher: TeacherProfile;
  onOpenMobileSidebar: () => void;
  onOpenSearch: () => void;
  onOpenCalendar: () => void;
  onNavigate?: (routeId: string) => void;
}

type NotificationTab = 'all' | 'requests' | 'doubts' | 'homework';

export const TopHeader: React.FC<TopHeaderProps> = ({
  pageTitle,
  pageSubtitle = 'Good afternoon, Teacher',
  teacher,
  onOpenMobileSidebar,
  onOpenSearch,
  onOpenCalendar,
  onNavigate,
}) => {
  const { theme, setTheme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { pendingRequests } = useJoinRequests();
  const { pendingDoubts } = useDoubts();
  const { allAssignments } = useHomework();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [activeNotifTab, setActiveNotifTab] = useState<NotificationTab>('all');
  const [lastReadTimestamp, setLastReadTimestamp] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mathteacher_notifications_read_at');
      return saved ? parseInt(saved, 10) : 0;
    }
    return 0;
  });

  const notificationsRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResolveRequest = (req: any, status: 'approved' | 'rejected') => {
    if (status === 'approved') {
      processJoinRequestApproval(req);
    } else {
      resolveJoinRequest(req.id, 'rejected');
    }
  };

  const markAllAsRead = () => {
    const now = Date.now();
    setLastReadTimestamp(now);
    localStorage.setItem('mathteacher_notifications_read_at', String(now));
  };

  // Compile Homework Submissions requiring review
  const homeworkNeedingReview = useMemo(() => {
    return allAssignments
      .filter((a) => {
        const subs = a.studentSubmissions ? Object.values(a.studentSubmissions) : [];
        return subs.some((s: any) => s.status === 'Submitted' || s.status === 'Resubmitted');
      })
      .slice(0, 5);
  }, [allAssignments]);

  // Aggregate total raw count
  const totalPendingItems =
    pendingRequests.length + pendingDoubts.length + homeworkNeedingReview.length;

  const hasUnread = totalPendingItems > 0 && lastReadTimestamp === 0;

  const userInitials = user?.name
    ? user.name.slice(0, 2).toUpperCase()
    : teacher.avatarInitials;

  return (
    <header className="top-header-surface sticky top-0 z-20 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Hamburger & Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            id="btn-open-sidebar-mobile"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2 -ml-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate flex items-center gap-2">
              <span>{pageTitle}</span>
              <span className="hidden sm:inline-block font-mono text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-200/60 dark:border-indigo-800/60">
                Math Workspace
              </span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {pageSubtitle}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Global Search Button */}
          <button
            id="header-search-button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100/80 dark:bg-slate-800/60 hover:bg-slate-200/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-xl transition-all cursor-pointer shadow-2xs"
            aria-label="Global search"
          >
            <Search className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden md:inline">Search students, batches, exams...</span>
            <kbd className="hidden md:inline-block font-mono text-[10px] px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-400 shadow-2xs">
              ⌘K
            </kbd>
          </button>

          {/* Calendar Shortcut */}
          <button
            id="header-calendar-button"
            onClick={onOpenCalendar}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Academic Calendar Routine"
            aria-label="Academic Calendar"
          >
            <Calendar className="w-4 h-4" />
          </button>

          {/* Notification Center Popover */}
          <div className="relative" ref={notificationsRef}>
            <button
              id="header-notification-button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowAccountMenu(false);
              }}
              className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors relative cursor-pointer"
              title="Notification Center"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {hasUnread && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-slate-900 animate-pulse" />
              )}
            </button>

            {showNotifications && (
              <div
                id="header-notifications-popover"
                className="absolute right-0 mt-2 w-84 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col"
              >
                {/* Header */}
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850/40">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Notification Center
                    </span>
                    {totalPendingItems > 0 && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                        {totalPendingItems} active
                      </span>
                    )}
                  </div>

                  {totalPendingItems > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium flex items-center gap-1 cursor-pointer bg-transparent border-0"
                    >
                      <CheckCheck className="w-3 h-3" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                {/* Tabs Switcher */}
                <div className="flex items-center gap-1 px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/30">
                  <button
                    onClick={() => setActiveNotifTab('all')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeNotifTab === 'all'
                        ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    All ({totalPendingItems})
                  </button>
                  <button
                    onClick={() => setActiveNotifTab('requests')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeNotifTab === 'requests'
                        ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Requests ({pendingRequests.length})
                  </button>
                  <button
                    onClick={() => setActiveNotifTab('doubts')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeNotifTab === 'doubts'
                        ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Doubts ({pendingDoubts.length})
                  </button>
                  <button
                    onClick={() => setActiveNotifTab('homework')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeNotifTab === 'homework'
                        ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Submissions ({homeworkNeedingReview.length})
                  </button>
                </div>

                {/* Notifications Feed */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto">
                  {/* Join Requests */}
                  {(activeNotifTab === 'all' || activeNotifTab === 'requests') &&
                    pendingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-3.5 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors bg-indigo-50/30 dark:bg-indigo-950/20"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <UserPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>{req.studentName}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(req.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-[11px] mb-2.5">
                          Wants to join <strong>{getBatchName(req.batchId) || 'a cohort'}</strong>. Phone: {req.phone || 'N/A'}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleResolveRequest(req, 'approved')}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleResolveRequest(req, 'rejected')}
                            className="flex-1 bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/50 dark:text-rose-300 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}

                  {/* Student Doubts */}
                  {(activeNotifTab === 'all' || activeNotifTab === 'doubts') &&
                    pendingDoubts.map((d) => (
                      <div
                        key={d.id}
                        onClick={() => {
                          setShowNotifications(false);
                          onNavigate?.('doubts');
                        }}
                        className="p-3.5 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            <HelpCircle className="w-3.5 h-3.5 text-rose-500" />
                            <span>{d.studentName}</span>
                          </span>
                          <span className="text-[10px] text-rose-600 font-semibold font-mono bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.2 rounded border border-rose-200 dark:border-rose-800">
                            Pending
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 text-[11px] line-clamp-2 mb-2 font-medium">
                          {d.questionText || d.topic}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>{d.className}</span>
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                            <span>Solve Doubt</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}

                  {/* Homework Submissions to review */}
                  {(activeNotifTab === 'all' || activeNotifTab === 'homework') &&
                    homeworkNeedingReview.map((hw) => (
                      <div
                        key={hw.id}
                        onClick={() => {
                          setShowNotifications(false);
                          onNavigate?.('assignments-marks');
                        }}
                        className="p-3.5 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                            <span className="truncate max-w-[200px]">{hw.title}</span>
                          </span>
                          <span className="text-[10px] text-amber-600 font-semibold font-mono bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-200 dark:border-amber-800">
                            Submissions Due
                          </span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] mb-2 font-mono">
                          Due: {hw.dueDate} • {hw.className}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>{hw.expectedMarks} Points</span>
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                            <span>Review & Grade</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))}

                  {/* Empty state */}
                  {totalPendingItems === 0 && (
                    <div className="py-10 text-center text-xs text-slate-400">
                      <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-700 dark:text-slate-300 mb-0.5">
                        All caught up!
                      </p>
                      <p className="text-[11px]">No pending join requests, doubts, or unreviewed submissions.</p>
                    </div>
                  )}
                </div>

                {/* Footer link to Settings or All Notifications */}
                <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-center">
                  <button
                    onClick={() => {
                      setShowNotifications(false);
                      onNavigate?.('notices');
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer bg-transparent border-0"
                  >
                    View All Notice Broadcasts →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 5-Theme Dual Selector Dropdown */}
          <ThemeSelectorDropdown userRole="teacher" align="right" variant="button" />

          {/* Quick Theme Toggle Button */}
          <button
            id="header-theme-toggle"
            onClick={toggleTheme}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" />

          {/* Interactive Account & Profile Menu */}
          <div className="relative" ref={accountMenuRef}>
            <button
              id="header-profile-badge"
              onClick={() => {
                setShowAccountMenu(!showAccountMenu);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2 sm:gap-2.5 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all cursor-pointer group"
              aria-label="Account Menu"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center text-xs font-mono font-bold shadow-2xs ring-2 ring-indigo-500/20 group-hover:ring-indigo-500/40 transition-all">
                {userInitials}
              </div>
              <div className="hidden xl:block text-left">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none truncate max-w-[120px]">
                  {user?.name || teacher.name}
                </div>
                <div className="text-[10px] text-slate-400 dark:text-slate-400 mt-1 font-mono">
                  {user?.role === 'TEACHER' ? 'Faculty (Teacher)' : 'Student'}
                </div>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-transform duration-200 ${
                  showAccountMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Account Popover Menu */}
            {showAccountMenu && (
              <div
                id="header-account-popover"
                className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              >
                {/* User Info Header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/40">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center text-sm font-mono font-bold shadow-xs">
                      {userInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {user?.name || teacher.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {user?.email || teacher.email}
                      </div>
                      <div className="mt-1">
                        <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-800/50">
                          {user?.role === 'TEACHER' ? 'Verified Faculty' : 'Student Account'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Navigation Links */}
                <div className="p-2 space-y-1">
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      onNavigate?.('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" />
                    <span>My Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      onNavigate?.('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <SettingsIcon className="w-4 h-4 text-slate-400" />
                    <span>Preferences & System Settings</span>
                  </button>
                </div>

                {/* Appearance Selector */}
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

                {/* Sign Out Button */}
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
  );
};
