/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  UserCheck,
  BookOpen,
  Receipt,
  HelpCircle,
  FolderArchive,
  TrendingUp,
  Sliders,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  X,
  Trophy,
  Bell,
} from 'lucide-react';
import { TeacherProfile } from '../../types';
import { NAVIGATION_ITEMS } from '../../data/dashboardData';
import { Badge } from '../common/Badge';
import { useStudents } from '../../students/useStudents';
import { useTeaching } from '../../teaching/useTeaching';
import { useAttendance } from '../../attendance/useAttendance';
import { useHomework } from '../../homework/useHomework';
import { useTheme } from '../../context/ThemeContext';

// Map icon names to Lucide icon components
const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  GraduationCap,
  UserCheck,
  BookOpen,
  Receipt,
  HelpCircle,
  FolderArchive,
  TrendingUp,
  Sliders,
  Trophy,
  Bell,
};

interface SidebarProps {
  activeRoute: string;
  onSelectRoute: (routeId: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  teacher: TeacherProfile;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

const isRouteActive = (itemId: string, currentRoute: string): boolean => {
  if (itemId === currentRoute) return true;
  if (itemId === 'classes' && ['batches', 'students', 'routine', 'schedule'].includes(currentRoute)) return true;
  if (itemId === 'assignments-marks' && ['homework', 'exams', 'marks-results', 'marks', 'question-bank'].includes(currentRoute)) return true;
  if (itemId === 'resources' && ['documents', 'notes', 'math-library', 'formulas'].includes(currentRoute)) return true;
  if (itemId === 'reports' && currentRoute === 'analytics') return true;
  return false;
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onSelectRoute,
  isOpenMobile,
  onCloseMobile,
  teacher,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { stats: studentStats } = useStudents();
  const { classes: teachingClasses } = useTeaching();
  const { stats: attendanceStats } = useAttendance();
  const { stats: homeworkStats } = useHomework();
  const { visualTheme } = useTheme();

  const getTeacherSidebarClasses = () => {
    switch (visualTheme) {
      case 'glassmorphism':
        return 'backdrop-blur-2xl bg-white/70 dark:bg-slate-900/70 border-r border-white/60 dark:border-white/10 shadow-[4px_0_24px_rgba(31,38,135,0.06)]';
      case 'blue-glass':
        return 'backdrop-blur-xl bg-white/80 dark:bg-[#07152b]/85 border-r border-sky-200/80 dark:border-sky-900/60 shadow-[4px_0_24px_rgba(2,132,199,0.08)]';
      case 'purple-aurora':
        return 'backdrop-blur-xl bg-white/85 dark:bg-[#130b24]/90 border-r border-purple-200/80 dark:border-purple-900/60 shadow-[4px_0_24px_rgba(124,58,237,0.1)]';
      case 'minimal-green':
        return 'backdrop-blur-md bg-white/90 dark:bg-[#062018]/90 border-r border-emerald-200/80 dark:border-emerald-900/60 shadow-xs';
      case 'midnight-academic':
        return 'backdrop-blur-xl bg-slate-900/95 dark:bg-[#060c1c]/95 border-r border-indigo-500/35 dark:border-indigo-500/30 shadow-[4px_0_24px_rgba(0,0,0,0.6)]';
      case 'playful-education':
        return 'backdrop-blur-md bg-white/90 dark:bg-[#24120a]/90 border-r border-orange-200/80 dark:border-orange-900/60 shadow-xs';
      case 'claymorphism':
        return 'bg-white/95 dark:bg-[#182030] border-r-2 border-white/90 dark:border-white/10 shadow-[6px_0_20px_rgba(225,29,72,0.05)]';
      case 'skeuomorphism':
        return 'bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-950 border-r-2 border-slate-300 dark:border-black shadow-[inset_1px_0_0_rgba(255,255,255,0.8),inset_-1px_0_0_rgba(0,0,0,0.15)]';
      case 'neumorphism':
        return 'bg-[#e5ebf3] dark:bg-[#151a23] border-none shadow-[6px_0_14px_#c2cbe0] dark:shadow-[6px_0_16px_#0b0e14]';
      default:
        return 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-r border-slate-200/90 dark:border-slate-800';
    }
  };

  const getTeacherActiveNavClasses = () => {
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
        return 'bg-indigo-50/90 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold shadow-2xs border border-indigo-200/50 dark:border-indigo-800/40';
    }
  };

  const getTeacherIndicatorBarClasses = () => {
    switch (visualTheme) {
      case 'blue-glass':
        return 'bg-sky-300';
      case 'purple-aurora':
        return 'bg-fuchsia-300';
      case 'minimal-green':
        return 'bg-emerald-300';
      case 'midnight-academic':
        return 'bg-amber-400';
      case 'playful-education':
        return 'bg-amber-200';
      case 'claymorphism':
        return 'bg-rose-200';
      case 'skeuomorphism':
        return 'bg-emerald-400';
      case 'neumorphism':
        return 'hidden';
      default:
        return 'bg-indigo-600 dark:bg-indigo-400';
    }
  };

  const isWhiteActiveNav = ['blue-glass', 'purple-aurora', 'minimal-green', 'playful-education', 'claymorphism'].includes(visualTheme);

  const getBadgeVariant = (color?: string) => {
    switch (color) {
      case 'emerald': return 'emerald';
      case 'amber': return 'amber';
      case 'blue': return 'blue';
      case 'indigo': return 'indigo';
      case 'rose': return 'rose';
      default: return 'slate';
    }
  };

  const renderBadge = (itemId: string, defaultBadge?: string | number, badgeColor?: string) => {
    if (itemId === 'classes') {
      return (
        <Badge size="sm" variant="indigo" className="font-mono text-[10px]">
          {teachingClasses.length > 0 ? `${teachingClasses.length} Batches` : `${studentStats.total} Students`}
        </Badge>
      );
    }
    if (itemId === 'attendance') {
      return (
        <Badge size="sm" variant="emerald" className="font-mono text-[10px]">
          {attendanceStats.attendanceTaken}/{attendanceStats.todayClasses || 1} Done
        </Badge>
      );
    }
    if (itemId === 'assignments-marks') {
      return (
        <Badge size="sm" variant={homeworkStats.totalSubmissionsToReview > 0 ? 'amber' : 'indigo'} className="font-mono text-[10px]">
          {homeworkStats.totalSubmissionsToReview > 0 ? `${homeworkStats.totalSubmissionsToReview} Due` : `${homeworkStats.active} Active`}
        </Badge>
      );
    }
    if (itemId === 'doubts') {
      return (
        <Badge size="sm" variant="rose" className="font-mono text-[10px]">
          Active
        </Badge>
      );
    }
    if (defaultBadge) {
      return (
        <Badge size="sm" variant={getBadgeVariant(badgeColor)} className="font-mono text-[10px]">
          {defaultBadge}
        </Badge>
      );
    }
    return null;
  };

  const content = (
    <div className={`sidebar-surface flex flex-col h-full ${getTeacherSidebarClasses()} select-none transition-all duration-300`}>
      {/* App Branding & Collapse Toggle */}
      <div className={`py-4 border-b border-slate-100/70 dark:border-slate-800/70 flex items-center ${
        isCollapsed ? 'px-3 justify-center' : 'px-4 sm:px-5 justify-between'
      }`}>
        <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : 'min-w-0'}`}>
          <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-indigo-50/80 dark:bg-indigo-950/60 p-1 border border-indigo-100/80 dark:border-indigo-900/60 shadow-2xs">
            <img src="/logo.png" alt="MEC Logo" className="w-8 h-8 object-contain drop-shadow-sm rounded-lg" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0 overflow-hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base text-slate-900 dark:text-slate-100 tracking-tight">
                  MEC
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/60 dark:border-indigo-800/60">
                  v1.0
                </span>
              </div>
              <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap overflow-hidden text-ellipsis max-w-[130px]" title="MATHEMATICS EXCELLENCE CENTER (MEC)">
                MATHEMATICS EXCELLENCE CENTER (MEC)
              </p>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        {!isCollapsed && onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Collapse Sidebar"
            aria-label="Collapse Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        {/* Mobile close button */}
        <button
          id="btn-close-sidebar-mobile"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* When collapsed on desktop: show expand button */}
      {isCollapsed && onToggleCollapse && (
        <div className="hidden lg:flex justify-center py-2 border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Expand Sidebar"
            aria-label="Expand Sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation items */}
      <div className={`flex-1 overflow-y-auto ${isCollapsed ? 'px-2 py-4' : 'px-3 py-4'} space-y-1.5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800`}>
        {!isCollapsed && (
          <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Workspace Management
          </div>
        )}

        <div className="space-y-1">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
            const isActive = isRouteActive(item.id, activeRoute);

            return (
              <div key={item.id} className="relative group">
                <button
                  id={`nav-item-${item.id}`}
                  onClick={() => {
                    onSelectRoute(item.id);
                    onCloseMobile();
                  }}
                  className={`nav-item relative w-full flex items-center ${
                    isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                  } rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? `nav-item-active ${getTeacherActiveNavClasses()}`
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                  }`}
                  aria-label={item.label}
                >
                  {/* Active indicator bar */}
                  {isActive && (
                    <span className={`nav-indicator-bar absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full ${getTeacherIndicatorBarClasses()}`} />
                  )}

                  <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? '' : 'pl-1'}`}>
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive
                          ? (isWhiteActiveNav ? 'text-white' : (visualTheme === 'midnight-academic' ? 'text-amber-300' : 'text-indigo-600 dark:text-indigo-400'))
                          : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-400 dark:group-hover:text-slate-300'
                      }`}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </div>

                  {!isCollapsed && (
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {renderBadge(item.id, item.badge, item.badgeColor)}
                      {item.id !== 'dashboard' && !item.badge && (
                        <span className="opacity-0 group-hover:opacity-100 text-slate-300 dark:text-slate-500 transition-opacity">
                          <ChevronRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  )}
                </button>

                {/* Floating Tooltip in Collapsed Desktop Mode */}
                {isCollapsed && (
                  <div className="hidden lg:flex absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 items-center gap-2 border border-slate-700/60">
                    <span>{item.label}</span>
                    {renderBadge(item.id, item.badge, item.badgeColor)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Teacher Profile Footer */}
      <div className={`p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 ${
        isCollapsed ? 'flex justify-center' : ''
      }`}>
        <div
          id="sidebar-teacher-profile"
          className={`flex items-center ${isCollapsed ? 'justify-center p-1.5' : 'gap-3 p-2'} rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group relative`}
          onClick={() => onSelectRoute('settings')}
          title={isCollapsed ? `${teacher.name} (${teacher.designation})` : undefined}
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center text-xs font-semibold font-mono border border-indigo-200/80 dark:border-indigo-800/80 shadow-2xs">
            {teacher.avatarInitials}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                {teacher.name}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-400 truncate">
                {teacher.designation}
              </div>
            </div>
          )}

          {/* Floating Tooltip for Footer in Collapsed Mode */}
          {isCollapsed && (
            <div className="hidden lg:block absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 border border-slate-700/60">
              <div className="font-bold">{teacher.name}</div>
              <div className="text-[10px] text-slate-300 font-normal">{teacher.designation}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Collapsible width: w-64 or w-20) */}
      <aside className={`hidden lg:block ${isCollapsed ? 'w-20' : 'w-64'} h-screen sticky top-0 shrink-0 z-30 transition-all duration-300 ease-in-out`}>
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div
          id="sidebar-mobile-backdrop"
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200"
          onClick={onCloseMobile}
        >
          <div
            id="sidebar-mobile-drawer"
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 shadow-2xl transition-transform duration-200 transform translate-x-0"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </div>
        </div>
      )}
    </>
  );
};
