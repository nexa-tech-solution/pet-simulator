'use client';

import { SPRITES } from '@/assets/images/sprites';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay } from './GameShell';

const TARGET = 15;
const MAX_MISSES = 3;
const BOWL_W = 22; // % of field width

type Drop = { id: number; x: number; y: number; speed: number; bad: boolean };

/** Drag the bowl to catch falling fish; skip the bones. 15 fish wins, 3 misses loses. */
export const CatchGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [bowl, setBowl] = useState(50);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [caught, setCaught] = useState(0);
  const [misses, setMisses] = useState(0);
  const fieldRef = useRef<HTMLDivElement>(null);
  const bowlRef = useRef(50);
  const nextId = useRef(0);

  useEffect(() => {
    if (status !== 'playing') return;
    // The loop owns the game state in locals; React state is only the picture of it.
    let drops: Drop[] = [];
    let got = 0;
    let missed = 0;
    let last = performance.now();
    let spawnIn = 0;
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      spawnIn -= dt;
      const next: Drop[] = [];
      for (const d of drops) {
        const y = d.y + d.speed * dt;
        // Bowl rim sits at ~86% of the field height.
        if (y >= 84 && y <= 92 && Math.abs(d.x - bowlRef.current) < BOWL_W / 2 + 3) {
          if (d.bad) missed++;
          else got++;
          continue;
        }
        if (y > 100) {
          if (!d.bad) missed++;
          continue;
        }
        next.push({ ...d, y });
      }
      if (spawnIn <= 0) {
        spawnIn = 0.7 + Math.random() * 0.5;
        next.push({ id: nextId.current++, x: 8 + Math.random() * 84, y: -6, speed: 32 + Math.random() * 22, bad: Math.random() < 0.22 });
      }
      drops = next;
      setDrops(next);
      setCaught(got);
      setMisses(missed);
      if (got >= TARGET) {
        setStatus('won');
        onWin();
        return;
      }
      if (missed >= MAX_MISSES) {
        setStatus('lost');
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, onWin]);

  const start = () => {
    setDrops([]);
    setCaught(0);
    setMisses(0);
    setStatus('playing');
  };

  const move = (clientX: number) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(BOWL_W / 2, Math.min(100 - BOWL_W / 2, ((clientX - rect.left) / rect.width) * 100));
    bowlRef.current = x;
    setBowl(x);
  };

  const nudge = (dx: number) =>
    move((fieldRef.current?.getBoundingClientRect().left ?? 0) + ((bowlRef.current + dx) / 100) * (fieldRef.current?.clientWidth ?? 0));

  return (
    <div>
      <GameHud left={`Fish ${caught}/${TARGET}`} right={`Misses ${misses}/${MAX_MISSES}`} />
      <div
        ref={fieldRef}
        tabIndex={0}
        aria-label='Catch the fish field. Use left and right arrows or drag to move the bowl.'
        onPointerMove={(e) => move(e.clientX)}
        onPointerDown={(e) => move(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') nudge(-8);
          if (e.key === 'ArrowRight') nudge(8);
        }}
        className='relative aspect-[4/5] touch-none overflow-hidden rounded-[20px] bg-linear-to-b from-[#bfe3fb] to-[#e6f5ff] outline-none focus-visible:ring-[3px] focus-visible:ring-accent'
      >
        {drops.map((d) => (
          <span key={d.id} className='absolute -translate-x-1/2' style={{ left: `${d.x}%`, top: `${d.y}%` }}>
            <Image src={d.bad ? SPRITES.bone : SPRITES.fish} alt='' width={40} height={40} draggable={false} className='h-auto w-10' />
          </span>
        ))}
        <Image
          src={SPRITES.bowl}
          alt=''
          draggable={false}
          className='pointer-events-none absolute bottom-[3%] h-auto -translate-x-1/2'
          style={{ left: `${bowl}%`, width: `${BOWL_W}%` }}
        />
        {status === 'ready' && (
          <GameOverlay title='Catch the Fish' hint={`Drag the bowl. Catch ${TARGET} fish, dodge the bones.`} action='Start' onAction={start} />
        )}
        {status === 'lost' && <GameOverlay title='Splash!' hint={`You caught ${caught} fish`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
