'use client';

import HAMMER from '@/assets/images/whack/hammer.webp';
import HOLE from '@/assets/images/whack/hole.webp';
import MOUSE_BONK from '@/assets/images/whack/mouse-bonk.webp';
import MOUSE from '@/assets/images/whack/mouse.webp';
import { isGameMusicEnabled, soundVolume } from '@/store/settings.store';
import { WHACK_HIT } from '@/utils/constants/sounds';
import { useAtomValue } from 'jotai';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay } from './GameShell';

const HOLES = 9;
const TARGET = 10;
const ROUND_SECONDS = 30;

/** Tap the mouse before it ducks back down: 10 hits in 30 seconds. */
export const WhackGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [mouse, setMouse] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [bonk, setBonk] = useState<number | null>(null);
  // Every tap swings the mallet; `id` restarts the animation on repeat taps of one hole.
  const [swing, setSwing] = useState<{ hole: number; id: number } | null>(null);
  const soundOn = useAtomValue(isGameMusicEnabled);
  const volume = useAtomValue(soundVolume);
  const hitSound = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    // Speeds up as the score climbs, so the last hits are the hard ones.
    const pop = setInterval(
      () =>
        setMouse((prev) => {
          let next = Math.floor(Math.random() * HOLES);
          if (next === prev) next = (next + 1) % HOLES;
          return next;
        }),
      Math.max(520, 900 - hits * 35),
    );
    return () => clearInterval(pop);
  }, [status, hits]);

  useEffect(() => {
    if (status !== 'playing') return;
    const tick = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    const end = setTimeout(() => {
      setStatus('lost');
      setMouse(null);
    }, ROUND_SECONDS * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, [status]);

  const start = () => {
    setHits(0);
    setTimeLeft(ROUND_SECONDS);
    setMouse(null);
    setStatus('playing');
  };

  const whack = (hole: number) => {
    if (status !== 'playing') return;
    setSwing((prev) => ({ hole, id: (prev?.id ?? 0) + 1 }));
    if (hole !== mouse) return;
    if (soundOn) {
      hitSound.current ??= new Audio(WHACK_HIT);
      hitSound.current.volume = volume;
      hitSound.current.currentTime = 0;
      void hitSound.current.play().catch((error) => console.debug('[WhackGame] hit sound skipped:', error));
    }
    setBonk(hole);
    // The dizzy mouse stays up a moment so the hit reads, then ducks.
    setTimeout(() => setBonk(null), 380);
    setMouse(null);
    const next = hits + 1;
    setHits(next);
    if (next >= TARGET) {
      setStatus('won');
      onWin();
    }
  };

  return (
    <div>
      <GameHud left={`Hits ${hits}/${TARGET}`} right={`${Math.max(0, timeLeft)}s`} />
      <div className='relative rounded-[20px] bg-linear-to-b from-[#c8ecb4] to-[#9fd98c] px-5 pb-8 pt-12'>
        {/* No overflow clip on the field: the mallet swings out past the top-right of corner holes. */}
        <div className='grid grid-cols-3 gap-x-3 gap-y-6'>
          {Array.from({ length: HOLES }, (_, hole) => {
            const up = mouse === hole || bonk === hole;
            return (
              <button
                key={hole}
                type='button'
                aria-label={mouse === hole ? 'Mouse! Tap it' : `Hole ${hole + 1}`}
                onPointerDown={() => whack(hole)}
                className='relative aspect-square cursor-pointer touch-none'
              >
                <Image src={HOLE} alt='' className='pointer-events-none absolute inset-x-0 bottom-[6%] h-auto w-full' draggable={false} />
                {/* Clip box ends in an ellipse along the hole's front lip, so the mouse rises out of it with no dark gap below. */}
                <span
                  className='pointer-events-none absolute inset-x-[16%] bottom-[24%] top-0 overflow-hidden'
                  style={{ borderRadius: '0 0 50% 50% / 0 0 17% 17%' }}
                >
                  <Image
                    src={bonk === hole ? MOUSE_BONK : MOUSE}
                    alt=''
                    draggable={false}
                    className={`absolute inset-x-0 bottom-0 h-auto w-full transition-transform duration-150 ease-out ${up ? 'translate-y-0' : 'translate-y-[105%]'}`}
                  />
                </span>
                {swing?.hole === hole && (
                  <Image
                    key={swing.id}
                    src={HAMMER}
                    alt=''
                    draggable={false}
                    className='pointer-events-none absolute -right-[6%] -top-[26%] z-10 h-auto w-[72%] origin-bottom-right animate-[hammer-swing_260ms_ease-out_forwards]'
                  />
                )}
              </button>
            );
          })}
        </div>
        {status === 'ready' && (
          <GameOverlay title='Whack-a-Mouse' hint={`Tap ${TARGET} mice in ${ROUND_SECONDS} seconds`} action='Start' onAction={start} />
        )}
        {status === 'lost' && <GameOverlay title='Time’s up!' hint={`You got ${hits} of ${TARGET}`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
