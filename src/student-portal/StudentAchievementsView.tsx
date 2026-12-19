/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy, Star, Zap, Lock, ChevronRight, Filter,
  Crown, Flame, BookOpen, Award, Calendar, Sparkles,
} from 'lucide-react';
import {
  getStudentAchievements,
  ALL_BADGES,
  getBadgeById,
  BadgeDefinition,
  BadgeCategory,
  BadgeRarity,
  StudentAchievements,
  EarnedBadge,
} from '../achievements/achievementService';
import { useCelebration } from '../context/CelebrationContext';

/* ─── Rarity config ───────────────────────────────────────────────────────── */
const RARITY_CONFIG: Record<BadgeRarity, { label: string; ring: string; glow: string }> = {
  common:    { label: 'Common',    ring: 'ring-slate-300 dark:ring-slate-600',  glow: '' },
  rare:      { label: 'Rare',      ring: 'ring-blue-400 dark:ring-blue-500',    glow: 'shadow-blue-400/40' },
  epic:      { label: 'Epic',      ring: 'ring-violet-500 dark:ring-violet-400', glow: 'shadow-violet-400/50' },
  legendary: { label: 'Legendary', ring: 'ring-amber-400 dark:ring-amber-300',  glow: 'shadow-amber-400/60' },
};

const CATEGORY_ICONS: Record<BadgeCategory, React.ElementType> = {
  exam:       Star,
  homework:   BookOpen,
  attendance: Calendar,
  streak:     Flame,
  milestone:  Award,
  special:    Sparkles,
};

/* ─── Badge Card ──────────────────────────────────────────────────────────── */
function BadgeCard({
  badge,
  earned,
  earnedAt,
  onCelebrate,
}: {
  badge: BadgeDefinition;
  earned: boolean;
  earnedAt?: string;
  onCelebrate?: () => void;
}) {
  const rc = RARITY_CONFIG[badge.rarity];
  const CategoryIcon = CATEGORY_ICONS[badge.category];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={earned ? { scale: 1.04, y: -2 } : {}}
      whileTap={earned ? { scale: 0.96 } : {}}
      onClick={earned ? onCelebrate : undefined}
      className={`relative rounded-2xl border p-4 flex flex-col items-center gap-3 text-center transition-all select-none ${
        earned
          ? `cursor-pointer bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/60 ring-2 ${rc.ring} shadow-lg ${rc.glow}`
          : 'bg-slate-50/80 dark:bg-slate-900/30 border-slate-200/50 dark:border-slate-800/50 opacity-50 cursor-default'
      }`}
    >
      {/* Rarity glow blob */}
      {earned && badge.rarity !== 'common' && (
        <div
          className="absolute inset-0 rounded-2xl opacity-10 blur-md"
          style={{ background: `radial-gradient(circle at 50% 30%, ${badge.glowColor}, transparent 70%)` }}
        />
      )}

      {/* Legendary shimmer */}
      {earned && badge.rarity === 'legendary' && (
        <motion.div
          className="absolute inset-0 rounded-2xl overflow-hidden"
          animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          style={{
            background: 'linear-gradient(270deg, transparent 0%, rgba(255,215,0,0.08) 50%, transparent 100%)',
            backgroundSize: '200% 200%',
          }}
        />
      )}

      {/* Badge emoji / icon */}
      <div className="relative z-10">
        {earned ? (
          <div
            className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${badge.color} flex items-center justify-center text-3xl shadow-md`}
            style={{ boxShadow: earned ? `0 6px 24px ${badge.glowColor}55` : 'none' }}
          >
            {badge.emoji}
          </div>
        ) : (
          <div className="w-14 h-14 rounded-2xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
            <Lock className="w-6 h-6 text-slate-400 dark:text-slate-500" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="relative z-10 space-y-1">
        <div className="flex items-center justify-center gap-1.5">
          <CategoryIcon className="w-3 h-3 text-slate-400" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-tight">{badge.name}</p>
        </div>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">{badge.description}</p>
      </div>

      {/* Footer */}
      <div className="relative z-10 flex items-center gap-2 mt-auto">
        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
          badge.rarity === 'legendary' ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300' :
          badge.rarity === 'epic'      ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300' :
          badge.rarity === 'rare'      ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300' :
                                         'bg-slate-100 dark:bg-slate-800 text-slate-500'
        }`}>
          {rc.label}
        </span>
        <span className="text-[9px] text-amber-600 dark:text-amber-400 font-bold">+{badge.xp} XP</span>
      </div>

      {earned && earnedAt && (
        <p className="relative z-10 text-[9px] text-slate-400 -mt-1">
          {new Date(earnedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
        </p>
      )}
    </motion.div>
  );
}

/* ─── Level XP Bar ────────────────────────────────────────────────────────── */
function LevelBar({ achievements }: { achievements: StudentAchievements }) {
  const { level, levelTitle, totalXP, nextLevelXP, progressToNext, earned } = achievements;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-violet-200/60 dark:border-violet-800/40 bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/30 dark:to-indigo-950/30 p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Crown className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-xs text-violet-500/70 dark:text-violet-400/70 font-semibold uppercase tracking-wider">Level {level}</p>
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">{levelTitle}</h3>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-violet-600 dark:text-violet-400">{totalXP} <span className="text-sm font-semibold text-violet-400">XP</span></div>
          <p className="text-xs text-slate-400">{earned.length} badges earned</p>
        </div>
      </div>

      {/* XP progress bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-slate-500">
          <span>Progress to Level {level + 1}</span>
          <span>{progressToNext}% · {nextLevelXP - totalXP} XP to go</span>
        </div>
        <div className="h-3 rounded-full bg-violet-100 dark:bg-violet-900/40 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressToNext}%` }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 animate-pulse" />
          </motion.div>
        </div>
      </div>

      {/* Recent badges strip */}
      {earned.length > 0 && (
        <div className="flex items-center gap-1.5 mt-3 flex-wrap">
          <span className="text-xs text-slate-400 mr-1">Recent:</span>
          {earned.slice(-5).reverse().map((e: EarnedBadge) => {
            const def = getBadgeById(e.badgeId);
            if (!def) return null;
            return (
              <span
                key={e.badgeId}
                title={def.name}
                className={`w-7 h-7 rounded-lg bg-gradient-to-br ${def.color} flex items-center justify-center text-base shadow-sm cursor-help`}
              >
                {def.emoji}
              </span>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
interface StudentAchievementsViewProps {
  studentId: string;
}

export const StudentAchievementsView: React.FC<StudentAchievementsViewProps> = ({ studentId }) => {
  const [achievements, setAchievements] = useState<StudentAchievements | null>(null);
  const [filterCategory, setFilterCategory] = useState<BadgeCategory | 'all'>('all');
  const [filterRarity, setFilterRarity] = useState<BadgeRarity | 'all'>('all');
  const [showUnlocked, setShowUnlocked] = useState<'all' | 'earned' | 'locked'>('all');
  const { triggerReward } = useCelebration();

  useEffect(() => {
    if (studentId) {
      const ach = getStudentAchievements(studentId);
      setAchievements(ach);
    }
  }, [studentId]);

  const earnedSet = useMemo(
    () => new Set(achievements?.earned.map((e: EarnedBadge) => e.badgeId) ?? []),
    [achievements]
  );

  const earnedAtMap = useMemo(() => {
    const map = new Map<string, string>();
    achievements?.earned.forEach((e: EarnedBadge) => map.set(e.badgeId, e.earnedAt));
    return map;
  }, [achievements]);

  const filteredBadges = useMemo(() => {
    return ALL_BADGES.filter((badge: BadgeDefinition) => {
      if (filterCategory !== 'all' && badge.category !== filterCategory) return false;
      if (filterRarity !== 'all' && badge.rarity !== filterRarity) return false;
      if (showUnlocked === 'earned' && !earnedSet.has(badge.id)) return false;
      if (showUnlocked === 'locked' && earnedSet.has(badge.id)) return false;
      return true;
    }).sort((a: BadgeDefinition, b: BadgeDefinition) => {
      // Earned first, then by rarity value
      const aEarned = earnedSet.has(a.id) ? 0 : 1;
      const bEarned = earnedSet.has(b.id) ? 0 : 1;
      if (aEarned !== bEarned) return aEarned - bEarned;
      const rarityOrder = { legendary: 0, epic: 1, rare: 2, common: 3 };
      return rarityOrder[a.rarity] - rarityOrder[b.rarity];
    });
  }, [filterCategory, filterRarity, showUnlocked, earnedSet]);

  const stats = useMemo(() => ({
    total: ALL_BADGES.length,
    earned: earnedSet.size,
    legendary: ALL_BADGES.filter((b: BadgeDefinition) => b.rarity === 'legendary' && earnedSet.has(b.id)).length,
    epic: ALL_BADGES.filter((b: BadgeDefinition) => b.rarity === 'epic' && earnedSet.has(b.id)).length,
  }), [earnedSet]);

  if (!achievements) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80">
            Achievements
          </span>
          <span className="text-xs text-slate-400">{stats.earned}/{stats.total} badges</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          My Achievements & Badges
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Complete goals to unlock badges and level up</p>
      </div>

      {/* Level Bar */}
      <LevelBar achievements={achievements} />

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Earned', value: stats.earned, icon: Award, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
          { label: 'Total', value: stats.total, icon: Trophy, color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-50 dark:bg-slate-800/60' },
          { label: 'Legendary', value: stats.legendary, icon: Crown, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
          { label: 'Epic', value: stats.epic, icon: Zap, color: 'text-violet-700 dark:text-violet-300', bg: 'bg-violet-50 dark:bg-violet-950/40' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className={`rounded-xl ${bg} border border-slate-200/60 dark:border-slate-700/40 p-3 text-center`}>
            <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
            <p className="text-lg font-black text-slate-800 dark:text-slate-100">{value}</p>
            <p className="text-[10px] text-slate-500 font-medium">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {/* Category filter */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
          {(['all', 'exam', 'homework', 'attendance', 'streak', 'milestone', 'special'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition-all ${
                filterCategory === cat
                  ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {cat === 'all' ? '🎯 All' : cat}
            </button>
          ))}
        </div>

        {/* Rarity filter */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
          {(['all', 'common', 'rare', 'epic', 'legendary'] as const).map(r => (
            <button
              key={r}
              onClick={() => setFilterRarity(r)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition-all ${
                filterRarity === r
                  ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Earned / Locked */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 ml-auto">
          {(['all', 'earned', 'locked'] as const).map(v => (
            <button
              key={v}
              onClick={() => setShowUnlocked(v)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize transition-all ${
                showUnlocked === v
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {v === 'all' ? 'All' : v === 'earned' ? '🏅 Earned' : '🔒 Locked'}
            </button>
          ))}
        </div>
      </div>

      {/* Badge Grid */}
      <AnimatePresence mode="popLayout">
        {filteredBadges.length > 0 ? (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
          >
            {filteredBadges.map((badge: BadgeDefinition) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                earned={earnedSet.has(badge.id)}
                earnedAt={earnedAtMap.get(badge.id)}
                onCelebrate={() => triggerReward(`${badge.emoji} ${badge.name} Unlocked!`)}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 py-16 text-center text-slate-400"
          >
            <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">No badges in this filter</p>
            <p className="text-xs opacity-70 mt-1">Try clearing filters to see all badges</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
