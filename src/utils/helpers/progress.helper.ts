/**
 * Pure maths for the daily loop (level, streak, stat decay). No imports on purpose, so
 * `node scripts/progress.helper.selfcheck.ts` can exercise it without a bundler.
 */

type Stats = { happiness: number; hunger: number; energy: number; coins: number };
type Streak = { lastDay: string; count: number };

/** Total XP needed to reach `level`: 0, 50, 200, 450... Quadratic so early levels come fast. */
export const xpForLevel = (level: number) => 50 * (level - 1) ** 2;

export const levelFromXp = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;

/** 0..1 progress from the current level to the next. */
export const levelProgress = (xp: number) => {
  const level = levelFromXp(xp);
  const from = xpForLevel(level);
  return (xp - from) / (xpForLevel(level + 1) - from);
};

/** Local calendar day as YYYY-MM-DD for any date. */
export const toLocalDay = (date: Date) =>
  `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;

/** Day before `day` (YYYY-MM-DD), DST-safe because it goes through local noon. */
export const previousDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return toLocalDay(new Date(y, m - 1, d - 1, 12));
};

/** Next check-in streak, or null when today is already checked in. A missed day resets to 1. */
export const nextStreak = (streak: Streak, today: string): Streak | null => {
  if (streak.lastDay === today) return null;
  return { lastDay: today, count: streak.lastDay === previousDay(today) ? streak.count + 1 : 1 };
};

/** Real-time stat drain is applied in whole ticks so stats stay integers. */
export const DECAY_TICK_MS = 15 * 60 * 1000;
/** Decay never pushes a stat below this: a neglected pet looks sad, it does not "die". */
export const DECAY_FLOOR = 10;

/** Per tick: -1 hunger, -1 happiness (4/h each); energy -1 awake, +3 asleep. */
export const decayStats = (stats: Stats, ticks: number, sleeping: boolean): Stats => {
  const drain = (value: number) => (value <= DECAY_FLOOR ? value : Math.max(DECAY_FLOOR, value - ticks));
  return {
    ...stats,
    hunger: drain(stats.hunger),
    happiness: drain(stats.happiness),
    energy: sleeping ? Math.min(100, stats.energy + ticks * 3) : drain(stats.energy),
  };
};
