'use client';

import { GameCategory, MiniGameConfig, MINI_GAMES } from '@/features/home/mini-games/game-config';
import { GameArt } from '@/features/home/mini-games/GameArt';
import { useAppRouter } from '@/hooks/useAppRouter';
import { useCurrentPet } from '@/hooks/useCurrentPet';
import { useHydrated } from '@/hooks/useHydrated';
import { isSleeping, stats, unlockedGameKinds } from '@/store/pet.store';
import { isNativeShell, NATIVE_AD_EVENT, NativeAdEventType, NO_AD_NOTICE, requestNativeAd } from '@/utils/helpers/native-bridge.helper';
import { useAtom, useAtomValue } from 'jotai';
import { Loader2, Lock, Moon } from 'lucide-react';
import { ICONS } from '@/assets/images/icons';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const FILTERS: Array<{ id: GameCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'action', label: 'Action' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'brain', label: 'Brain' },
];
const CATEGORY_LABEL: Record<GameCategory, string> = { action: 'Action', puzzle: 'Puzzle', brain: 'Brain' };

/** Matches the shell's own worst case: it can spend a few seconds finding an ad to show. */
const GAME_AD_TIMEOUT_MS = 10_000;

/** Dims a locked game's art and says what opens it. */
const LockBadge = ({ unlocking, large }: { unlocking: boolean; large?: boolean }) => (
  <span className='absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#14213a]/45 text-white'>
    <span className={`flex items-center justify-center rounded-full bg-white/90 text-[#23344d] ${large ? 'h-12 w-12' : 'h-10 w-10'}`}>
      {unlocking ? <Loader2 size={20} strokeWidth={3} className='animate-spin' /> : <Lock size={20} strokeWidth={2.5} />}
    </span>
    <span className='rounded-full bg-[#14213a]/60 px-2 py-0.5 text-xs font-extrabold'>{unlocking ? 'Loading ad…' : 'Watch ad to unlock'}</span>
  </span>
);

/** The Play tab: every game as a card with a looping preview. The newest game is featured. */
export const GamePicker = () => {
  const { displayName } = useCurrentPet();
  const router = useAppRouter();
  const { coins } = useAtomValue(stats);
  const sleeping = useAtomValue(isSleeping);
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<GameCategory | 'all'>('all');
  const [unlocked, setUnlocked] = useAtom(unlockedGameKinds);
  // The game whose unlock ad is running, so its card can spin.
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const adTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isLocked = (g: MiniGameConfig) => Boolean(g.adLocked) && !unlocked.includes(g.kind);

  const open = (g: MiniGameConfig) => {
    if (!isLocked(g)) {
      router.push(`/play/${g.kind}`);
      return;
    }
    if (unlocking) return;
    setNotice(null);
    // Served as a plain website there is no ad to watch, so the game is simply given - same as locked food.
    if (!isNativeShell()) {
      setUnlocked((prev) => [...prev, g.kind]);
      router.push(`/play/${g.kind}`);
      return;
    }
    setUnlocking(g.kind);
    if (!requestNativeAd('game')) {
      setUnlocking(null);
      setNotice(NO_AD_NOTICE);
      return;
    }
    adTimeout.current = setTimeout(() => {
      setUnlocking(null);
      setNotice(NO_AD_NOTICE);
    }, GAME_AD_TIMEOUT_MS);
  };

  useEffect(() => {
    if (!unlocking) return;
    const onAd = (event: Event) => {
      const detail = (event as CustomEvent<NativeAdEventType>).detail;
      if (detail?.trigger !== 'game') return;
      if (adTimeout.current) clearTimeout(adTimeout.current);
      setUnlocking(null);
      // Paid for by a confirmed impression only: an ad that never ran leaves the game locked.
      if (detail.type === 'ad:shown') {
        setUnlocked((prev) => (prev.includes(unlocking) ? prev : [...prev, unlocking]));
        router.push(`/play/${unlocking}`);
      } else setNotice(NO_AD_NOTICE);
    };
    window.addEventListener(NATIVE_AD_EVENT, onAd);
    return () => window.removeEventListener(NATIVE_AD_EVENT, onAd);
  }, [unlocking, setUnlocked, router]);

  useEffect(
    () => () => {
      if (adTimeout.current) clearTimeout(adTimeout.current);
    },
    [],
  );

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

      {notice && (
        <p role='status' className='clay mt-2 px-4 py-3 font-bold'>
          {notice}
        </p>
      )}

      {featured && (
        <button
          type='button'
          disabled={sleeping}
          onClick={() => open(featured)}
          className='clay clay-press mt-3 flex w-full cursor-pointer items-center gap-4 bg-tint-butter! p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 sm:p-4'
        >
          <span
            className={`relative aspect-[4/3] w-[42%] max-w-[220px] shrink-0 overflow-hidden rounded-[18px] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-line after:ring-inset after:content-[''] ${featured.tint}`}
          >
            <GameArt game={featured} sizes='(min-width: 640px) 220px, 42vw' />
            {hydrated && isLocked(featured) && <LockBadge unlocking={unlocking === featured.kind} large />}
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
            onClick={() => open(g)}
            className='clay clay-press flex cursor-pointer flex-col p-2.5 text-left disabled:cursor-not-allowed disabled:opacity-60'
          >
            <span
              className={`relative aspect-[4/3] w-full overflow-hidden rounded-[16px] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-line after:ring-inset after:content-[''] ${g.tint}`}
            >
              <GameArt game={g} delay={i * 0.7} sizes='(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw' />
              {hydrated && isLocked(g) && <LockBadge unlocking={unlocking === g.kind} />}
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
    </div>
  );
};
