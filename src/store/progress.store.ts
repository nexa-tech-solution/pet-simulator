'use client';

import { ACHIEVEMENTS, DAILY_QUESTS, STREAK_REWARDS, TrackedAction, XP_PER_ACTION } from '@/utils/constants/progress.constant';
import { getLocalDay } from '@/utils/helpers/ad-quota.helper';
import { levelFromXp, nextStreak } from '@/utils/helpers/progress.helper';
import { atom, Getter, Setter } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import { feedbacks, stats } from './pet.store';

export type ProgressType = {
  xp: number;
  lifetime: Partial<Record<TrackedAction, number>>;
  /** Today's counters; a stale `day` means "nothing done yet today". */
  daily: { day: string; counts: Partial<Record<TrackedAction, number>>; claimedQuests: string[] };
  streak: { lastDay: string; count: number };
  bestStreak: number;
  achievements: string[];
  lastSpinDay: string;
  /** End time (ms) of a running focus session, 0 when none. */
  focusEndAt: number;
  focusReward: number;
};

const emptyProgress: ProgressType = {
  xp: 0,
  lifetime: {},
  daily: { day: '', counts: {}, claimedQuests: [] },
  streak: { lastDay: '', count: 0 },
  bestStreak: 0,
  achievements: [],
  lastSpinDay: '',
  focusEndAt: 0,
  focusReward: 0,
};

/** getOnInit for the same reason as the ad quotas: a tap before hydration must not read defaults. */
export const progress = atomWithStorage<ProgressType>('progress', emptyProgress, undefined, { getOnInit: true });

/** Last time real-time decay was settled. 0 = never (first launch, nothing to drain). */
export const lastSeen = atomWithStorage<number>('lastSeen', 0, undefined, { getOnInit: true });

export const todayDaily = (p: ProgressType) => (p.daily.day === getLocalDay() ? p.daily : { day: getLocalDay(), counts: {}, claimedQuests: [] });

const toast = (set: Setter, text: string, color: string) =>
  set(feedbacks, (prev) => [...prev, { id: Date.now() + Math.random(), text, color, x: '25%', y: '20%' }]);

const addCoins = (set: Setter, coins: number) => set(stats, (prev) => ({ ...prev, coins: prev.coins + coins }));

/** Saves `next`, then pays out any level-up and newly met achievements. */
const commit = (get: Getter, set: Setter, next: ProgressType) => {
  const before = levelFromXp(get(progress).xp);
  const level = levelFromXp(next.xp);
  const unlocked = ACHIEVEMENTS.filter(
    (a) => !next.achievements.includes(a.id) && a.done({ lifetime: next.lifetime, bestStreak: next.bestStreak, level }),
  );

  set(progress, unlocked.length ? { ...next, achievements: [...next.achievements, ...unlocked.map((a) => a.id)] } : next);

  if (level > before) {
    addCoins(set, level * 20);
    toast(set, `⭐ Level ${level}! +${level * 20}`, '#eab308');
  }
  for (const a of unlocked) {
    addCoins(set, a.reward);
    toast(set, `🏅 ${a.title} +${a.reward}`, '#8b5cf6');
  }
};

/** Records one user action: XP, daily quest counter, lifetime counter. */
export const trackAction = atom(null, (get, set, action: TrackedAction) => {
  const prev = get(progress);
  const daily = todayDaily(prev);
  commit(get, set, {
    ...prev,
    xp: prev.xp + XP_PER_ACTION[action],
    lifetime: { ...prev.lifetime, [action]: (prev.lifetime[action] ?? 0) + 1 },
    daily: { ...daily, counts: { ...daily.counts, [action]: (daily.counts[action] ?? 0) + 1 } },
  });
});

export const claimQuest = atom(null, (get, set, questId: string) => {
  const prev = get(progress);
  const daily = todayDaily(prev);
  const quest = DAILY_QUESTS.find((q) => q.id === questId);
  if (!quest || daily.claimedQuests.includes(questId) || (daily.counts[quest.action] ?? 0) < quest.target) return;
  addCoins(set, quest.reward);
  commit(get, set, { ...prev, daily: { ...daily, claimedQuests: [...daily.claimedQuests, questId] } });
});

/** Returns the coins paid, or 0 if today is already checked in. */
export const checkIn = atom(null, (get, set) => {
  const prev = get(progress);
  const streak = nextStreak(prev.streak, getLocalDay());
  if (!streak) return 0;
  const coins = STREAK_REWARDS[(streak.count - 1) % STREAK_REWARDS.length];
  addCoins(set, coins);
  commit(get, set, { ...prev, streak, bestStreak: Math.max(prev.bestStreak, streak.count) });
  return coins;
});

export const claimSpin = atom(null, (get, set, coins: number) => {
  const prev = get(progress);
  if (prev.lastSpinDay === getLocalDay()) return;
  addCoins(set, coins);
  set(progress, { ...prev, lastSpinDay: getLocalDay() });
  set(trackAction, 'spin');
});

export const startFocus = atom(null, (get, set, { minutes, reward }: { minutes: number; reward: number }) => {
  set(progress, { ...get(progress), focusEndAt: Date.now() + minutes * 60_000, focusReward: reward });
});

export const cancelFocus = atom(null, (get, set) => set(progress, { ...get(progress), focusEndAt: 0, focusReward: 0 }));

/** Pays a finished focus session once. Safe to call from any tick. */
export const settleFocus = atom(null, (get, set) => {
  const prev = get(progress);
  if (!prev.focusEndAt || Date.now() < prev.focusEndAt) return;
  addCoins(set, prev.focusReward);
  toast(set, `🎯 Focus done! +${prev.focusReward}`, '#10b981');
  set(progress, { ...prev, focusEndAt: 0, focusReward: 0 });
  set(trackAction, 'focus');
});

/** True when the daily hub has something waiting: check-in, wheel, or a finished quest. */
export const hasClaimable = atom((get) => {
  const p = get(progress);
  const today = getLocalDay();
  const daily = todayDaily(p);
  return (
    p.streak.lastDay !== today ||
    p.lastSpinDay !== today ||
    DAILY_QUESTS.some((q) => !daily.claimedQuests.includes(q.id) && (daily.counts[q.action] ?? 0) >= q.target)
  );
});
