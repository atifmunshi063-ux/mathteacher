/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  TeacherProfile,
  StatItem,
  ScheduledClass,
  UpcomingExam,
  ImportantDate,
  SyllabusTopic,
  ActivityItem,
  QuickActionItem,
  MathFormula,
  MathConstant,
  PerformanceDataPoint,
  NavItem
} from '../types';

export const CURRENT_TEACHER: TeacherProfile = {
  id: 'teacher_math_01',
  name: 'Mathematics Teacher',
  email: 'math.faculty@school.edu',
  designation: 'Senior Faculty',
  department: 'Department of Pure & Applied Mathematics',
  institution: 'Department of Mathematics',
  avatarInitials: 'MT',
};

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    category: 'Overview',
    iconName: 'LayoutDashboard',
    description: 'Teacher command center, upcoming classes & quick reminders',
  },
  {
    id: 'classes',
    label: 'Batches',
    category: 'Teaching',
    iconName: 'GraduationCap',
    badge: 'Batches',
    badgeColor: 'indigo',
    description: 'Student batches, roster & integrated weekly timetable',
  },
  {
    id: 'attendance',
    label: 'Attendance',
    category: 'Teaching',
    iconName: 'UserCheck',
    badge: 'Today',
    badgeColor: 'emerald',
    description: 'Daily roll call, monthly percentage & absent alerts',
  },
  {
    id: 'homework',
    label: 'Homework',
    category: 'Teaching',
    iconName: 'BookOpen',
    badge: 'Active',
    badgeColor: 'amber',
    description: 'Homework problem sets & worksheets',
  },
  {
    id: 'marks',
    label: 'Exam Centre & Marks',
    category: 'Teaching',
    iconName: 'TrendingUp',
    description: 'Exam centre, live anti-cheat monitoring & mark entry',
  },
  {
    id: 'fees',
    label: 'Fees',
    category: 'Management',
    iconName: 'Receipt',
    description: 'Tuition fees, payment history & pending dues',
  },
  {
    id: 'notices',
    label: 'Notices & Broadcast',
    category: 'Management',
    iconName: 'Bell',
    description: 'Send notices globally, to specific batches, or individual students',
  },
  {
    id: 'doubts',
    label: 'Doubts',
    category: 'Teaching',
    iconName: 'HelpCircle',
    badge: 'Active',
    badgeColor: 'rose',
    description: 'Student doubts, photo queries & solution discussion',
  },
  {
    id: 'resources',
    label: 'Resources',
    category: 'Management',
    iconName: 'FolderArchive',
    badge: 'Materials',
    badgeColor: 'indigo',
    description: 'Study materials, worksheets, formula sheets & reference notes',
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    category: 'Insights',
    iconName: 'TrendingUp',
    description: 'Batch attendance trends, test distributions & fee analytics',
  },
  {
    id: 'achievements',
    label: 'Achievements',
    category: 'Insights',
    iconName: 'Trophy',
    badge: 'Badges',
    badgeColor: 'amber',
    description: 'Student badge leaderboard, XP levels & achievement stats',
  },
];


export const DASHBOARD_STATS: StatItem[] = [
  {
    id: 'stat_students',
    key: 'students',
    title: 'Total Students',
    value: 0,
    label: 'Total Students',
    subtext: '0 active • 0 archived',
    change: '0 this term',
    changeType: 'neutral',
    mathSymbol: '∑',
  },
  {
    id: 'stat_classes',
    key: 'classes',
    title: 'Classes Today',
    value: 0,
    label: 'Classes Today',
    subtext: 'No sessions scheduled',
    change: '0 completed',
    changeType: 'neutral',
    mathSymbol: 'Δ',
  },
  {
    id: 'stat_attendance',
    key: 'attendance',
    title: 'Attendance',
    value: '0%',
    label: 'This Month',
    subtext: 'No attendance recorded',
    change: '0% recorded',
    changeType: 'neutral',
    mathSymbol: 'θ',
  },
  {
    id: 'stat_homework',
    key: 'homework',
    title: 'Homework',
    value: 0,
    label: 'Pending Review',
    subtext: '0 due soon • 0 to review',
    change: '0 active',
    changeType: 'neutral',
    mathSymbol: '∫',
  },
  {
    id: 'stat_exams',
    key: 'exams',
    title: 'Exams',
    value: 0,
    label: 'Upcoming',
    subtext: '0 scheduled',
    change: 'None active',
    changeType: 'neutral',
    mathSymbol: '√',
  },
  {
    id: 'stat_syllabus',
    key: 'syllabus',
    title: 'Syllabus',
    value: '0%',
    label: 'Overall Progress',
    subtext: 'No units added',
    change: '0% completed',
    changeType: 'neutral',
    mathSymbol: 'f(x)',
  },
];

export const TODAY_SCHEDULE: ScheduledClass[] = [];

export const UPCOMING_EXAMS: UpcomingExam[] = [];

export const IMPORTANT_DATES: ImportantDate[] = [];

export const SYLLABUS_PROGRESS: SyllabusTopic[] = [];

export const RECENT_ACTIVITIES: ActivityItem[] = [];

export const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: 'action_broadcast_notice',
    label: 'Broadcast Notice',
    iconName: 'Bell',
    description: 'Send circulars, urgent announcements & reminders to all batches',
    stepName: 'Notices & Broadcast',
    colorScheme: 'amber',
  },
  {
    id: 'action_focus_mode',
    label: 'Focus Mode',
    iconName: 'Focus',
    description: 'Launch distraction-free study timer',
    stepName: 'Focus Mode',
    colorScheme: 'purple',
  },
  {
    id: 'action_assign_homework',
    label: 'Assign Homework',
    iconName: 'BookOpen',
    description: 'Create mathematical homework, problem sets, and set deadlines',
    stepName: 'Step 10: Homework & Assignment System',
    colorScheme: 'indigo',
  },
  {
    id: 'action_add_student',
    label: 'Add Student',
    iconName: 'UserPlus',
    description: 'Register a student with roll number and assigned grade section',
    stepName: 'Step 2: Student Management',
    colorScheme: 'indigo',
  },
  {
    id: 'action_create_class',
    label: 'Create Class',
    iconName: 'PlusSquare',
    description: 'Schedule a new lecture period, room assignment & subject topic',
    stepName: 'Step 3: Class Timetable Module',
    colorScheme: 'blue',
  },
  {
    id: 'action_mark_attendance',
    label: 'Mark Attendance',
    iconName: 'CheckSquare',
    description: 'Launch rapid roll-call grid for currently active session',
    stepName: 'Step 4: Attendance Tracking',
    colorScheme: 'emerald',
  },
  {
    id: 'action_add_question',
    label: 'Add Question',
    iconName: 'HelpCircle',
    description: 'Insert new question with difficulty tag and solution steps',
    stepName: 'Step 5: Question Bank System',
    colorScheme: 'purple',
  },
  {
    id: 'action_create_exam',
    label: 'Create Exam',
    iconName: 'FileCheck',
    description: 'Draft unit test paper, define mark scheme and schedule date',
    stepName: 'Step 6: Exam & Assessment Module',
    colorScheme: 'amber',
  },
  {
    id: 'action_add_note',
    label: 'Add Note',
    iconName: 'FileEdit',
    description: 'Create lesson draft, blackboard reminders & pedagogical notes',
    stepName: 'Step 7: Teacher Notes Workspace',
    colorScheme: 'teal',
  },
  {
    id: 'action_upload_doc',
    label: 'Upload Document',
    iconName: 'UploadCloud',
    description: 'Store PDF worksheets, formula charts & past papers',
    stepName: 'Step 8: Document Repository',
    colorScheme: 'cyan',
  },
  {
    id: 'action_open_calculator',
    label: 'Open Calculator',
    iconName: 'Calculator',
    description: 'Launch scientific arithmetic & polynomial root workspace',
    stepName: 'Interactive Math Tool',
    colorScheme: 'rose',
  },
];

export const FORMULA_OF_THE_DAY: MathFormula = {
  id: 'formula_binomial',
  name: 'Binomial Expansion Square',
  latex: '(a + b)² = a² + 2ab + b²',
  context: 'Fundamental algebraic identity used across polynomial simplification and geometry.',
  category: 'Algebra',
};

export const MATH_CONSTANTS: MathConstant[] = [
  {
    symbol: 'π',
    name: 'Archimedes Constant (Pi)',
    value: '3.1415926535',
    description: 'Ratio of circumference to diameter',
  },
  {
    symbol: 'e',
    name: "Euler's Number",
    value: '2.7182818284',
    description: 'Base of natural logarithm & compound growth',
  },
  {
    symbol: 'φ',
    name: 'Golden Ratio (Phi)',
    value: '1.6180339887',
    description: 'Proportional geometric harmony',
  },
];

export const WEEKLY_PERFORMANCE_DATA: PerformanceDataPoint[] = [];
