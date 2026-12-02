'use client';

import { AppCelebration } from '@/components/app-celebration/AppCelebration';
import { claimSpin, progress } from '@/store/progress.store';
import { WHEEL_SLICES } from '@/utils/constants/progress.constant';
import { getLocalDay } from '@/utils/helpers/ad-quota.helper';
import { useAtomValue, useSetAtom } from 'jotai';
import { Coins } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const SLICE_DEG = 360 / WHEEL_SLICES.length;
const SPIN_MS = 4000;

const pickSlice = () => {
  const total = WHEEL_SLICES.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  return Math.max(
    0,
    WHEEL_SLICES.findIndex((s) => (roll -= s.weight) < 0),
  );
};

// Thin ink lines between slices make it read as a printed wheel rather than a gradient.
const gradient = `conic-gradient(${WHEEL_SLICES.map(
  (s, i) => `var(--color-ink) ${i * SLICE_DEG}deg ${i * SLICE_DEG + 1}deg, ${s.color} ${i * SLICE_DEG + 1}deg ${(i + 1) * SLICE_DEG}deg`,
).join(', ')})`;

export const LuckyWheelTab = () => {
  const p = useAtomValue(progress);
  const claim = useSetAtom(claimSpin);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<number | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const usedToday = p.lastSpinDay === getLocalDay();

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const spin = () => {
    if (spinning || usedToday) return;
    const index = pickSlice();
    // Pointer sits at the top; land the chosen slice's centre under it after 5 full turns.
    const target = 360 * 5 + (360 - (index * SLICE_DEG + SLICE_DEG / 2));
    setWon(null);
    setSpinning(true);
    setRotation((prev) => prev - (prev % 360) + target);
    timer.current = setTimeout(() => {
      setSpinning(false);
      setWon(WHEEL_SLICES[index].coins);
      setCelebrating(true);
      claim(WHEEL_SLICES[index].coins);
    }, SPIN_MS);
  };

  return (
    <section className='clay flex flex-col items-center gap-4 p-5'>
      <div className='self-stretch'>
        <h2 className='font-display text-xl font-bold'>Lucky wheel</h2>
        <p className='text-sm font-semibold opacity-70'>One free spin every day</p>
      </div>

      <div className='@container relative aspect-square w-full max-w-[280px]'>
        <svg aria-hidden='true' viewBox='0 0 32 30' className='absolute left-1/2 top-[-10px] z-10 w-8 -translate-x-1/2'>
          <path d='M3 3h26L16 27z' fill='#fb7185' stroke='var(--color-ink)' strokeWidth='3' strokeLinejoin='round' />
        </svg>
        <div
          className='relative h-full w-full rounded-full border-[3px]'
          style={{
            background: gradient,
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.17, 0.67, 0.21, 1)` : 'none',
          }}
        >
          {WHEEL_SLICES.map((s, i) => (
            // Positioned around the rim, then counter-rotated so the numbers stay upright.
            <span
              key={i}
              className='absolute left-1/2 top-1/2 font-display text-lg font-bold text-ink'
              style={{
                transform: `translate(-50%, -50%) rotate(${i * SLICE_DEG + SLICE_DEG / 2}deg) translateY(-34cqw) rotate(-${i * SLICE_DEG + SLICE_DEG / 2}deg)`,
              }}
            >
              {s.coins}
            </span>
          ))}
          <span className='absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] bg-amber-300 text-ink'>
            <Coins size={24} strokeWidth={2.5} />
          </span>
        </div>
      </div>

      <p aria-live='polite' className='min-h-6 text-center font-display text-lg font-bold'>
        {won !== null ? `You won ${won} coins!` : usedToday && !spinning ? 'Next spin tomorrow' : ''}
      </p>

      <button
        type='button'
        onClick={spin}
        disabled={spinning || usedToday}
        className='clay-press w-full max-w-[280px] cursor-pointer rounded-full border border-line bg-pink-400 py-3 font-display text-lg font-bold text-white disabled:cursor-default disabled:opacity-50 disabled:shadow-none'
      >
        {spinning ? 'Spinning…' : usedToday ? 'Spun today' : 'Spin!'}
      </button>
      {celebrating && won !== null && (
        <AppCelebration title='Lucky spin!' message={`You won ${won} coins`} actionLabel='Continue' onAction={() => setCelebrating(false)} />
      )}
    </section>
  );
};
