/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StudentProvider, useStudentContext } from './student-portal/StudentContext';
import { StudentPortalLayout } from './student-portal/StudentPortalLayout';
import { Toast, ToastMessage } from './components/common/Toast';
const StudentDashboardView = React.lazy(() => import('./student-portal/StudentDashboardView').then(m => ({ default: m.StudentDashboardView })));
const StudentHomeworkView = React.lazy(() => import('./student-portal/StudentHomeworkView').then(m => ({ default: m.StudentHomeworkView })));
const StudentBatchesView = React.lazy(() => import('./student-portal/StudentBatchesView').then(m => ({ default: m.StudentBatchesView })));
const StudentAttendanceView = React.lazy(() => import('./student-portal/StudentAttendanceView').then(m => ({ default: m.StudentAttendanceView })));
const StudentProfilePortalView = React.lazy(() => import('./student-portal/StudentProfilePortalView').then(m => ({ default: m.StudentProfilePortalView })));
const StudentDoubtsView = React.lazy(() => import('./student-portal/StudentDoubtsView').then(m => ({ default: m.StudentDoubtsView })));
const StudentReportCardView = React.lazy(() => import('./student-portal/StudentReportCardView').then(m => ({ default: m.StudentReportCardView })));
const StudentFeesView = React.lazy(() => import('./student-portal/StudentFeesView').then(m => ({ default: m.StudentFeesView })));
const StudentTimetableView = React.lazy(() => import('./student-portal/StudentTimetableView').then(m => ({ default: m.StudentTimetableView })));
const StudentMaterialsView = React.lazy(() => import('./student-portal/StudentMaterialsView').then(m => ({ default: m.StudentMaterialsView })));
const StudentExamCenterView = React.lazy(() => import('./student-portal/StudentExamCenterView').then(m => ({ default: m.StudentExamCenterView })));
const StudentAchievementsView = React.lazy(() => import('./student-portal/StudentAchievementsView').then(m => ({ default: m.StudentAchievementsView })));
const StudentNoticesPortalView = React.lazy(() => import('./student-portal/StudentNoticesPortalView').then(m => ({ default: m.StudentNoticesPortalView })));
const ParentPortalLayout = React.lazy(() => import('./parent-portal/ParentPortalLayout').then(m => ({ default: m.ParentPortalLayout })));
const ParentDashboardView = React.lazy(() => import('./parent-portal/ParentDashboardView').then(m => ({ default: m.ParentDashboardView })));
import { PwaInstallPrompt } from './components/common/PwaInstallPrompt';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthView } from './components/auth/AuthView';
import { StudentOnboardingForm } from './components/auth/StudentOnboardingForm';
import { TeacherOnboardingForm } from './components/auth/TeacherOnboardingForm';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { WelcomeSection } from './components/dashboard/WelcomeSection';
import { StatCard } from './components/dashboard/StatCard';
import { StickyImportantPanel } from './components/dashboard/StickyImportantPanel';
import { ScheduleSection } from './components/dashboard/ScheduleSection';
import { UpcomingSection } from './components/dashboard/UpcomingSection';
import { TeachingProgressSection } from './components/dashboard/TeachingProgressSection';
import { ActivityTimeline } from './components/dashboard/ActivityTimeline';
import { QuickActionsSection } from './components/dashboard/QuickActionsSection';
import { MathQuickPanel } from './components/dashboard/MathQuickPanel';
import { PerformanceOverview } from './components/dashboard/PerformanceOverview';
import { JoinRequestsWidget } from './components/dashboard/JoinRequestsWidget';
import { HomeworkDashboardCard } from './components/dashboard/HomeworkDashboardCard';
import { QuickRemindersCard } from './components/dashboard/QuickRemindersCard';
import { DraggableWorkspace } from './components/dashboard/DraggableWorkspace';
import { PinnedItemsWidget } from './components/dashboard/PinnedItemsWidget';
import { RecentlyViewedWidget } from './components/dashboard/RecentlyViewedWidget';
import { StreakWidget } from './components/dashboard/StreakWidget';
import { TeacherNoticeDashboardWidget } from './components/dashboard/TeacherNoticeDashboardWidget';
import { StaggeredContainer } from './components/common/animations/StaggeredContainer';
import { PageTransition } from './components/common/animations/PageTransition';
import { AnimatePresence } from 'framer-motion';
import { useSettings } from './settings/useSettings';
const ComingSoonView = React.lazy(() => import('./components/views/ComingSoonView').then(m => ({ default: m.ComingSoonView })));
const SettingsView = React.lazy(() => import('./components/views/SettingsView').then(m => ({ default: m.SettingsView })));
const FocusModeView = React.lazy(() => import('./components/views/FocusModeView').then(m => ({ default: m.FocusModeView })));
const TeacherAchievementsView = React.lazy(() => import('./components/reports/TeacherAchievementsView').then(m => ({ default: m.TeacherAchievementsView })));
const ClassesView = React.lazy(() => import('./components/classes/ClassesView').then(m => ({ default: m.ClassesView })));
const AttendanceView = React.lazy(() => import('./components/attendance/AttendanceView').then(m => ({ default: m.AttendanceView })));
const TeacherDoubtsView = React.lazy(() => import('./components/views/TeacherDoubtsView').then(m => ({ default: m.TeacherDoubtsView })));
const FeesLandingView = React.lazy(() => import('./components/fees/FeesLandingView').then(m => ({ default: m.FeesLandingView })));
const ReportsView = React.lazy(() => import('./components/reports/ReportsView').then(m => ({ default: m.ReportsView })));
const ResourcesView = React.lazy(() => import('./components/views/ResourcesView').then(m => ({ default: m.ResourcesView })));
const AssignmentsMarksView = React.lazy(() => import('./components/views/AssignmentsMarksView').then(m => ({ default: m.AssignmentsMarksView })));
const QuestionBankView = React.lazy(() => import('./components/question-bank/QuestionBankView').then(m => ({ default: m.QuestionBankView })));
const SyllabusTrackerView = React.lazy(() => import('./components/syllabus/SyllabusTrackerView').then(m => ({ default: m.SyllabusTrackerView })));
const NoticesView = React.lazy(() => import('./components/notices/NoticesView').then(m => ({ default: m.NoticesView })));
import { ComingSoonModal } from './components/common/ComingSoonModal';
import { QuickCalculatorModal } from './components/common/QuickCalculatorModal';
import { useStudents } from './students/useStudents';
import { useTeaching } from './teaching/useTeaching';
import { useAttendance } from './attendance/useAttendance';
import { useHomework } from './homework/useHomework';
import { useExams } from './exams/useExams';
import { useSyllabus } from './syllabus/useSyllabus';
import { ScheduleItem } from './teaching/types';
import { CommandPalette } from './components/common/CommandPalette';
import {
  DASHBOARD_STATS,
  TODAY_SCHEDULE,
  UPCOMING_EXAMS,
  IMPORTANT_DATES,
  SYLLABUS_PROGRESS,
  RECENT_ACTIVITIES,
} from './data/dashboardData';
import {
  StatItem,
  ScheduledClass,
  UpcomingExam,
  ImportantDate,
  ActivityItem,
  QuickActionItem,
  SyllabusTopic,
} from './types';

function MainAppShell() {
  const { user, isLoading } = useAuth();
  const { role, setRole, setActiveStudentId, activeStudent } = useStudentContext();
  const [studentTab, setStudentTab] = useState('dashboard');
  const [parentTab, setParentTab] = useState('dashboard');
  const [activeRoute, setActiveRoute] = useState<string>('dashboard');
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const settings = useSettings();

  useEffect(() => {
    const handleError = (e: Event) => {
      const customEvent = e as CustomEvent;
      setToastMessage({
        id: `err_${Date.now()}`,
        type: 'error',
        title: 'Error',
        message: typeof customEvent.detail === 'string' ? customEvent.detail : 'An unexpected error occurred',
      });
    };
    window.addEventListener('global-error', handleError);
    return () => window.removeEventListener('global-error', handleError);
  }, []);

  const userInitRef = React.useRef<string | null>(null);

  // Synchronize studentContext role and student_id with logged in AuthUser on login only
  useEffect(() => {
    if (user && userInitRef.current !== user.id) {
      userInitRef.current = user.id;
      const isTeacher = user.role === 'TEACHER' || user.role === 'teacher' || user.role === 'ADMIN' || user.role === 'admin';
      const isParent = user.role === 'PARENT' || user.role === 'parent';
      
      if (isTeacher) {
        setRole('teacher');
        localStorage.setItem('mathteacher_user_role', 'teacher');
        setActiveRoute('dashboard');
        if (typeof window !== 'undefined' && window.location.pathname !== '/dashboard') {
          window.history.replaceState(null, '', '/dashboard');
        }
      } else if (isParent) {
        setRole('parent');
        localStorage.setItem('mathteacher_user_role', 'parent');
        setParentTab('dashboard');
        if (typeof window !== 'undefined' && window.location.pathname !== '/parent-portal') {
          window.history.replaceState(null, '', '/parent-portal');
        }
      } else {
        setRole('student');
        localStorage.setItem('mathteacher_user_role', 'student');
        setStudentTab('dashboard');
        if (user.student_id) {
          setActiveStudentId(user.student_id);
        }
        if (typeof window !== 'undefined' && window.location.pathname !== '/student-portal') {
          window.history.replaceState(null, '', '/student-portal');
        }
      }
    }
  }, [user, setRole, setActiveStudentId]);

  // Apply visual settings to document body
  useEffect(() => {
    if (settings.showMathGrid) {
      document.body.classList.add('bg-math-grid');
    } else {
      document.body.classList.remove('bg-math-grid');
    }
    
    // Set a global CSS variable for the accent color
    document.documentElement.setAttribute('data-accent', settings.accentColor);
  }, [settings.showMathGrid, settings.accentColor]);

  const { stats: studentStats } = useStudents();
  const {
    classes: teachingClasses,
    batches: teachingBatches,
    schedules: teachingSchedules,
    stats: teachingStats,
    todaySchedules,
    nextClass,
  } = useTeaching();
  const { stats: attendanceStats } = useAttendance();
  const { stats: homeworkStats } = useHomework();
  const { papers: exams } = useExams();
  const { chapters } = useSyllabus();

  const computedSyllabusProgress = React.useMemo(() => {
    return chapters.slice(0, 4).map(chapter => {
      const chapterTopics = chapter.topics || [];
      const totalUnits = chapterTopics.length;
      const completedUnits = chapterTopics.filter((t: any) => t.status === 'completed').length;
      const progressPercentage = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;
      
      let status: 'completed' | 'in-progress' | 'not-started' = 'not-started';
      if (progressPercentage === 100) status = 'completed';
      else if (progressPercentage > 0) status = 'in-progress';

      return {
        id: chapter.id,
        topic: chapter.name,
        classGrade: chapter.classLevel,
        progressPercentage,
        completedUnits,
        totalUnits,
        status,
      } as SyllabusTopic;
    });
  }, [chapters]);

  const computedUpcomingExams = React.useMemo(() => {
    return exams.filter((e: any) => e.status !== 'completed' && e.status !== 'cancelled').slice(0, 3).map((e: any) => ({
      id: e.id,
      title: e.title,
      classGrade: e.academicClass || 'Class 10',
      topic: e.paperCode || e.examType,
      date: e.scheduledDate || 'TBD',
      time: e.scheduledTime || '10:00 AM',
      durationMinutes: e.duration || 60,
      totalMarks: e.maximumMarks || 100,
      status: e.status === 'draft' ? 'draft' : 'scheduled',
    } as UpcomingExam));
  }, [exams]);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    moduleName?: string;
    description?: string;
    stepNumber?: number | string;
  }>({
    isOpen: false,
    title: '',
  });

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold tracking-wide">Loading MEC Workspace...</p>
      </div>
    );
  }

  // If not authenticated, render Login / Register screen
  if (!user) {
    return <AuthView />;
  }

  // Determine active user roles
  const isTeacher = user.role === 'TEACHER' || user.role === 'teacher' || user.role === 'ADMIN' || user.role === 'admin';
  const isStudent = user.role === 'STUDENT' || user.role === 'student';
  const isParentUser = user.role === 'PARENT' || user.role === 'parent';

  // 1. Role-specific Student Profile Onboarding (Class, Batch, Parent Contact)
  if (isStudent && (!user.student_id || user.status === 'pending_approval' || user.status === 'pending_profile')) {
    return <StudentOnboardingForm onComplete={() => window.location.reload()} />;
  }

  // 2. Role-specific Educator/Teacher Profile Onboarding (Institution, Designation, WhatsApp)
  if (isTeacher && user.status === 'pending_profile') {
    return <TeacherOnboardingForm onComplete={() => window.location.reload()} />;
  }
  const isPreviewingParent = isTeacher && role === 'parent';
  if (isParentUser || isPreviewingParent) {
    return (
      <React.Suspense fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <ParentPortalLayout activeTab={parentTab} onSelectTab={setParentTab}>
          {parentTab === 'dashboard' && <ParentDashboardView onNavigateTab={setParentTab} />}
          {parentTab === 'attendance' && <StudentAttendanceView />}
          {parentTab === 'report-card' && <StudentReportCardView />}
          {parentTab === 'fees' && <StudentFeesView />}
          {parentTab === 'notices' && <NoticesView />}
        </ParentPortalLayout>
      </React.Suspense>
    );
  }

  // Render student portal if regular student OR if teacher intentionally previewing student mode:
  const isStudentUser = user.role === 'STUDENT' || user.role === 'student';
  const isPreviewingStudent = isTeacher && role === 'student';
  if (isStudentUser || isPreviewingStudent) {
    return (
      <StudentPortalLayout activeTab={studentTab} onSelectTab={setStudentTab}>
        <PwaInstallPrompt />
        <CommandPalette 
          onNavigate={(route) => setStudentTab(route)}
          onOpenCalculator={() => setIsCalculatorOpen(true)}
        />
        <React.Suspense fallback={
          <div className="flex h-full min-h-[400px] items-center justify-center">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          {studentTab === 'dashboard' && <StudentDashboardView onNavigateTab={setStudentTab} />}
          {studentTab === 'batches' && <StudentBatchesView />}
          {studentTab === 'notices' && <StudentNoticesPortalView />}
          {studentTab === 'homework' && <StudentHomeworkView />}
          {studentTab === 'exam-center' && <StudentExamCenterView />}
          {studentTab === 'attendance' && <StudentAttendanceView />}
          {studentTab === 'timetable' && <StudentTimetableView />}
          {studentTab === 'library' && (
            <StudentMaterialsView onOpenCalculator={() => setIsCalculatorOpen(true)} />
          )}
          {studentTab === 'doubts' && <StudentDoubtsView />}
          {studentTab === 'report-card' && <StudentReportCardView />}
          {studentTab === 'achievements' && activeStudent && (
            <StudentAchievementsView studentId={activeStudent.id} />
          )}
          {studentTab === 'fees' && <StudentFeesView />}
          {studentTab === 'profile' && (
            <StudentProfilePortalView />
          )}
        </React.Suspense>
      </StudentPortalLayout>
    );
  }

  // Dynamic dashboard stats reflecting current student, teaching, and attendance stores
  const dynamicStats: StatItem[] = DASHBOARD_STATS.map((stat) => {
    if (stat.key === 'students') {
      return {
        ...stat,
        value: studentStats.total,
        subtext: `${studentStats.active} active • ${studentStats.archived} archived`,
      };
    }
    if (stat.key === 'classes') {
      return {
        ...stat,
        value: teachingStats.totalClasses,
        subtext: `${teachingStats.activeClasses} active • ${teachingBatches.length} batches`,
      };
    }
    if (stat.key === 'attendance') {
      return {
        ...stat,
        value: `${attendanceStats.averageAttendance}%`,
        subtext: `${attendanceStats.attendanceTaken} of ${attendanceStats.todayClasses} taken • ${attendanceStats.studentsPresent} present`,
      };
    }
    if (stat.key === 'homework') {
      return {
        ...stat,
        value: homeworkStats.active,
        subtext: `${homeworkStats.dueSoon} due soon • ${homeworkStats.totalSubmissionsToReview} to review`,
      };
    }
    if (stat.key === 'exams') {
      return {
        ...stat,
        value: exams.length,
        subtext: `${exams.length} upcoming/completed exams`,
      };
    }
    if (stat.key === 'syllabus') {
      const allTopics = chapters.flatMap(c => c.topics || []);
      const completedTopics = allTopics.filter((t: any) => t.status === 'completed').length;
      const totalTopics = allTopics.length;
      const progress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
      return {
        ...stat,
        value: `${progress}%`,
        subtext: `${completedTopics} of ${totalTopics} topics completed`,
      };
    }
    return stat;
  });

  // Handler for stat card clicks
  const handleStatClick = (stat: StatItem) => {
    switch (stat.key) {
      case 'students':
        setActiveRoute('students');
        break;
      case 'classes':
        setActiveRoute('classes');
        break;
      case 'attendance':
        setActiveRoute('attendance');
        break;
      case 'homework':
        setActiveRoute('homework');
        break;
      case 'exams':
        setActiveRoute('marks-results');
        break;
      case 'syllabus':
        setActiveRoute('syllabus');
        break;
      case 'fees':
        setActiveRoute('fees');
        break;
      default:
        break;
    }
  };

  // Handler for class item clicks - route to classes & routine
  const handleSelectClass = (_classItem: ScheduledClass) => {
    setActiveRoute('classes');
  };

  // Handler for upcoming exam clicks - route to assignments & marks
  const handleSelectExam = (_exam: UpcomingExam) => {
    setActiveRoute('assignments-marks');
  };

  // Handler for important date clicks - route to classes schedule
  const handleSelectDate = (_dateItem: ImportantDate) => {
    setActiveRoute('classes');
  };

  // Handler for activity clicks - route to relevant module
  const handleSelectActivity = (activity: ActivityItem) => {
    const text = ((activity.actionText || '') + ' ' + (activity.meta || '')).toLowerCase();
    if (text.includes('attendance')) {
      setActiveRoute('attendance');
    } else if (text.includes('homework') || text.includes('assignment') || text.includes('exam') || text.includes('mark') || text.includes('result')) {
      setActiveRoute('assignments-marks');
    } else if (text.includes('fee') || text.includes('payment')) {
      setActiveRoute('fees');
    } else if (text.includes('doubt') || text.includes('question')) {
      setActiveRoute('doubts');
    } else if (text.includes('student')) {
      setActiveRoute('students');
    } else {
      setActiveRoute('classes');
    }
  };

  // Handler for quick actions
  const handleTriggerQuickAction = (action: QuickActionItem) => {
    if (action.id === 'action_open_calculator') {
      setIsCalculatorOpen(true);
      return;
    }

    // Direct routing for primary modules
    if (action.id === 'action_focus_mode') {
      setActiveRoute('focus');
      return;
    }
    if (action.id === 'action_broadcast_notice' || action.id === 'action_notices') {
      setActiveRoute('notices');
      return;
    }
    if (action.id === 'action_add_student') {
      setActiveRoute('students');
      return;
    }
    if (action.id === 'action_create_class') {
      setActiveRoute('classes');
      return;
    }
    if (action.id === 'action_mark_attendance') {
      setActiveRoute('attendance');
      return;
    }
    if (action.id === 'action_assign_homework') {
      setActiveRoute('assignments-marks');
      return;
    }
    if (action.id === 'action_add_question') {
      setActiveRoute('question-bank');
      return;
    }
    if (action.id === 'action_create_exam') {
      setActiveRoute('assignments-marks');
      return;
    }
    if (action.id === 'action_add_note') {
      setActiveRoute('notes');
      return;
    }
    if (action.id === 'action_upload_doc') {
      setActiveRoute('resources');
      return;
    }

    // Modal announcement for others
    setModalState({
      isOpen: true,
      title: action.label,
      moduleName: action.stepName,
      description: action.description,
      stepNumber: action.stepName,
    });
  };

  // Handler for math panel tools
  const handleOpenMathTool = (toolName: string, _desc: string) => {
    const lower = toolName.toLowerCase();
    if (lower.includes('calc')) {
      setIsCalculatorOpen(true);
    } else {
      setActiveRoute('resources');
    }
  };

  if (activeRoute === 'focus') {
    return (
      <React.Suspense fallback={<div className="bg-slate-900 h-screen w-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>}>
        <FocusModeView onExit={() => setActiveRoute('dashboard')} />
      </React.Suspense>
    );
  }

  return (
    <DashboardLayout
      activeRoute={activeRoute}
      onSelectRoute={(routeId) => setActiveRoute(routeId)}
      onOpenCalculator={() => setIsCalculatorOpen(true)}
    >
      <AnimatePresence mode="wait">
        {activeRoute === 'dashboard' ? (
          <PageTransition key="dashboard" className="space-y-6">
            {/* Sticky Important Notifications */}
            <StickyImportantPanel />
            
            {/* 1. Prominent Welcome Card */}
            <WelcomeSection
              classesCount={teachingStats.todayClasses}
              nextClassTime={nextClass ? nextClass.item.startTime : '09:00 AM'}
              nextClassTitle={
                nextClass
                  ? `${nextClass.item.className} — ${nextClass.item.topic || nextClass.item.batchName}`
                  : 'Class 10 — Algebra'
              }
            />

            {/* 2. 6 Statistics Cards */}
            <StaggeredContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4">
              {dynamicStats.map((stat) => (
                <StatCard
                  key={stat.id}
                  stat={stat}
                  onClick={() => handleStatClick(stat)}
                />
              ))}
            </StaggeredContainer>

            {/* 3. Quick Actions Row */}
            <QuickActionsSection onTriggerAction={handleTriggerQuickAction} />

            {/* 4. Multi-Column Core Dashboard Workspace */}
            <DraggableWorkspace
              leftWidgets={[
                {
                  id: 'streak',
                  content: <StreakWidget type={isTeacher ? 'teacher' : 'student'} streakValue={isTeacher ? 12 : 6} />
                },
                {
                  id: 'schedule',
                  content: (
                    <ScheduleSection
                      schedules={todaySchedules}
                      classes={TODAY_SCHEDULE}
                      onSelectClass={handleSelectClass}
                      onSelectScheduleItem={() => setActiveRoute('routine')}
                      onViewAllClasses={() => setActiveRoute('routine')}
                    />
                  )
                },
                {
                  id: 'performance',
                  content: <PerformanceOverview />
                },
                {
                  id: 'progress',
                  content: (
                    <TeachingProgressSection
                      topics={computedSyllabusProgress}
                      onViewSyllabus={() => setActiveRoute('syllabus')}
                    />
                  )
                }
              ]}
              rightWidgets={[
                {
                  id: 'pinned_items',
                  content: <PinnedItemsWidget onNavigate={(route) => setActiveRoute(route)} />
                },
                {
                  id: 'notice_board',
                  content: (
                    <TeacherNoticeDashboardWidget
                      onNavigateToNotices={() => setActiveRoute('notices')}
                    />
                  )
                },
                {
                  id: 'recently_viewed',
                  content: <RecentlyViewedWidget onNavigate={(route) => setActiveRoute(route)} />
                },
                {
                  id: 'reminders',
                  content: <QuickRemindersCard />
                },
                {
                  id: 'join_requests',
                  content: <JoinRequestsWidget />
                },
                {
                  id: 'math_tools',
                  content: (
                    <MathQuickPanel
                      onOpenCalculator={() => setIsCalculatorOpen(true)}
                      onOpenTool={handleOpenMathTool}
                    />
                  )
                },
                {
                  id: 'homework_deadlines',
                  content: (
                    <HomeworkDashboardCard
                      onNavigateToHomework={() => setActiveRoute('assignments-marks')}
                    />
                  )
                },
                {
                  id: 'upcoming',
                  content: (
                    <UpcomingSection
                      exams={computedUpcomingExams}
                      importantDates={IMPORTANT_DATES}
                      onSelectExam={handleSelectExam}
                      onSelectDate={handleSelectDate}
                    />
                  )
                },
                {
                  id: 'timeline',
                  content: (
                    <ActivityTimeline
                      activities={RECENT_ACTIVITIES}
                      onSelectActivity={handleSelectActivity}
                    />
                  )
                }
              ]}
            />
          </PageTransition>
        ) : (
          <PageTransition key={activeRoute}>
            <React.Suspense fallback={
            <div className="flex h-full min-h-[400px] items-center justify-center">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          }>
            {activeRoute === 'classes' || activeRoute === 'batches' ? (
              /* Step 2: Consolidated Batches, Students & Routine (Batches Tab) */
              <ClassesView
                initialTab="batches"
                selectedBatchId={selectedBatchId}
                onSelectBatchId={(batchId) => setSelectedBatchId(batchId)}
                onNavigateToAttendance={() => setActiveRoute('attendance')}
                onNavigateToFees={() => setActiveRoute('fees')}
              />
            ) : activeRoute === 'students' ? (
              /* Step 2: Consolidated Batches, Students & Routine (Students Tab) */
              <ClassesView
                initialTab="students"
                selectedBatchId={selectedBatchId}
                onSelectBatchId={(batchId) => setSelectedBatchId(batchId)}
                onNavigateToAttendance={() => setActiveRoute('attendance')}
                onNavigateToFees={() => setActiveRoute('fees')}
              />
            ) : activeRoute === 'routine' || activeRoute === 'schedule' || activeRoute === 'calendar' ? (
              /* Step 2: Consolidated Batches, Students & Routine (Schedule Tab) */
              <ClassesView
                initialTab="schedule"
                selectedBatchId={selectedBatchId}
                onSelectBatchId={(batchId) => setSelectedBatchId(batchId)}
                onNavigateToAttendance={() => setActiveRoute('attendance')}
                onNavigateToFees={() => setActiveRoute('fees')}
              />
            ) : activeRoute === 'attendance' ? (
              /* Step 3: Attendance Management */
              <AttendanceView
                onSelectStudent={() => setActiveRoute('students')}
                onNavigateToSchedule={() => setActiveRoute('routine')}
              />
            ) : activeRoute === 'assignments-marks' || activeRoute === 'homework' ? (
              /* Step 4: Consolidated Homework, Exams & Marks (Homework Tab) */
              <AssignmentsMarksView key="homework" initialTab="homework" />
            ) : activeRoute === 'exams' ? (
              /* Step 4: Consolidated Homework, Exams & Marks (Exams Tab) */
              <AssignmentsMarksView key="exams" initialTab="exams" />
            ) : activeRoute === 'marks-results' || activeRoute === 'marks' ? (
              /* Step 4: Consolidated Homework, Exams & Marks (Marks Tab) */
              <AssignmentsMarksView key="marks" initialTab="marks" />
            ) : activeRoute === 'fees' ? (
              /* Step 5: Fees & Dues */
              <FeesLandingView />
            ) : activeRoute === 'doubts' ? (
              /* Step 6: Doubts Resolution */
              <TeacherDoubtsView />
            ) : activeRoute === 'resources' || activeRoute === 'documents' ? (
              /* Step 7: Consolidated Resources (Materials & PDFs) */
              <ResourcesView initialTab="materials" />
            ) : activeRoute === 'formulas' || activeRoute === 'math-library' ? (
              /* Step 7: Consolidated Resources (Formula Sheets & Reference) */
              <ResourcesView
                initialTab="formulas"
                onOpenCalculator={() => setIsCalculatorOpen(true)}
              />
            ) : activeRoute === 'notes' ? (
              /* Step 7: Consolidated Resources (Teacher Notes) */
              <ResourcesView initialTab="notes" />
            ) : activeRoute === 'reports' || activeRoute === 'analytics' ? (
              /* Step 8: Consolidated Actionable Reports & Analytics */
              <ReportsView />
            ) : activeRoute === 'question-bank' ? (
              <QuestionBankView />
            ) : activeRoute === 'syllabus' ? (
              <SyllabusTrackerView />
            ) : activeRoute === 'achievements' ? (
              <TeacherAchievementsView />
            ) : activeRoute === 'notices' ? (
              <NoticesView />
            ) : activeRoute === 'settings' ? (
              <SettingsView onNavigateHome={() => setActiveRoute('dashboard')} />
            ) : (
              <ComingSoonView
                routeId={activeRoute}
                onBackToDashboard={() => setActiveRoute('dashboard')}
                onOpenCalculator={() => setIsCalculatorOpen(true)}
              />
            )}
          </React.Suspense>
          </PageTransition>
        )}
      </AnimatePresence>

        {/* PWA & Global Modals */}
        <PwaInstallPrompt />

        <ComingSoonModal
          isOpen={modalState.isOpen}
          onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
          title={modalState.title}
          moduleName={modalState.moduleName}
          description={modalState.description}
          stepNumber={modalState.stepNumber}
        />

        <QuickCalculatorModal
          isOpen={isCalculatorOpen}
          onClose={() => setIsCalculatorOpen(false)}
        />
        
        <CommandPalette 
          onNavigate={(route) => setActiveRoute(route)}
          onOpenCalculator={() => setIsCalculatorOpen(true)}
        />

        {toastMessage && (
          <Toast
            toast={toastMessage}
            onClose={() => setToastMessage(null)}
          />
        )}
      </DashboardLayout>
    );
  }

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StudentProvider>
          <MainAppShell />
        </StudentProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
