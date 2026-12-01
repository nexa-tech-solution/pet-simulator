'use client';

import { RotateCcw } from 'lucide-react';

/** Score line above a game field. */
export const GameHud = ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => (
  <div className='mb-2 flex items-center justify-between text-sm font-bold text-muted'>
    <span>{left}</span>
    <span className='tabular-nums'>{right}</span>
  </div>
);

/** Overlay for the start and lost states of the arcade games. */
export const GameOverlay = ({ title, hint, action, onAction }: { title: string; hint: string; action: string; onAction: () => void }) => (
  <div className='absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#14213a]/55 p-6 text-center text-white backdrop-blur-[2px]'>
    <p className='font-display text-2xl font-extrabold'>{title}</p>
    <p className='text-sm font-semibold text-white/85'>{hint}</p>
    <button type='button' onClick={onAction} className='btn-game mt-3 flex cursor-pointer items-center gap-1.5 px-6 py-3 text-lg'>
      <RotateCcw size={16} strokeWidth={2.5} /> {action}
    </button>
  </div>
);
