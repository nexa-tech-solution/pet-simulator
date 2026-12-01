export type TrackedAction = 'feed' | 'play' | 'chat' | 'pet' | 'sleep' | 'focus' | 'spin';

export const XP_PER_ACTION: Record<TrackedAction, number> = {
  feed: 5,
  play: 15,
  chat: 5,
  pet: 1,
  sleep: 5,
  focus: 30,
  spin: 2,
};

export type QuestType = { id: string; action: TrackedAction; target: number; reward: number; title: string };

/** Same three every day: they walk the user through the app's core actions. */
export const DAILY_QUESTS: QuestType[] = [
  { id: 'feed-2', action: 'feed', target: 2, reward: 30, title: 'Feed your pet 2 times' },
  { id: 'play-1', action: 'play', target: 1, reward: 40, title: 'Win a mini game' },
  { id: 'pet-5', action: 'pet', target: 5, reward: 20, title: 'Pet your buddy 5 times' },
  { id: 'chat-1', action: 'chat', target: 1, reward: 30, title: 'Have a chat' },
];

/** Coins for day 1..7 of a check-in streak; day 8 starts the cycle again. */
export const STREAK_REWARDS = [20, 30, 40, 50, 60, 80, 150];

/** Wheel slices. `weight` is relative odds; the big prizes are rare on purpose. */
export const WHEEL_SLICES = [
  { coins: 10, weight: 30, color: '#fda4af' },
  { coins: 20, weight: 25, color: '#fcd34d' },
  { coins: 30, weight: 18, color: '#86efac' },
  { coins: 50, weight: 13, color: '#93c5fd' },
  { coins: 80, weight: 9, color: '#c4b5fd' },
  { coins: 150, weight: 5, color: '#f9a8d4' },
];

export const FOCUS_OPTIONS = [
  { minutes: 15, reward: 25 },
  { minutes: 25, reward: 50 },
  { minutes: 45, reward: 100 },
];

/** Away this long (ms) and the pet greets you with a small gift. */
export const WELCOME_BACK_AFTER_MS = 2 * 60 * 60 * 1000;
export const WELCOME_BACK_MAX_COINS = 60;

/** Petting only raises happiness this often, so mashing the pet is not a free stat pump. */
export const PET_HAPPINESS_COOLDOWN_MS = 1500;

export type AchievementStatsType = {
  lifetime: Partial<Record<TrackedAction, number>>;
  bestStreak: number;
  level: number;
};

export type AchievementType = { id: string; title: string; description: string; reward: number; done: (s: AchievementStatsType) => boolean };

const count = (s: AchievementStatsType, action: TrackedAction) => s.lifetime[action] ?? 0;

export const ACHIEVEMENTS: AchievementType[] = [
  { id: 'feed-10', title: 'Little chef', description: 'Feed your pet 10 times', reward: 30, done: (s) => count(s, 'feed') >= 10 },
  { id: 'feed-100', title: 'Master chef', description: 'Feed your pet 100 times', reward: 150, done: (s) => count(s, 'feed') >= 100 },
  { id: 'play-10', title: 'Playmate', description: 'Win 10 mini games', reward: 50, done: (s) => count(s, 'play') >= 10 },
  { id: 'play-50', title: 'Game champion', description: 'Win 50 mini games', reward: 200, done: (s) => count(s, 'play') >= 50 },
  { id: 'pet-50', title: 'Cuddle buddy', description: 'Pet your buddy 50 times', reward: 40, done: (s) => count(s, 'pet') >= 50 },
  { id: 'chat-20', title: 'Best friends', description: 'Chat 20 times', reward: 60, done: (s) => count(s, 'chat') >= 20 },
  { id: 'sleep-10', title: 'Sweet dreams', description: 'Tuck your pet in 10 times', reward: 30, done: (s) => count(s, 'sleep') >= 10 },
  { id: 'focus-1', title: 'In the zone', description: 'Finish a focus session', reward: 30, done: (s) => count(s, 'focus') >= 1 },
  { id: 'focus-10', title: 'Deep worker', description: 'Finish 10 focus sessions', reward: 150, done: (s) => count(s, 'focus') >= 10 },
  { id: 'streak-3', title: 'Coming back', description: 'Check in 3 days in a row', reward: 40, done: (s) => s.bestStreak >= 3 },
  { id: 'streak-7', title: 'Loyal friend', description: 'Check in 7 days in a row', reward: 100, done: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', title: 'Soulmates', description: 'Check in 30 days in a row', reward: 500, done: (s) => s.bestStreak >= 30 },
  { id: 'level-5', title: 'Growing up', description: 'Reach level 5', reward: 80, done: (s) => s.level >= 5 },
  { id: 'level-10', title: 'All grown up', description: 'Reach level 10', reward: 200, done: (s) => s.level >= 10 },
];
