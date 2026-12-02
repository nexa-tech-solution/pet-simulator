'use client';

import { isGameMusicEnabled, soundVolume } from '@/store/settings.store';
import { useAtomValue } from 'jotai';
import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';

/** Score line above a game field. */
export const GameHud = ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => (
  <div className='mb-2 flex items-center justify-between text-sm font-bold text-muted'>
    <span>{left}</span>
    <span className='tabular-nums'>{right}</span>
  </div>
);

/** Overlay for the start and lost states of the arcade games. */
export const GameOverlay = ({ title, hint, action, onAction }: { title: string; hint: string; action: string; onAction: () => void }) => (
  <div className='absolute inset-0 z-20 flex rounded-[inherit] flex-col items-center justify-center gap-2 bg-[#14213a]/55 p-6 text-center text-white backdrop-blur-[2px]'>
    <p className='font-display text-2xl font-extrabold'>{title}</p>
    <p className='text-sm font-semibold text-white/85'>{hint}</p>
    <button type='button' onClick={onAction} className='btn-game mt-3 flex cursor-pointer items-center gap-1.5 px-6 py-3 text-lg'>
      <RotateCcw size={16} strokeWidth={2.5} /> {action}
    </button>
  </div>
);

/** Plays one-shot game sounds, honouring the game screen's sound toggle and the user's volume. Stable across renders. */
export const useGameSfx = () => {
  const soundOn = useAtomValue(isGameMusicEnabled);
  const volume = useAtomValue(soundVolume);
  const settings = useRef({ soundOn, volume });
  useEffect(() => {
    settings.current = { soundOn, volume };
  }, [soundOn, volume]);
  return useCallback((src: string, gain = 1) => {
    if (!settings.current.soundOn) return;
    const audio = new Audio(src);
    audio.volume = Math.min(1, settings.current.volume * gain);
    void audio.play().catch((error) => console.debug('[game sfx] skipped:', error));
  }, []);
};
