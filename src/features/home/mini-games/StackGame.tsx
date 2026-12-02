'use client';

import { SPRITES } from '@/assets/images/sprites';
import { STACK_DROP, STACK_PERFECT } from '@/utils/constants/sounds';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay, useGameSfx } from './GameShell';

const TARGET = 12;
const LAYER_H = 7; // % of field height
const START_W = 56; // % of field width
const VISIBLE = 9; // layers kept on screen; older ones scroll off the bottom
/** A drop this close to the layer below snaps on and keeps its full width. */
const PERFECT = 2.5;
const LAYER_COLORS = ['#f9c6d3', '#ffe08a', '#b9e6c9', '#c9d8ff', '#ffd0a8', '#e3c9ff'];

type Layer = { x: number; w: number };
type Scrap = Layer & { id: number; top: number; dir: number; color: string };

const CakeScrap = ({ piece }: { piece: Scrap }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const animation = ref.current?.animate(
      [
        { transform: 'translate3d(0, -50%, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate3d(${piece.dir * 80}px, 240px, 0) rotate(${piece.dir * 65}deg)`, opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
    );
    return () => animation?.cancel();
  }, [piece]);
  return (
    <span
      ref={ref}
      className='pointer-events-none absolute rounded-lg border-t-4 border-[#fff9ed] shadow-md'
      style={{
        left: `${piece.x}%`,
        top: `${piece.top}%`,
        width: `${piece.w}%`,
        height: `${LAYER_H}%`,
        background: `linear-gradient(${piece.color} 45%,#fff0cc 45%,#fff0cc 65%,#eac08b 65%)`,
      }}
    />
  );
};

/** Tap to drop each sliding layer onto the cake. What hangs over the edge falls off. Stack 12 to win. */
export const StackGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [layers, setLayers] = useState<Layer[]>([]);
  const movingRef = useRef<HTMLSpanElement>(null);
  const locked = useRef(false);
  const [scrap, setScrap] = useState<Scrap | null>(null);
  const newestRef = useRef<HTMLSpanElement>(null);
  const [perfect, setPerfect] = useState(0);
  const sfx = useGameSfx();
  const slide = useRef({ x: 0, dir: 1, w: START_W });

  const placed = Math.max(0, layers.length - 1);

  useEffect(() => {
    if (status !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      const s = slide.current;
      const speed = 38 + placed * 4;
      s.x += s.dir * speed * dt;
      if (s.x <= 0 || s.x + s.w >= 100) {
        s.dir *= -1;
        s.x = Math.max(0, Math.min(100 - s.w, s.x));
      }
      if (movingRef.current) movingRef.current.style.transform = `translate3d(${s.x}%, 0, 0)`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, placed]);

  useEffect(() => {
    if (layers.length < 2) return;
    // Only the newly placed slice falls. Existing slices ease down as the camera climbs.
    const el = newestRef.current;
    if (!el) return;
    const destination = el.style.transform;
    const animation = el.animate([{ transform: `${destination} translateY(-85%)` }, { transform: destination }], {
      duration: 160,
      easing: 'cubic-bezier(.2,.7,.4,1)',
    });
    return () => animation.cancel();
  }, [layers]);

  const start = () => {
    const base = { x: (100 - START_W) / 2, w: START_W };
    setLayers([base]);
    slide.current = { x: 0, dir: 1, w: START_W };
    locked.current = false;
    setPerfect(0);
    setScrap(null);
    setStatus('playing');
  };

  const drop = () => {
    if (status !== 'playing' || locked.current) return;
    const below = layers[layers.length - 1];
    const x = slide.current.x;
    let next: Layer;
    if (Math.abs(x - below.x) <= PERFECT) {
      next = { ...below };
      setPerfect((p) => p + 1);
      sfx(STACK_PERFECT, 0.8);
    } else {
      const left = Math.max(x, below.x);
      const right = Math.min(x + slide.current.w, below.x + below.w);
      if (right - left <= 0) {
        sfx(STACK_DROP);
        locked.current = true;
        setStatus('lost');
        return;
      }
      next = { x: left, w: right - left };
      const cutLeft = x < below.x;
      setScrap({
        id: performance.now(),
        x: cutLeft ? x : right,
        w: slide.current.w - next.w,
        top: 92 - (Math.min(layers.length, VISIBLE) + 1) * LAYER_H,
        dir: cutLeft ? -1 : 1,
        color: LAYER_COLORS[layers.length % LAYER_COLORS.length],
      });
      sfx(STACK_DROP);
    }
    const all = [...layers, next];
    setLayers(all);
    if (all.length - 1 >= TARGET) {
      locked.current = true;
      setStatus('won');
      onWin();
      return;
    }
    // The next layer enters from whichever side is further away, at the width that is left.
    const fromLeft = next.x > 50 - next.w / 2;
    slide.current = { x: fromLeft ? 0 : 100 - next.w, dir: fromLeft ? 1 : -1, w: next.w };
    if (movingRef.current) movingRef.current.style.transform = `translate3d(${slide.current.x}%, 0, 0)`;
  };

  const displayLayers =
    status === 'ready'
      ? [
          { x: 22, w: 56 },
          { x: 24, w: 52 },
          { x: 25, w: 49 },
          { x: 27, w: 46 },
        ]
      : layers;
  const shown = displayLayers.slice(-VISIBLE);
  const layerTop = (i: number) => 92 - (i + 1) * LAYER_H;

  return (
    <div>
      <GameHud left={`Layers ${placed}/${TARGET}`} right='Tap to drop' />
      <div className='relative aspect-[3/4] w-full overflow-hidden rounded-[20px] bg-[radial-gradient(ellipse_at_25%_15%,#fff9f1,transparent_50%),linear-gradient(160deg,#ffdce8,#e4d9f8)]'>
        <button
          type='button'
          aria-label='Drop the layer'
          onPointerDown={drop}
          onKeyDown={(e) => e.key === ' ' && drop()}
          className='absolute inset-0 block cursor-pointer touch-none select-none'
        >
          <span className='absolute inset-x-[5%] bottom-[1%] h-[12%] rounded-[50%] bg-[#b8a0cb]/25 blur-lg' />
          <span className='absolute inset-x-[8%] bottom-[3%] h-[6%] rounded-[50%] border-t-4 border-white bg-linear-to-b from-[#fff9fc] to-[#c8a6d7] shadow-[0_8px_0_#ac88bd,0_15px_20px_#a57ab544]' />
          <span className='pointer-events-none absolute left-[8%] top-[19%] h-3 w-3 rotate-12 rounded-sm bg-white/70' />
          <span className='pointer-events-none absolute right-[10%] top-[35%] h-2 w-2 -rotate-12 rounded-sm bg-white/70' />
          <span className='absolute inset-x-0 top-[5%] text-center text-xs font-extrabold tracking-[0.25em] text-[#a56c98]'>PATISSERIE • PETIT</span>
          {shown.map((l, i) => (
            <span
              key={displayLayers.length - shown.length + i}
              ref={i === shown.length - 1 ? newestRef : undefined}
              className='absolute overflow-hidden transition-transform duration-200 rounded-[12px] border-t-2 border-white/80 shadow-[inset_0_-7px_0_#a85e7b33,0_5px_8px_#86506c22]'
              style={{
                left: `${l.x}%`,
                width: `${l.w}%`,
                top: 0,
                transform: `translate3d(0, ${(layerTop(i) / LAYER_H) * 100}%, 0)`,
                height: `${LAYER_H}%`,
                background: `linear-gradient(180deg, #fff9ed 0%, #fff9ed 20%, ${LAYER_COLORS[(displayLayers.length - shown.length + i) % LAYER_COLORS.length]} 22%, ${LAYER_COLORS[(displayLayers.length - shown.length + i) % LAYER_COLORS.length]} 48%, #fff0cc 50%, #eac08b 78%, #fff0cc 80%)`,
              }}
            />
          ))}
          {scrap && <CakeScrap key={scrap.id} piece={scrap} />}
          {status === 'playing' && (
            <span ref={movingRef} className='pointer-events-none absolute inset-0 will-change-transform'>
              <span
                className='absolute left-0 overflow-hidden rounded-[12px] border-t-2 border-white/90 shadow-[inset_0_-6px_0_#a85e7b33,0_10px_12px_#86506c33]'
                style={{
                  width: `${layers[layers.length - 1]?.w ?? START_W}%`,
                  top: `${layerTop(shown.length) - 6}%`,
                  height: `${LAYER_H}%`,
                  background: `linear-gradient(180deg,#fff9ed 20%,${LAYER_COLORS[layers.length % LAYER_COLORS.length]} 22%,${LAYER_COLORS[layers.length % LAYER_COLORS.length]} 48%,#fff0cc 50%,#eac08b 78%,#fff0cc 80%)`,
                }}
              />
            </span>
          )}
          {status === 'won' && (
            <Image
              src={SPRITES['kitten-head']}
              alt=''
              draggable={false}
              className='absolute h-auto w-[18%] -translate-x-1/2'
              style={{ left: `${shown[shown.length - 1].x + shown[shown.length - 1].w / 2}%`, top: `${layerTop(shown.length - 1) - 13}%` }}
            />
          )}
          {perfect > 0 && status === 'playing' && (
            <span
              key={perfect}
              className='absolute inset-x-0 top-[8%] motion-safe:animate-[floatUp_700ms_ease-out_forwards] text-center font-display text-xl font-extrabold text-[#e5483b]'
            >
              Perfect!
            </span>
          )}
        </button>
        {status === 'ready' && (
          <GameOverlay title='Treat Stack' hint={`Tap to drop each layer. Stack ${TARGET} without missing.`} action='Start' onAction={start} />
        )}
        {status === 'lost' && <GameOverlay title='Splat!' hint={`You stacked ${placed} layers`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
