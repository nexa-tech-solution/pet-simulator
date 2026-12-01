// Run: node scripts/progress.helper.selfcheck.ts
import assert from 'node:assert/strict';
import { decayStats, levelFromXp, levelProgress, nextStreak, previousDay, xpForLevel } from '../src/utils/helpers/progress.helper.ts';

assert.equal(levelFromXp(0), 1);
assert.equal(levelFromXp(49), 1);
assert.equal(levelFromXp(50), 2);
assert.equal(levelFromXp(xpForLevel(7)), 7);
assert.equal(levelProgress(125), 0.5);

assert.equal(previousDay('2026-03-01'), '2026-02-28');
assert.equal(previousDay('2026-01-01'), '2025-12-31');

assert.equal(nextStreak({ lastDay: '2026-12-01', count: 3 }, '2026-12-01'), null);
assert.deepEqual(nextStreak({ lastDay: '2026-11-30', count: 3 }, '2026-12-01'), { lastDay: '2026-12-01', count: 4 });
assert.deepEqual(nextStreak({ lastDay: '2026-11-20', count: 9 }, '2026-12-01'), { lastDay: '2026-12-01', count: 1 });
assert.deepEqual(nextStreak({ lastDay: '', count: 0 }, '2026-12-01'), { lastDay: '2026-12-01', count: 1 });

const base = { happiness: 50, hunger: 12, energy: 95, coins: 7 };
assert.deepEqual(decayStats(base, 5, false), { happiness: 45, hunger: 10, energy: 90, coins: 7 });
assert.deepEqual(decayStats(base, 5, true), { happiness: 45, hunger: 10, energy: 100, coins: 7 });
// Already under the floor (fed low by gameplay) stays put rather than being raised.
assert.equal(decayStats({ ...base, hunger: 4 }, 3, false).hunger, 4);

console.log('progress.helper ok');
