'use client';

import { SPRITES } from '@/assets/images/sprites';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay } from './GameShell';

const TARGET = 15;
const MAX_MISSES = 3;
const BOWL_W = 22; // % of field width
// Field is 4:5, so 1% of width is 0.8% of height. Geometry below is measured off the sprites.
const BOWL_H = (BOWL_W * (179 / 256)) / 1.25; // % of field height
const BOWL_BOTTOM = 97;
/** The bowl's opening, in % of field height: where a falling item drops in. */
const RIM_Y = BOWL_BOTTOM - BOWL_H * 0.8;
const MOUTH_HALF = BOWL_W * 0.4;
const DROP_W = 11; // % of field width, the sprites' w-10 on a ~360px field
const DROP_H = (DROP_W * (192 / 256)) / 1.25;
/** How long a caught item takes to sink into the bowl before it is gone. */
const SINK_S = 0.28;

type Drop = { id: number; x: number; y: number; speed: number; bad: boolean; sink?: number };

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
  // Restarts the bowl's bounce (or shake, for a bone) on every catch.
  const [hit, setHit] = useState<{ id: number; bad: boolean } | null>(null);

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
        if (d.sink !== undefined) {
          // Caught: it rides the bowl down into it, then is gone.
          const sink = d.sink + dt;
          if (sink < SINK_S) next.push({ ...d, y: Math.min(y, RIM_Y + 2), sink });
          continue;
        }
        // Into the bowl when its bottom crosses the rim inside the mouth; outside it, it falls past.
        const bottom = d.y + DROP_H;
        if (bottom < RIM_Y && y + DROP_H >= RIM_Y && Math.abs(d.x - bowlRef.current) < MOUTH_HALF) {
          if (d.bad) missed++;
          else got++;
          setHit({ id: d.id, bad: d.bad });
          next.push({ ...d, y, speed: d.speed * 0.5, sink: 0 });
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
    setHit(null);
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
        {/* Bowl in two layers with the caught items between them: back half behind, front wall in front, so they drop inside. */}
        <span
          className='pointer-events-none absolute -translate-x-1/2'
          style={{ left: `${bowl}%`, width: `${BOWL_W}%`, bottom: `${100 - BOWL_BOTTOM}%` }}
        >
          <span
            key={hit?.id ?? 'idle'}
            className={`relative block origin-bottom ${hit ? (hit.bad ? 'animate-[shake_300ms_ease-in-out]' : 'animate-[bowl-catch_280ms_ease-out]') : ''}`}
          >
            <Image src={SPRITES.bowl} alt='' draggable={false} className='h-auto w-full' />
            {drops
              .filter((d) => d.sink !== undefined)
              .map((d) => (
                <Image
                  key={d.id}
                  src={d.bad ? SPRITES.bone : SPRITES.fish}
                  alt=''
                  draggable={false}
                  className='absolute h-auto w-1/2 -translate-x-1/2'
                  style={{
                    // Pulled toward the bowl's middle as it sinks, shrinking and fading below the rim.
                    left: `${50 + ((d.x - bowl) * 100 * (1 - (d.sink ?? 0) / SINK_S)) / BOWL_W}%`,
                    top: `${-35 + ((d.sink ?? 0) / SINK_S) * 55}%`,
                    opacity: 1 - (d.sink ?? 0) / SINK_S,
                    transform: `translateX(-50%) scale(${1 - ((d.sink ?? 0) / SINK_S) * 0.3})`,
                  }}
                />
              ))}
            {/* Front wall: everything below the near edge of the opening. */}
            <Image src={SPRITES.bowl} alt='' draggable={false} className='absolute inset-0 h-auto w-full [clip-path:inset(28%_0_0_0)]' />
            {hit && !hit.bad && (
              <span className='absolute inset-x-0 -top-7 text-center animate-[floatUp_600ms_ease-out_forwards] font-display text-lg font-extrabold text-[#2f9a76]'>
                +1
              </span>
            )}
          </span>
        </span>
        {drops
          .filter((d) => d.sink === undefined)
          .map((d) => (
            <span key={d.id} className='absolute -translate-x-1/2' style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${DROP_W}%` }}>
              <Image src={d.bad ? SPRITES.bone : SPRITES.fish} alt='' width={40} height={40} draggable={false} className='h-auto w-full' />
            </span>
          ))}
        {status === 'ready' && (
          <GameOverlay title='Catch the Fish' hint={`Drag the bowl. Catch ${TARGET} fish, dodge the bones.`} action='Start' onAction={start} />
        )}
        {status === 'lost' && <GameOverlay title='Splash!' hint={`You caught ${caught} fish`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
