'use client';

import { useAppRouter } from '@/hooks/useAppRouter';
import { House } from 'lucide-react';
import { useState } from 'react';

const COLORS = ['#ff7a59', '#ffd23f', '#3fae8a', '#8a6ff0', '#4aa8ff', '#ff6fb5'];
const PIECES = 70;

type AppCelebrationProps = {
  title: string;
  message: string;
  /** The main action, e.g. play again or close. */
  actionLabel: string;
  onAction: () => void;
};

/** Win pop-up: a burst of confetti over a card with the reward, the main action and a way home. */
export const AppCelebration = ({ title, message, actionLabel, onAction }: AppCelebrationProps) => {
  const router = useAppRouter();
  // Random once per pop-up, so the confetti does not reshuffle on re-render.
  const [pieces] = useState(() =>
    Array.from({ length: PIECES }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.2 + Math.random() * 1.6,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720),
      color: COLORS[i % COLORS.length],
      w: 6 + Math.random() * 6,
      round: Math.random() < 0.3,
    })),
  );

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label={title}
      className='fixed inset-0 z-[120] flex items-center justify-center bg-[#14213a]/45 p-6 backdrop-blur-[2px]'
    >
      <div aria-hidden='true' className='pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden'>
        {pieces.map((p, i) => (
          <span
            key={i}
            className='absolute -top-4 block animate-[confetti-fall_var(--dur)_cubic-bezier(.2,.6,.4,1)_var(--delay)_forwards] opacity-0'
            style={
              {
                left: `${p.left}%`,
                width: p.w,
                height: p.round ? p.w : p.w * 1.6,
                background: p.color,
                borderRadius: p.round ? '50%' : 2,
                '--dur': `${p.duration}s`,
                '--delay': `${p.delay}s`,
                '--drift': `${p.drift}px`,
                '--spin': `${p.spin}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className='clay relative w-full max-w-[340px] animate-[celebrate-pop_420ms_cubic-bezier(.2,1.4,.4,1)] p-6 text-center'>
        <p className='text-5xl' aria-hidden='true'>
          🎉
        </p>
        <h2 className='mt-2 font-display text-3xl font-extrabold'>{title}</h2>
        <p className='mt-1 text-lg font-bold text-[#a36b00]'>{message}</p>
        <button type='button' onClick={onAction} className='btn-game mt-5 w-full cursor-pointer py-3 text-lg'>
          {actionLabel}
        </button>
        <button
          type='button'
          onClick={() => router.push('/')}
          className='clay clay-press mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full! py-3 font-bold'
        >
          <House size={18} strokeWidth={2.5} /> Home
        </button>
      </div>
    </div>
  );
};
