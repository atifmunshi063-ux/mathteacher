/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getAllResultLedgers, getStudentReportCard } from '../results/resultService';
import { getAllStudents } from '../students/service';
import {
  getStudentAttendanceSummary,
  getAttendanceRecordsByStudent,
  getAllAttendanceSessions,
} from '../attendance/attendanceService';
import { assignmentsStore } from '../homework/assignmentService';

/* ─────────────────────────────── Types ──────────────────────────────────── */

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type BadgeCategory =
  | 'exam'
  | 'homework'
  | 'attendance'
  | 'streak'
  | 'milestone'
  | 'special';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  emoji: string;
  rarity: BadgeRarity;
  category: BadgeCategory;
  color: string;       // tailwind gradient classes
  glowColor: string;  // box-shadow color
  xp: number;
}

export interface EarnedBadge {
  badgeId: string;
  earnedAt: string; // ISO string
  studentId: string;
}

export interface StudentAchievements {
  studentId: string;
  earned: EarnedBadge[];
  totalXP: number;
  level: number;
  levelTitle: string;
  nextLevelXP: number;
  progressToNext: number; // 0-100%
}

/* ─────────────────────────── Badge Definitions ───────────────────────────── */

export const ALL_BADGES: BadgeDefinition[] = [
  // ── Exam badges ──
  {
    id: 'first_exam',
    name: 'First Step',
    description: 'Appeared in your first exam',
    emoji: '🎯',
    rarity: 'common',
    category: 'exam',
    color: 'from-blue-400 to-indigo-500',
    glowColor: '#6366f1',
    xp: 50,
  },
  {
    id: 'score_90_plus',
    name: 'Excellence Award',
    description: 'Scored 90% or above in any exam',
    emoji: '🌟',
    rarity: 'epic',
    category: 'exam',
    color: 'from-amber-400 to-orange-500',
    glowColor: '#f59e0b',
    xp: 200,
  },
  {
    id: 'score_75_plus',
    name: 'High Achiever',
    description: 'Scored 75% or above in any exam',
    emoji: '⭐',
    rarity: 'rare',
    category: 'exam',
    color: 'from-yellow-400 to-amber-500',
    glowColor: '#eab308',
    xp: 100,
  },
  {
    id: 'consistent_performer',
    name: 'Consistent Star',
    description: 'Averaged above 70% across 3+ exams',
    emoji: '📈',
    rarity: 'rare',
    category: 'exam',
    color: 'from-emerald-400 to-teal-500',
    glowColor: '#10b981',
    xp: 150,
  },
  {
    id: 'perfect_score',
    name: 'Perfect 100!',
    description: 'Scored full marks in an exam',
    emoji: '💯',
    rarity: 'legendary',
    category: 'exam',
    color: 'from-rose-400 via-pink-500 to-purple-600',
    glowColor: '#ec4899',
    xp: 500,
  },
  {
    id: 'top_ranker',
    name: 'Top Ranker',
    description: 'Ranked #1 in a class exam',
    emoji: '🏆',
    rarity: 'epic',
    category: 'exam',
    color: 'from-yellow-300 to-yellow-500',
    glowColor: '#fbbf24',
    xp: 300,
  },
  {
    id: 'comeback_kid',
    name: 'Comeback Kid',
    description: 'Improved score by 20%+ from previous exam',
    emoji: '🚀',
    rarity: 'rare',
    category: 'exam',
    color: 'from-violet-400 to-purple-600',
    glowColor: '#8b5cf6',
    xp: 150,
  },

  // ── Homework badges ──
  {
    id: 'first_homework',
    name: 'Homework Hero',
    description: 'Submitted your first homework',
    emoji: '📝',
    rarity: 'common',
    category: 'homework',
    color: 'from-sky-400 to-blue-500',
    glowColor: '#0ea5e9',
    xp: 30,
  },
  {
    id: 'homework_10',
    name: 'Diligent Student',
    description: 'Completed 10 homework assignments',
    emoji: '📚',
    rarity: 'rare',
    category: 'homework',
    color: 'from-indigo-400 to-violet-500',
    glowColor: '#6366f1',
    xp: 120,
  },
  {
    id: 'homework_25',
    name: 'Study Champion',
    description: 'Completed 25 homework assignments',
    emoji: '🎖️',
    rarity: 'epic',
    category: 'homework',
    color: 'from-pink-400 to-rose-500',
    glowColor: '#f43f5e',
    xp: 250,
  },
  {
    id: 'homework_on_time',
    name: 'Never Late',
    description: 'Submitted 5 homeworks before the deadline',
    emoji: '⏰',
    rarity: 'rare',
    category: 'homework',
    color: 'from-teal-400 to-emerald-500',
    glowColor: '#14b8a6',
    xp: 100,
  },

  // ── Attendance badges ──
  {
    id: 'attendance_100',
    name: 'Perfect Attendance',
    description: '100% attendance in a month',
    emoji: '✅',
    rarity: 'epic',
    category: 'attendance',
    color: 'from-green-400 to-emerald-600',
    glowColor: '#22c55e',
    xp: 200,
  },
  {
    id: 'attendance_90_plus',
    name: 'Attendance Champion',
    description: 'Maintained 90%+ overall attendance',
    emoji: '🏅',
    rarity: 'rare',
    category: 'attendance',
    color: 'from-lime-400 to-green-500',
    glowColor: '#84cc16',
    xp: 130,
  },
  {
    id: 'attendance_75_plus',
    name: 'Steady Learner',
    description: 'Maintained 75%+ overall attendance',
    emoji: '📅',
    rarity: 'common',
    category: 'attendance',
    color: 'from-cyan-400 to-sky-500',
    glowColor: '#06b6d4',
    xp: 60,
  },

  // ── Streak badges ──
  {
    id: 'streak_7',
    name: '7-Day Streak',
    description: 'Active for 7 consecutive days',
    emoji: '🔥',
    rarity: 'common',
    category: 'streak',
    color: 'from-orange-400 to-red-500',
    glowColor: '#f97316',
    xp: 70,
  },
  {
    id: 'streak_14',
    name: '2-Week Streak',
    description: 'Active for 14 consecutive days',
    emoji: '🔥🔥',
    rarity: 'rare',
    category: 'streak',
    color: 'from-red-400 to-rose-600',
    glowColor: '#ef4444',
    xp: 140,
  },
  {
    id: 'streak_30',
    name: 'Monthly Legend',
    description: 'Active for 30 consecutive days',
    emoji: '🌋',
    rarity: 'legendary',
    category: 'streak',
    color: 'from-red-500 via-rose-600 to-pink-700',
    glowColor: '#e11d48',
    xp: 400,
  },

  // ── Milestone badges ──
  {
    id: 'joined',
    name: 'Welcome Aboard!',
    description: 'Joined the MEC learning platform',
    emoji: '🎉',
    rarity: 'common',
    category: 'milestone',
    color: 'from-slate-400 to-slate-600',
    glowColor: '#64748b',
    xp: 20,
  },
  {
    id: 'profile_complete',
    name: 'Identity Set',
    description: 'Completed your student profile',
    emoji: '👤',
    rarity: 'common',
    category: 'milestone',
    color: 'from-gray-400 to-slate-500',
    glowColor: '#6b7280',
    xp: 25,
  },
  {
    id: 'batch_joined',
    name: 'Team Player',
    description: 'Joined a class batch',
    emoji: '🤝',
    rarity: 'common',
    category: 'milestone',
    color: 'from-blue-300 to-indigo-400',
    glowColor: '#60a5fa',
    xp: 40,
  },

  // ── Special badges ──
  {
    id: 'math_wizard',
    name: 'Math Wizard',
    description: 'Scored 90%+ in 3 consecutive exams',
    emoji: '🧙',
    rarity: 'legendary',
    category: 'special',
    color: 'from-purple-500 via-violet-600 to-indigo-700',
    glowColor: '#7c3aed',
    xp: 600,
  },
  {
    id: 'all_rounder',
    name: 'All-Rounder',
    description: '75%+ attendance AND 75%+ exam average',
    emoji: '🌈',
    rarity: 'epic',
    category: 'special',
    color: 'from-pink-400 via-violet-500 to-indigo-600',
    glowColor: '#a855f7',
    xp: 350,
  },
];

/* ─────────────────────────── Badge lookup map ────────────────────────────── */
const BADGE_MAP = new Map(ALL_BADGES.map(b => [b.id, b]));
export const getBadgeById = (id: string): BadgeDefinition | undefined => BADGE_MAP.get(id);

/* ─────────────────────────── XP → Level mapping ─────────────────────────── */
const LEVEL_THRESHOLDS = [
  { level: 1, minXP: 0,    title: 'Beginner' },
  { level: 2, minXP: 100,  title: 'Learner' },
  { level: 3, minXP: 250,  title: 'Student' },
  { level: 4, minXP: 500,  title: 'Scholar' },
  { level: 5, minXP: 900,  title: 'Achiever' },
  { level: 6, minXP: 1400, title: 'Expert' },
  { level: 7, minXP: 2000, title: 'Master' },
  { level: 8, minXP: 2800, title: 'Champion' },
  { level: 9, minXP: 3800, title: 'Legend' },
  { level: 10, minXP: 5000, title: 'Math Wizard 🧙' },
];

function computeLevel(xp: number) {
  let currentLevel = LEVEL_THRESHOLDS[0];
  for (const t of LEVEL_THRESHOLDS) {
    if (xp >= t.minXP) currentLevel = t;
  }
  const idx = LEVEL_THRESHOLDS.indexOf(currentLevel);
  const next = LEVEL_THRESHOLDS[idx + 1];
  const nextXP = next ? next.minXP : currentLevel.minXP + 1000;
  const rangeXP = nextXP - currentLevel.minXP;
  const progressXP = xp - currentLevel.minXP;
  const progressPct = Math.min(100, Math.round((progressXP / rangeXP) * 100));
  return {
    level: currentLevel.level,
    levelTitle: currentLevel.title,
    nextLevelXP: nextXP,
    progressToNext: progressPct,
  };
}

/* ──────────────────────── localStorage persistence ──────────────────────── */
const STORAGE_KEY = 'mathteacher_achievements_v1';

function loadEarned(): Record<string, EarnedBadge[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveEarned(data: Record<string, EarnedBadge[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* noop */ }
}

/* ──────────────────────────── Core compute ─────────────────────────────── */

export function computeEarnedBadges(studentId: string): EarnedBadge[] {
  const existing = loadEarned();
  const alreadyEarned = new Set((existing[studentId] ?? []).map(e => e.badgeId));
  const newlyEarned: EarnedBadge[] = [];

  const earn = (badgeId: string) => {
    if (!alreadyEarned.has(badgeId)) {
      alreadyEarned.add(badgeId);
      newlyEarned.push({ badgeId, studentId, earnedAt: new Date().toISOString() });
    }
  };

  const students = getAllStudents();
  const student = students.find(s => s.id === studentId);
  if (!student) return existing[studentId] ?? [];

  // ── Milestone: joined & profile
  earn('joined');
  if (student.name && student.phone) earn('profile_complete');
  if (student.batchId) earn('batch_joined');

  // ── Attendance
  try {
    const summary = getStudentAttendanceSummary(studentId);
    const pct = summary.attendancePercentage;
    if (pct >= 75) earn('attendance_75_plus');
    if (pct >= 90) earn('attendance_90_plus');
    if (pct >= 100) earn('attendance_100');
  } catch { /* no data yet */ }

  // ── Exam / Results
  try {
    const reportCard = getStudentReportCard(studentId);
    if (reportCard && reportCard.examRecords.length > 0) {
      earn('first_exam');

      const recs = reportCard.examRecords;
      const pcts = recs.map(r => r.percentage);
      const maxPct = Math.max(...pcts);
      const avg = reportCard.overallAverage;

      if (maxPct >= 75) earn('score_75_plus');
      if (maxPct >= 90) earn('score_90_plus');
      if (maxPct >= 100) earn('perfect_score');
      if (avg >= 70 && recs.length >= 3) earn('consistent_performer');

      // Comeback: +20% improvement
      for (let i = 1; i < recs.length; i++) {
        const delta = recs[i].percentage - recs[i - 1].percentage;
        if (delta >= 20) { earn('comeback_kid'); break; }
      }

      // Top ranker (#1 rank)
      const allLedgers = getAllResultLedgers();
      const hasRank1 = allLedgers.some(l => {
        const sc = l.scores[studentId];
        return sc && sc.rank === 1;
      });
      if (hasRank1) earn('top_ranker');

      // Math Wizard: 90%+ in 3 consecutive exams
      let consec = 0;
      for (const r of recs) {
        if (r.percentage >= 90) { consec++; if (consec >= 3) { earn('math_wizard'); break; } }
        else consec = 0;
      }

      // All-Rounder: 75%+ attendance AND 75%+ exam avg
      try {
        const attSummary = getStudentAttendanceSummary(studentId);
        if (attSummary.attendancePercentage >= 75 && avg >= 75) earn('all_rounder');
      } catch { /* noop */ }
    }
  } catch { /* no results yet */ }

  // ── Homework
  try {
    const assignments = assignmentsStore.get();
    const submitted = assignments.filter(a => {
      const sub = a.studentSubmissions?.[studentId];
      return sub && (sub.status === 'Submitted' || sub.status === 'Checked');
    });
    if (submitted.length >= 1) earn('first_homework');
    if (submitted.length >= 10) earn('homework_10');
    if (submitted.length >= 25) earn('homework_25');

    // On-time submissions
    const onTime = submitted.filter(a => {
      const sub = a.studentSubmissions?.[studentId];
      if (!sub?.submittedDate || !a.dueDate) return false;
      return new Date(sub.submittedDate) <= new Date(a.dueDate);
    });
    if (onTime.length >= 5) earn('homework_on_time');
  } catch { /* no assignments yet */ }

  // ── Streak (based on attendance sessions)
  try {
    const allRecords = getAttendanceRecordsByStudent(studentId);
    const presentDates = allRecords
      .filter(r => r.status === 'present')
      .map(r => r.date)
      .sort();

    let maxStreak = 0, streak = 1;
    for (let i = 1; i < presentDates.length; i++) {
      const prev = new Date(presentDates[i - 1]);
      const curr = new Date(presentDates[i]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) { streak++; maxStreak = Math.max(maxStreak, streak); }
      else streak = 1;
    }
    if (presentDates.length > 0) maxStreak = Math.max(maxStreak, 1);

    if (maxStreak >= 7)  earn('streak_7');
    if (maxStreak >= 14) earn('streak_14');
    if (maxStreak >= 30) earn('streak_30');
  } catch { /* no sessions yet */ }

  // ── Merge & persist
  const allEarned = [
    ...(existing[studentId] ?? []),
    ...newlyEarned,
  ];
  existing[studentId] = allEarned;
  saveEarned(existing);
  return allEarned;
}

/* ─────────────────────── Public getStudentAchievements ─────────────────── */

export function getStudentAchievements(studentId: string): StudentAchievements {
  const earned = computeEarnedBadges(studentId);
  const totalXP = earned.reduce((sum, e) => {
    const def = getBadgeById(e.badgeId);
    return sum + (def?.xp ?? 0);
  }, 0);
  const { level, levelTitle, nextLevelXP, progressToNext } = computeLevel(totalXP);
  return { studentId, earned, totalXP, level, levelTitle, nextLevelXP, progressToNext };
}

/* ─────────────────────── Teacher: class-wide badge stats ───────────────── */

export interface ClassBadgeStat {
  badge: BadgeDefinition;
  earnedCount: number;
  studentNames: string[];
}

export function getClassBadgeStats(): ClassBadgeStat[] {
  const students = getAllStudents().filter(s => s.status === 'active');
  const countMap = new Map<string, string[]>();

  students.forEach(student => {
    try {
      const earned = computeEarnedBadges(student.id);
      earned.forEach(e => {
        const list = countMap.get(e.badgeId) ?? [];
        list.push(student.name);
        countMap.set(e.badgeId, list);
      });
    } catch { /* skip */ }
  });

  return ALL_BADGES.map(badge => ({
    badge,
    earnedCount: countMap.get(badge.id)?.length ?? 0,
    studentNames: countMap.get(badge.id) ?? [],
  })).sort((a, b) => b.earnedCount - a.earnedCount);
}

/* ─────────────────────── Top achievers ───────────────────────────────────── */

export interface TopAchiever {
  studentId: string;
  studentName: string;
  className: string;
  badgeCount: number;
  totalXP: number;
  level: number;
  levelTitle: string;
  topBadge?: BadgeDefinition;
}

export function getTopAchievers(limit = 10): TopAchiever[] {
  const students = getAllStudents().filter(s => s.status === 'active');
  return students
    .map(s => {
      try {
        const ach = getStudentAchievements(s.id);
        const topBadge = ach.earned
          .map(e => getBadgeById(e.badgeId))
          .filter(Boolean)
          .sort((a, b) => (b!.xp - a!.xp))[0];
        return {
          studentId: s.id,
          studentName: s.name,
          className: s.className,
          badgeCount: ach.earned.length,
          totalXP: ach.totalXP,
          level: ach.level,
          levelTitle: ach.levelTitle,
          topBadge,
        } as TopAchiever;
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b!.totalXP - a!.totalXP)
    .slice(0, limit) as TopAchiever[];
}
