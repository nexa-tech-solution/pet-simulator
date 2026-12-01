'use client';

import { cancelFocus, progress, settleFocus, startFocus } from '@/store/progress.store';
import { FOCUS_OPTIONS } from '@/utils/constants/progress.constant';
import { useAtomValue, useSetAtom } from 'jotai';
import { BookOpen, Coins, Coffee, Moon, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

const format = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${`${Math.floor(total / 60)}`.padStart(2, '0')}:${`${total % 60}`.padStart(2, '0')}`;
};

const OPTION_STYLE = [
  { icon: Coffee, tint: 'bg-amber-200', label: 'Quick' },
  { icon: BookOpen, tint: 'bg-emerald-200', label: 'Classic' },
  { icon: Moon, tint: 'bg-violet-200', label: 'Deep' },
];

/** Pomodoro with the pet: the end time is persisted, so closing the app does not lose a session. */
export const FocusTab = () => {
  const p = useAtomValue(progress);
  const start = useSetAtom(startFocus);
  const cancel = useSetAtom(cancelFocus);
  const settle = useSetAtom(settleFocus);
  const [now, setNow] = useState(() => Date.now());
  const running = p.focusEndAt > 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      settle();
    }, 1000);
    return () => clearInterval(timer);
  }, [running, settle]);

  if (running) {
    const totalMs = (FOCUS_OPTIONS.find((o) => o.reward === p.focusReward)?.minutes ?? 25) * 60_000;
    const left = Math.max(0, p.focusEndAt - now);
    const done = 1 - left / totalMs;

    return (
      <section className='clay mx-auto flex max-w-xl flex-col items-center gap-5 p-6 md:p-10'>
        <div
          role='timer'
          aria-label={`${format(left)} left`}
          className='flex aspect-square w-full max-w-[260px] items-center justify-center rounded-full border-[3px] p-3'
          style={{ background: `conic-gradient(#34d399 ${done * 360}deg, #d1fae5 0deg)` }}
        >
          <div className='flex h-full w-full flex-col items-center justify-center rounded-full border-[3px] bg-wall text-ink'>
            <span className='font-display text-5xl font-bold tabular-nums'>{format(left)}</span>
            <span className='mt-1 flex items-center gap-1 font-display font-semibold text-emerald-700'>
              <Coins size={16} /> {p.focusReward}
            </span>
          </div>
        </div>
        <p className='max-w-xs text-center font-semibold opacity-80'>Your pet is studying with you. Put the phone down, you&apos;ve got this!</p>
        <button
          type='button'
          onClick={() => cancel()}
          className='clay-press cursor-pointer rounded-full border border-line bg-card px-5 py-2 font-display font-semibold text-ink'
        >
          Give up
        </button>
      </section>
    );
  }

  return (
    <div className='grid gap-5 md:grid-cols-[1fr_1.4fr]'>
      <section className='clay bg-emerald-100 p-5'>
        <span className='mb-3 flex h-12 w-12 rotate-3 items-center justify-center rounded-2xl border border-line bg-emerald-300 text-ink'>
          <Sparkles size={24} strokeWidth={2.5} />
        </span>
        <h2 className='font-display text-xl font-bold'>How it works</h2>
        <ol className='mt-2 list-inside list-decimal space-y-1 font-semibold opacity-80'>
          <li>Pick a session length.</li>
          <li>Leave the app and get your work done.</li>
          <li>Come back when the timer ends for coins and XP.</li>
        </ol>
      </section>

      <ul className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
        {FOCUS_OPTIONS.map((o, i) => {
          const { icon: Icon, tint, label } = OPTION_STYLE[i] ?? OPTION_STYLE[0];
          return (
            <li key={o.minutes}>
              <button
                type='button'
                onClick={() => start(o)}
                className='clay clay-press flex w-full cursor-pointer items-center gap-4 p-4 text-left sm:flex-col sm:items-start sm:gap-2'
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink ${tint}`}>
                  <Icon size={22} strokeWidth={2.5} />
                </span>
                <span className='flex-1'>
                  <span className='block text-sm font-bold opacity-60'>{label}</span>
                  <span className='block font-display text-3xl font-bold leading-none'>
                    {o.minutes}
                    <span className='ml-1 text-base'>min</span>
                  </span>
                </span>
                <span className='flex items-center gap-1 rounded-full border border-line bg-amber-300 px-2.5 py-0.5 font-display text-sm font-bold text-ink'>
                  <Coins size={14} /> {o.reward}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
