/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Trophy, Crown, Star, Medal, Users, Zap,
  TrendingUp, Award, ChevronRight, Filter,
} from 'lucide-react';
import {
  getTopAchievers,
  getClassBadgeStats,
  ALL_BADGES,
  BadgeRarity,
  ClassBadgeStat,
  TopAchiever,
  getBadgeById,
} from '../../achievements/achievementService';

/* ─── Rarity badge pill ──────────────────────────────────────────────────── */
function RarityPill({ rarity }: { rarity: BadgeRarity }) {
  const cfg = {
    legendary: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
    epic:      'bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300',
    rare:      'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
    common:    'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
  }[rarity];
  return (
    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${cfg}`}>
      {rarity}
    </span>
  );
}

/* ─── Rank medal ─────────────────────────────────────────────────────────── */
function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-xl">🥇</span>;
  if (rank === 2) return <span className="text-xl">🥈</span>;
  if (rank === 3) return <span className="text-xl">🥉</span>;
  return <span className="text-sm font-bold text-slate-400">#{rank}</span>;
}

/* ─── Leaderboard Row ────────────────────────────────────────────────────── */
function LeaderRow({ achiever, rank }: { achiever: TopAchiever; rank: number }) {
  const isTop3 = rank <= 3;
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.04 }}
      className={`flex items-center gap-4 px-4 py-3 rounded-xl border transition-colors ${
        isTop3
          ? 'bg-gradient-to-r from-amber-50/60 to-yellow-50/40 dark:from-amber-950/20 dark:to-yellow-950/10 border-amber-200/60 dark:border-amber-800/40'
          : 'bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/40 hover:border-violet-300/50'
      }`}
    >
      <div className="w-8 flex justify-center flex-shrink-0">
        <RankBadge rank={rank} />
      </div>

      {/* Avatar */}
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
        rank === 1 ? 'bg-gradient-to-br from-amber-400 to-yellow-500 shadow-lg shadow-amber-400/30' :
        rank === 2 ? 'bg-gradient-to-br from-slate-400 to-slate-500' :
        rank === 3 ? 'bg-gradient-to-br from-orange-400 to-amber-500' :
                     'bg-gradient-to-br from-violet-400 to-indigo-500'
      }`}>
        {achiever.studentName.charAt(0).toUpperCase()}
      </div>

      {/* Name & class */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{achiever.studentName}</p>
        <p className="text-xs text-slate-400">{achiever.className} · Lv.{achiever.level} {achiever.levelTitle}</p>
      </div>

      {/* Top badge */}
      {achiever.topBadge && (
        <div
          title={achiever.topBadge.name}
          className={`w-8 h-8 rounded-xl bg-gradient-to-br ${achiever.topBadge.color} flex items-center justify-center text-lg flex-shrink-0 shadow-sm`}
        >
          {achiever.topBadge.emoji}
        </div>
      )}

      {/* Stats */}
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-black text-violet-600 dark:text-violet-400">{achiever.totalXP} XP</p>
        <p className="text-xs text-slate-400">{achiever.badgeCount} badges</p>
      </div>
    </motion.div>
  );
}

/* ─── Badge stat card ────────────────────────────────────────────────────── */
function BadgeStatCard({ stat }: { stat: ClassBadgeStat }) {
  const [showStudents, setShowStudents] = useState(false);
  const { badge, earnedCount, studentNames } = stat;

  return (
    <div className="bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 p-3 flex items-center gap-3">
      <div
        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${badge.color} flex items-center justify-center text-xl flex-shrink-0 shadow-sm`}
        title={badge.name}
      >
        {badge.emoji}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{badge.name}</p>
          <RarityPill rarity={badge.rarity} />
        </div>
        <p className="text-[10px] text-slate-400 truncate">{badge.description}</p>
        {earnedCount > 0 && (
          <button
            onClick={() => setShowStudents(s => !s)}
            className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold mt-0.5 hover:underline"
          >
            {earnedCount} student{earnedCount !== 1 ? 's' : ''} {showStudents ? '▲' : '▼'}
          </button>
        )}
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-lg font-black text-slate-700 dark:text-slate-200">{earnedCount}</p>
        <p className="text-[9px] text-slate-400">earned</p>
      </div>

      {showStudents && studentNames.length > 0 && (
        <div className="absolute mt-12 ml-10 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 z-20 max-w-[180px]">
          {studentNames.map(n => (
            <p key={n} className="text-xs text-slate-600 dark:text-slate-300 py-0.5 px-2">{n}</p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export const TeacherAchievementsView: React.FC = () => {
  const [topAchievers, setTopAchievers] = useState<TopAchiever[]>([]);
  const [badgeStats, setBadgeStats] = useState<ClassBadgeStat[]>([]);
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'badges'>('leaderboard');
  const [filterRarity, setFilterRarity] = useState<BadgeRarity | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Compute on next tick to avoid blocking render
    const timer = setTimeout(() => {
      setTopAchievers(getTopAchievers(20));
      setBadgeStats(getClassBadgeStats());
      setIsLoading(false);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const filteredBadgeStats = useMemo(() => {
    if (filterRarity === 'all') return badgeStats;
    return badgeStats.filter(s => s.badge.rarity === filterRarity);
  }, [badgeStats, filterRarity]);

  const summaryStats = useMemo(() => {
    const totalEarned = badgeStats.reduce((s, b) => s + b.earnedCount, 0);
    const legendaryCount = badgeStats.filter(b => b.badge.rarity === 'legendary').reduce((s, b) => s + b.earnedCount, 0);
    const topXP = topAchievers[0]?.totalXP ?? 0;
    return { totalEarned, legendaryCount, topXP, studentsWithBadge: topAchievers.filter(a => a.badgeCount > 0).length };
  }, [badgeStats, topAchievers]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80">
              Class Achievements
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Achievement Leaderboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">See which students are earning the most badges and XP</p>
        </div>

        {/* Tab toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-1">
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'leaderboard'
                ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Crown className="w-3.5 h-3.5" /> Leaderboard
          </button>
          <button
            onClick={() => setActiveTab('badges')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'badges'
                ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Badge Stats
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Badges Earned', value: summaryStats.totalEarned, icon: Award, color: '#6366f1' },
          { label: 'Legendary Unlocked', value: summaryStats.legendaryCount, icon: Crown, color: '#f59e0b' },
          { label: 'Active Achievers', value: summaryStats.studentsWithBadge, icon: Users, color: '#10b981' },
          { label: 'Top XP', value: summaryStats.topXP, icon: Zap, color: '#ec4899' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/60 p-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-slate-500 font-medium">{label}</span>
              <Icon className="w-3.5 h-3.5" style={{ color }} />
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{value}</p>
          </div>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Leaderboard Tab */}
      {!isLoading && activeTab === 'leaderboard' && (
        <div className="space-y-2">
          {topAchievers.length > 0 ? (
            topAchievers.map((a, i) => (
              <LeaderRow key={a.studentId} achiever={a} rank={i + 1} />
            ))
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-16 text-center text-slate-400">
              <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">No achievements yet</p>
              <p className="text-xs opacity-70 mt-1">Achievements are computed from exam results, homework, and attendance data.</p>
            </div>
          )}
        </div>
      )}

      {/* Badge Stats Tab */}
      {!isLoading && activeTab === 'badges' && (
        <div className="space-y-4">
          {/* Rarity filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-fit">
            {(['all', 'common', 'rare', 'epic', 'legendary'] as const).map(r => (
              <button
                key={r}
                onClick={() => setFilterRarity(r)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold capitalize transition-all ${
                  filterRarity === r
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredBadgeStats.map(stat => (
              <div key={stat.badge.id} className="relative">
                <BadgeStatCard stat={stat} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
