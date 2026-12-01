'use client';

import { AppPetAvatar } from '@/components/app-pet-avatar/AppPetAvatar';
import { FoodPickerSheet, PetFood } from '@/features/home/FoodPickerSheet';
import { useCurrentPet } from '@/hooks/useCurrentPet';
import { useHydrated } from '@/hooks/useHydrated';
import { usePetSound } from '@/hooks/usePetSound';
import { Link, usePathname } from '@/i18n/navigation';
import { feedbacks, isSleeping, stats, unlockedFoodIds } from '@/store/pet.store';
import { trackAction } from '@/store/progress.store';
import { isNativeShell, NATIVE_AD_EVENT, NativeAdEventType, requestNativeAd } from '@/utils/helpers/native-bridge.helper';
import { useAtom, useSetAtom } from 'jotai';
import { ICONS } from '@/assets/images/icons';
import { ChevronUp } from 'lucide-react';
import Image, { StaticImageData } from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PetPickerSheet } from './PetPickerSheet';

/**
 * Shown when the unlock ad does not run. Silence was the old behaviour, and it reads as a
 * dead button - the user tapped 'Watch to unlock' and nothing whatsoever happened.
 */
const NO_AD_NOTICE = 'No video available right now. Please try again in a moment.';

/** Matches the shell's own worst case: it can spend a few seconds finding an ad to show. */
const FOOD_AD_TIMEOUT_MS = 10_000;

const item =
  'clay-press flex h-full cursor-pointer flex-col items-center justify-end gap-0.5 pb-2.5 rounded-2xl text-[13px] font-bold disabled:cursor-not-allowed disabled:opacity-40';
/** 3D game icon; the active tab pops up a little, like a game tab bar. */
const NavIcon = ({ src, active }: { src: StaticImageData; active?: boolean }) => (
  <Image
    src={src}
    alt=''
    width={44}
    height={44}
    className={`h-11 w-11 drop-shadow-[0_4px_4px_rgba(30,60,100,0.18)] transition-transform duration-200 ${active ? '-translate-y-1.5 scale-110' : ''}`}
  />
);
const label = (active?: boolean) => (active ? 'text-accent' : '');

/**
 * The app's main actions, on every page: Feed, Play, switch pet, Sleep, Chat.
 * Feed and Sleep act in place; Play and Chat are pages.
 */
export const BottomNav = () => {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { pet, petId, displayName } = useCurrentPet();
  const { play } = usePetSound();
  const [sleeping, setSleeping] = useAtom(isSleeping);
  const setStats = useSetAtom(stats);
  const setFeedbacks = useSetAtom(feedbacks);
  const track = useSetAtom(trackAction);
  const [unlocked, setUnlocked] = useAtom(unlockedFoodIds);
  const [isFoodOpen, setIsFoodOpen] = useState(false);
  const [isPetOpen, setIsPetOpen] = useState(false);
  // The dish whose ad is running, so the sheet knows which card to spin.
  const [unlockingFoodId, setUnlockingFoodId] = useState<string | null>(null);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);
  const pendingFoodRef = useRef<PetFood | null>(null);
  const foodAdTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addFeedback = useCallback(
    (text: string, color: string) =>
      setFeedbacks((prev) => [...prev, { id: Date.now() + Math.random(), text, color, x: `${Math.random() * 40 + 20}%`, y: '40%' }]),
    [setFeedbacks],
  );

  const handleSleep = () => {
    setSleeping(!sleeping);
    if (!sleeping) {
      setStats((prev) => ({ ...prev, energy: 100, coins: prev.coins + 15 })); // 15 coins for sleeping well
      addFeedback('💤 Goodnight', 'indigo');
      track('sleep');
    } else {
      // The pet greets you on waking. Going to sleep stays quiet on purpose.
      play();
      addFeedback('☀️ Full', 'orange');
    }
  };

  const feedPet = useCallback(
    (food: PetFood) => {
      play();
      setStats((prev) => ({
        ...prev,
        hunger: Math.min(100, prev.hunger + food.hunger),
        energy: Math.max(0, prev.energy - 5),
        coins: prev.coins + 5,
      }));
      addFeedback(`😋 +${food.hunger}`, 'orange');
      setIsFoodOpen(false);
      track('feed');
    },
    [addFeedback, play, setStats, track],
  );

  const unlockFood = useCallback(
    (food: PetFood) => {
      if (unlockingFoodId) return;
      setUnlockNotice(null);

      // Served as a plain website there is no ad to watch, so the dish is simply given.
      if (!isNativeShell()) {
        setUnlocked((previous) => (previous.includes(food.id) ? previous : [...previous, food.id]));
        return;
      }

      pendingFoodRef.current = food;
      setUnlockingFoodId(food.id);

      if (!requestNativeAd('food')) {
        pendingFoodRef.current = null;
        setUnlockingFoodId(null);
        setUnlockNotice(NO_AD_NOTICE);
        return;
      }

      foodAdTimeout.current = setTimeout(() => {
        pendingFoodRef.current = null;
        setUnlockingFoodId(null);
        setUnlockNotice(NO_AD_NOTICE);
      }, FOOD_AD_TIMEOUT_MS);
    },
    [setUnlocked, unlockingFoodId],
  );

  useEffect(() => {
    const handleAdEvent = (event: Event) => {
      const detail = (event as CustomEvent<NativeAdEventType>).detail;
      if (detail?.trigger !== 'food' || !pendingFoodRef.current) return;
      if (foodAdTimeout.current) clearTimeout(foodAdTimeout.current);
      const food = pendingFoodRef.current;
      pendingFoodRef.current = null;
      setUnlockingFoodId(null);
      // The dish is paid for by a confirmed impression, so an ad that never ran leaves it locked.
      if (detail.type === 'ad:shown') setUnlocked((previous) => (previous.includes(food.id) ? previous : [...previous, food.id]));
      else setUnlockNotice(NO_AD_NOTICE);
    };
    window.addEventListener(NATIVE_AD_EVENT, handleAdEvent);
    return () => {
      window.removeEventListener(NATIVE_AD_EVENT, handleAdEvent);
      if (foodAdTimeout.current) clearTimeout(foodAdTimeout.current);
    };
  }, [setUnlocked]);

  const onHome = pathname === '/';
  const onPlay = pathname.startsWith('/play');
  const onChat = pathname.startsWith('/chat');

  return (
    <>
      <nav
        aria-label='Main'
        className='clay fixed inset-x-3 bottom-[max(14px,var(--safe-area-bottom))] z-40 mx-auto grid h-[76px] max-w-[520px] grid-cols-5 grid-rows-[76px] rounded-[30px]! px-1.5'
      >
        <button
          type='button'
          disabled={sleeping}
          onClick={() => {
            setUnlockNotice(null);
            setIsFoodOpen(true);
          }}
          className={item}
        >
          <NavIcon src={ICONS.feed} />
          Feed
        </button>

        <Link href='/play' aria-current={onPlay ? 'page' : undefined} className={item}>
          <NavIcon src={ICONS.play} active={onPlay} />
          <span className={label(onPlay)}>Play</span>
        </Link>

        {/* Raised centre: the current pet. On Home it opens the pet switcher; elsewhere it takes you back to the pet. */}
        {onHome ? (
          <button type='button' onClick={() => setIsPetOpen(true)} aria-label='Switch pet' className={item}>
            <span className='flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#33415c] shadow-[0_0_0_5px_var(--card),0_10px_20px_var(--shadow)]'>
              {hydrated && pet && <AppPetAvatar key={petId} pet={pet} name={displayName} className='h-[60px] w-[60px] pointer-events-none' />}
            </span>
            <span className='flex max-w-[84px] items-center gap-0.5 font-extrabold'>
              <span className='truncate'>{hydrated ? displayName : ''}</span>
              <ChevronUp size={12} strokeWidth={3} className='shrink-0' />
            </span>
          </button>
        ) : (
          <Link href='/' aria-label={`Home, back to ${displayName || 'your pet'}`} className={item}>
            <span className='flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#33415c] shadow-[0_0_0_5px_var(--card),0_10px_20px_var(--shadow)]'>
              {hydrated && pet && <AppPetAvatar key={petId} pet={pet} name={displayName} className='h-[60px] w-[60px] pointer-events-none' />}
            </span>
            <span className='flex items-center gap-1 font-extrabold'>
              <Image src={ICONS.home} alt='' width={16} height={16} className='h-4 w-4' />
              Home
            </span>
          </Link>
        )}

        <button type='button' onClick={handleSleep} aria-pressed={sleeping} className={item}>
          <NavIcon src={sleeping ? ICONS.wake : ICONS.sleep} active={sleeping} />
          <span className={label(sleeping)}>{sleeping ? 'Wake' : 'Sleep'}</span>
        </button>

        <Link href='/chat' aria-current={onChat ? 'page' : undefined} className={item}>
          <NavIcon src={ICONS.chat} active={onChat} />
          <span className={label(onChat)}>Chat</span>
        </Link>
      </nav>

      {isFoodOpen && (
        <FoodPickerSheet
          petId={petId}
          petName={displayName || 'your pet'}
          unlockedFoodIds={unlocked}
          unlockingFoodId={unlockingFoodId}
          notice={unlockNotice}
          onClose={() => setIsFoodOpen(false)}
          onChooseFood={feedPet}
          onUnlockFood={unlockFood}
        />
      )}
      {isPetOpen && <PetPickerSheet onClose={() => setIsPetOpen(false)} />}
    </>
  );
};
