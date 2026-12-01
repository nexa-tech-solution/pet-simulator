'use client';

import { isSleeping, stats } from '@/store/pet.store';
import { lastSeen, settleFocus } from '@/store/progress.store';
import { WELCOME_BACK_AFTER_MS, WELCOME_BACK_MAX_COINS } from '@/utils/constants/progress.constant';
import { DECAY_TICK_MS, decayStats } from '@/utils/helpers/progress.helper';
import { useAtom, useSetAtom, useStore } from 'jotai';
import { Gift, X } from 'lucide-react';
import { useEffect, useState } from 'react';

type WelcomeBackType = { hours: number; coins: number };

/**
 * Runs the real-time side of the daily loop while the home screen is open:
 * drains stats for time passed (including time the app was closed), pays out a finished
 * focus session, and greets the user with a small gift after a long absence.
 */
export const DailyLoopRunner = () => {
  const store = useStore();
  const setStats = useSetAtom(stats);
  const settle = useSetAtom(settleFocus);
  const [welcome, setWelcome] = useState<WelcomeBackType | null>(null);
  const [isSleepingAtom] = useAtom(isSleeping);

  useEffect(() => {
    // Reads through the store so the interval never sees a stale lastSeen.
    const applyElapsed = (isLaunch: boolean) => {
      const now = Date.now();
      const seen = store.get(lastSeen);
      if (!seen) {
        store.set(lastSeen, now);
        return;
      }
      const away = now - seen;
      const ticks = Math.floor(away / DECAY_TICK_MS);
      if (ticks > 0) {
        setStats((prev) => decayStats(prev, ticks, store.get(isSleeping)));
        // Advance by whole ticks only, so the remainder carries into the next settle.
        store.set(lastSeen, seen + ticks * DECAY_TICK_MS);
      }
      if (isLaunch && away >= WELCOME_BACK_AFTER_MS) {
        const hours = Math.floor(away / 3_600_000);
        setWelcome({ hours, coins: Math.min(WELCOME_BACK_MAX_COINS, hours * 5) });
      }
      settle();
    };

    applyElapsed(true);
    const timer = setInterval(() => applyElapsed(false), 30_000);
    const onVisible = () => document.visibilityState === 'visible' && applyElapsed(true);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [setStats, settle, store]);

  if (!welcome || isSleepingAtom) return null;

  const claim = () => {
    setStats((prev) => ({ ...prev, coins: prev.coins + welcome.coins }));
    setWelcome(null);
  };

  return (
    <div
      role='status'
      className='fixed left-1/2 top-[calc(var(--safe-area-top)+6.5rem)] md:left-[calc(50%+54px)] z-40 w-[min(92vw,360px)] -translate-x-1/2 animate-[fadeIn_0.4s]'
    >
      <div className='clay flex items-center gap-3 p-3.5'>
        <span className='flex h-11 w-11 shrink-0 -rotate-6 items-center justify-center rounded-2xl border border-line bg-amber-300 text-ink'>
          <Gift size={22} strokeWidth={2.5} />
        </span>
        <div className='min-w-0 flex-1'>
          <p className='font-display font-bold leading-tight'>Welcome back!</p>
          <p className='text-sm font-semibold opacity-75'>You were away {welcome.hours}h. I found a little gift for you.</p>
        </div>
        <button
          type='button'
          onClick={claim}
          className='clay-press cursor-pointer rounded-full border border-line bg-amber-300 px-3 py-1.5 font-display font-bold text-ink'
        >
          +{welcome.coins}
        </button>
        <button
          type='button'
          aria-label='Dismiss'
          onClick={() => setWelcome(null)}
          className='cursor-pointer rounded-full p-1 opacity-50 transition-opacity hover:opacity-100'
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
