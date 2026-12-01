'use client';

import { GameModal } from '@/features/home/mini-games/GameModal';
import { GameCategory, GameKind, MINI_GAMES } from '@/features/home/mini-games/game-config';
import { GameArt } from '@/features/home/mini-games/GameArt';
import { useCurrentPet } from '@/hooks/useCurrentPet';
import { useHydrated } from '@/hooks/useHydrated';
import { isSleeping, stats } from '@/store/pet.store';
import { useAtomValue } from 'jotai';
import { Moon } from 'lucide-react';
import { ICONS } from '@/assets/images/icons';
import Image from 'next/image';
import { useState } from 'react';

const FILTERS: Array<{ id: GameCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'action', label: 'Action' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'brain', label: 'Brain' },
];
const CATEGORY_LABEL: Record<GameCategory, string> = { action: 'Action', puzzle: 'Puzzle', brain: 'Brain' };

/** The Play tab: every game as a card with a looping preview. The newest game is featured. */
export const GamePicker = () => {
  const { petId, displayName } = useCurrentPet();
  const { coins } = useAtomValue(stats);
  const sleeping = useAtomValue(isSleeping);
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<GameCategory | 'all'>('all');
  const [active, setActive] = useState<GameKind | null>(null);

  const games = MINI_GAMES.filter((g) => filter === 'all' || g.category === filter);
  const [featured, ...rest] = games;

  return (
    <div className='mx-auto w-full max-w-5xl px-4 pt-safe-top sm:px-6'>
      <header className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='title-game truncate font-display text-[30px] font-extrabold leading-tight'>Play with {hydrated ? displayName : '…'}</h1>
          <p className='font-semibold text-muted'>Win coins and make {hydrated ? displayName : 'your pet'} happy</p>
        </div>
        <span className='clay flex h-9 shrink-0 items-center gap-1.5 rounded-full! pl-1.5 pr-3 font-bold tabular-nums'>
          <Image src={ICONS.coin} alt='' width={24} height={24} className='h-6 w-6' />
          <span className='sr-only'>Coins</span>
          {hydrated ? coins.toLocaleString() : '…'}
        </span>
      </header>

      <div role='tablist' aria-label='Game type' className='mt-4 flex gap-2 overflow-x-auto pb-2'>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type='button'
            role='tab'
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`clay-press shrink-0 cursor-pointer rounded-full px-4 py-2 font-bold transition-colors ${
              filter === f.id ? 'bg-[#23344d] text-white dark:bg-white dark:text-[#23344d]' : 'clay'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {hydrated && sleeping && (
        <p role='status' className='clay mt-2 flex items-center gap-2 px-4 py-3 font-bold'>
          <Moon size={18} className='text-[#8a6ff0]' /> {displayName} is asleep. Wake them up to play.
        </p>
      )}

      {featured && (
        <button
          type='button'
          disabled={sleeping}
          onClick={() => setActive(featured.kind)}
          className='clay clay-press mt-3 flex w-full cursor-pointer items-center gap-4 bg-tint-butter! p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 sm:p-4'
        >
          <span
            className={`relative aspect-[4/3] w-[42%] max-w-[220px] shrink-0 overflow-hidden rounded-[18px] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-line after:ring-inset after:content-[''] ${featured.tint}`}
          >
            <GameArt game={featured} sizes='(min-width: 640px) 220px, 42vw' />
          </span>
          <span className='min-w-0'>
            {featured.isNew && <span className='mb-1 inline-block rounded-lg bg-accent px-2 py-0.5 text-xs font-extrabold text-white'>NEW</span>}
            <b className='block font-display text-2xl leading-tight'>{featured.title}</b>
            <span className='block text-sm font-semibold text-muted'>{featured.subtitle}</span>
            <span className='mt-1 block font-extrabold text-[#a36b00]'>+{featured.reward} coins</span>
          </span>
        </button>
      )}

      <div className='mt-3 grid grid-cols-2 gap-3 pb-4 sm:grid-cols-3 lg:grid-cols-4'>
        {rest.map((g, i) => (
          <button
            key={g.kind}
            type='button'
            disabled={sleeping}
            onClick={() => setActive(g.kind)}
            className='clay clay-press flex cursor-pointer flex-col p-2.5 text-left disabled:cursor-not-allowed disabled:opacity-60'
          >
            <span
              className={`relative aspect-[4/3] w-full overflow-hidden rounded-[16px] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-line after:ring-inset after:content-[''] ${g.tint}`}
            >
              <GameArt game={g} delay={i * 0.7} sizes='(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw' />
              {g.isNew && <span className='absolute left-2 top-2 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-white'>NEW</span>}
            </span>
            <b className='mt-2 truncate px-1 text-[17px] leading-tight'>{g.title}</b>
            <span className='flex justify-between px-1 text-sm font-bold'>
              <span className='text-muted'>{CATEGORY_LABEL[g.category]}</span>
              <span className='text-[#a36b00]'>+{g.reward}</span>
            </span>
          </button>
        ))}
      </div>

      {active && <GameModal kind={active} petId={petId} onClose={() => setActive(null)} />}
    </div>
  );
};
