'use client';

import { SPRITES } from '@/assets/images/sprites';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay } from './GameShell';

const TARGET = 8;
const GAP = 34; // % of field height
const PIPE_W = 14; // % of field width
const PET_X = 24;
const PET_R = 4.5;
const GRAVITY = 140;
const FLAP = -48;
const SPEED = 30;

/** Pipe body colours, sampled across the art's body from left to right. */
const PIPE_BODY = 'linear-gradient(90deg,#3aba05,#45cf05 12%,#86ee62 24%,#3ec505 37%,#28ad01 50%,#1e9b03 63%,#128901 76%,#2e972e 100%)';
const pipeParts = (
  <>
    <span className='relative block aspect-[200/104] w-full shrink-0 overflow-hidden'>
      <Image src={SPRITES.pipe} alt='' sizes='60px' className='absolute inset-x-0 top-0 h-auto w-full' draggable={false} />
    </span>
    <span className='mx-[11%] -mt-px flex-1' style={{ background: PIPE_BODY }} />
  </>
);

type Pipe = { id: number; x: number; gapY: number; passed: boolean };

/** Tap to flap through the gaps. Pass 8 pipes to win. */
export const FlappyGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [y, setY] = useState(45);
  const [pipes, setPipes] = useState<Pipe[]>([]);
  const [score, setScore] = useState(0);
  const vel = useRef(0);
  const state = useRef({ y: 45, pipes: [] as Pipe[], score: 0, id: 0 });

  useEffect(() => {
    if (status !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      const s = state.current;
      vel.current += GRAVITY * dt;
      s.y += vel.current * dt;
      s.pipes = s.pipes.map((p) => ({ ...p, x: p.x - SPEED * dt })).filter((p) => p.x > -PIPE_W);
      if (!s.pipes.length || s.pipes[s.pipes.length - 1].x < 55) s.pipes.push({ id: s.id++, x: 100, gapY: 18 + Math.random() * 48, passed: false });

      let hit = s.y < PET_R || s.y > 100 - PET_R;
      for (const p of s.pipes) {
        if (!p.passed && p.x + PIPE_W < PET_X - PET_R) {
          p.passed = true;
          s.score++;
        }
        const overlapsX = PET_X + PET_R > p.x && PET_X - PET_R < p.x + PIPE_W;
        if (overlapsX && (s.y - PET_R < p.gapY || s.y + PET_R > p.gapY + GAP)) hit = true;
      }

      setY(s.y);
      setPipes(s.pipes);
      setScore(s.score);
      if (s.score >= TARGET) {
        setStatus('won');
        onWin();
        return;
      }
      if (hit) {
        setStatus('lost');
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, onWin]);

  const start = () => {
    state.current = { y: 45, pipes: [], score: 0, id: 0 };
    vel.current = FLAP;
    setY(45);
    setPipes([]);
    setScore(0);
    setStatus('playing');
  };

  const flap = () => {
    if (status === 'playing') vel.current = FLAP;
  };

  return (
    <div>
      <GameHud left={`Pipes ${score}/${TARGET}`} right='Tap to flap' />
      <div className='relative overflow-hidden rounded-[20px]'>
        <button
          type='button'
          aria-label='Flap'
          onPointerDown={flap}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'ArrowUp') && flap()}
          className='relative block aspect-[4/5] w-full cursor-pointer touch-none overflow-hidden bg-linear-to-b from-[#9fd4f7] to-[#dff1fd]'
        >
          <Image
            src={SPRITES.cloud}
            alt=''
            width={70}
            height={50}
            className='pointer-events-none absolute left-[8%] top-[10%] h-auto w-[18%] opacity-90'
          />
          <Image
            src={SPRITES.cloud}
            alt=''
            width={70}
            height={50}
            className='pointer-events-none absolute right-[10%] top-[34%] h-auto w-[13%] opacity-80'
          />
          {/* Rim from the pipe art at its true shape; the body below it stretches as a gradient sampled from the same art. The top pipe is flipped. */}
          {pipes.map((p) => (
            <span key={p.id} aria-hidden='true'>
              <span className='absolute top-0 flex -scale-y-100 flex-col' style={{ left: `${p.x}%`, width: `${PIPE_W}%`, height: `${p.gapY}%` }}>
                {pipeParts}
              </span>
              <span className='absolute bottom-0 flex flex-col' style={{ left: `${p.x}%`, width: `${PIPE_W}%`, height: `${100 - p.gapY - GAP}%` }}>
                {pipeParts}
              </span>
            </span>
          ))}
          <span className='absolute -translate-x-1/2 -translate-y-1/2' style={{ left: `${PET_X}%`, top: `${y}%` }} aria-hidden='true'>
            <Image src={SPRITES['kitten-wings']} alt='' width={56} height={56} draggable={false} className='h-auto w-14' />
          </span>
        </button>
        {status === 'ready' && <GameOverlay title='Flappy Pet' hint={`Tap to flap through ${TARGET} pipes`} action='Start' onAction={start} />}
        {status === 'lost' && <GameOverlay title='Bonk!' hint={`You passed ${score} pipes`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
