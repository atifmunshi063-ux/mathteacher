/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { SearchModal } from '../common/SearchModal';
import { QuickCalculatorModal } from '../common/QuickCalculatorModal';
import { useAuth } from '../../context/AuthContext';
import { TeacherProfile } from '../../types';

import { CURRENT_TEACHER, NAVIGATION_ITEMS } from '../../data/dashboardData';

interface DashboardLayoutProps {
  activeRoute: string;
  onSelectRoute: (routeId: string) => void;
  children: React.ReactNode;
  onOpenCalculator?: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeRoute,
  onSelectRoute,
  children,
}) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mathteacher_sidebar_collapsed') === 'true';
    }
    return false;
  });
  const { user } = useAuth();

  const handleToggleCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('mathteacher_sidebar_collapsed', String(next));
      return next;
    });
  };
  
  const currentTeacherInfo: TeacherProfile = user ? {
    ...CURRENT_TEACHER,
    id: user.id || CURRENT_TEACHER.id,
    name: user.name || CURRENT_TEACHER.name,
    email: user.email || CURRENT_TEACHER.email,
    avatarInitials: user.name ? user.name.slice(0, 2).toUpperCase() : CURRENT_TEACHER.avatarInitials,
  } : CURRENT_TEACHER;

  const ROUTE_LABELS: Record<string, string> = {
    dashboard: 'Dashboard',
    classes: 'Batches',
    batches: 'Batches',
    students: 'Batches',
    routine: 'Batches',
    schedule: 'Batches',
    attendance: 'Attendance',
    'assignments-marks': 'Assignments & Marks',
    homework: 'Assignments & Marks',
    exams: 'Assignments & Marks',
    'marks-results': 'Assignments & Marks',
    fees: 'Fees',
    notices: 'Notices & Broadcast',
    doubts: 'Doubts',
    resources: 'Resources',
    documents: 'Resources',
    'math-library': 'Resources',
    formulas: 'Resources',
    notes: 'Resources',
    reports: 'Reports & Analytics',
    analytics: 'Reports & Analytics',
    settings: 'Settings',
  };

  // Determine current route label
  const activeNavItem = NAVIGATION_ITEMS.find((item) => item.id === activeRoute);
  const pageTitle = activeNavItem ? activeNavItem.label : (ROUTE_LABELS[activeRoute] || 'Dashboard');

  const getContextSubtitle = (route: string) => {
    switch (route) {
      case 'dashboard':
        return 'Overview of daily lectures, student cohorts, and curriculum pacing';
      case 'notices':
        return 'Broadcast urgent announcements, batch circulars, and instant notifications';
      case 'classes':
      case 'batches':
      case 'students':
      case 'routine':
      case 'schedule':
        return 'Batches, student roster, enrollments, and integrated weekly timetable';
      case 'attendance':
        return 'Roll-call records, monthly student presence, and absent alerts';
      case 'assignments-marks':
      case 'homework':
      case 'exams':
      case 'marks-results':
        return 'Problem sets, examinations, submissions grading, and student gradebook';
      case 'fees':
        return 'Monthly tuition dues, payment tracking, and receipt history';
      case 'doubts':
        return 'Student doubts, discussion threads, and mathematical clarifications';
      case 'resources':
      case 'documents':
      case 'notes':
      case 'math-library':
      case 'formulas':
        return 'Study materials, worksheets, formula sheets, and reference notes';
      case 'reports':
      case 'analytics':
        return 'Actionable performance analytics, attendance trends, and printable reports';
      case 'settings':
        return 'Teacher preferences, academic year settings, and configuration';
      default:
        return 'Teacher Workspace — Pure & Applied Mathematics';
    }
  };

  return (
    <div className="min-h-screen flex bg-transparent text-slate-800 dark:text-slate-100 antialiased">
      {/* Persistent / Collapsible Sidebar */}
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={onSelectRoute}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        teacher={currentTeacherInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden math-grid-pattern">
        <TopHeader
          pageTitle={pageTitle}
          pageSubtitle={getContextSubtitle(activeRoute)}
          teacher={currentTeacherInfo}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenCalendar={() => onSelectRoute('routine')}
          onNavigate={onSelectRoute}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onSelectRoute}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
      />

      {/* Quick Calculator Modal */}
      <QuickCalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />

    </div>
  );
};
