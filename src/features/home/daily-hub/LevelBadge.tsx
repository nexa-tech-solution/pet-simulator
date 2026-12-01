'use client';

import { useHydrated } from '@/hooks/useHydrated';
import { progress } from '@/store/progress.store';
import { levelFromXp, levelProgress } from '@/utils/helpers/progress.helper';
import { useAtomValue } from 'jotai';

export const LevelBadge = () => {
  const { xp } = useAtomValue(progress);
  const hydrated = useHydrated();
  const pct = Math.round(levelProgress(xp) * 100);

  return (
    <span
      title={hydrated ? `${pct}% to next level` : undefined}
      className='clay flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full! bg-tint-lilac! px-3 text-[15px] font-bold'
    >
      Lv {hydrated ? levelFromXp(xp) : '–'}
      <span className='h-1.5 w-8 overflow-hidden rounded-full bg-[#8a6ff0]/25' aria-hidden='true'>
        <span className='block h-full rounded-full bg-[#8a6ff0]' style={{ width: `${hydrated ? pct : 0}%` }} />
      </span>
    </span>
  );
};
