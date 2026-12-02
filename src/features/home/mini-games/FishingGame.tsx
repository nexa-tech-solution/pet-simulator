'use client';

import { SPRITES } from '@/assets/images/sprites';
import { FISHING_BITE, FISHING_CATCH, FISHING_SPLASH } from '@/utils/constants/sounds';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay, useGameSfx } from './GameShell';

// World units = SVG units: the field is 100 wide and 133.3 tall (3:4).
const W = 100;
const H = 133.3;
const PIVOT = { x: 50, y: 25 };
const REST = 7; // line length while swinging
const SWING_DEG = 70;
const SHOOT_SPEED = 100;
const EMPTY_REEL = 150;
const GOAL = 250;
const ROUND_S = 50;

type Kind = 'small' | 'big' | 'treasure' | 'junk';
type Item = { id: number; kind: Kind; x: number; y: number; vx: number };
/** Value, how heavy it is to reel in (higher is slower), grab radius and drawn width. */
const KINDS: Record<Kind, { value: number; weight: number; r: number; w: number; src: string }> = {
  small: { value: 20, weight: 1.2, r: 4.5, w: 11, src: SPRITES.fish.src },
  big: { value: 60, weight: 2.7, r: 7.5, w: 20, src: SPRITES.fish.src },
  treasure: { value: 120, weight: 1.9, r: 4.5, w: 10, src: SPRITES.star.src },
  junk: { value: 5, weight: 3.3, r: 5, w: 13, src: SPRITES.bone.src },
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const spawn = (): Item[] => {
  let id = 0;
  const swim = (kind: Kind, n: number, y0: number, y1: number, speed: number) =>
    Array.from({ length: n }, () => ({
      id: id++,
      kind,
      x: rand(10, 90),
      y: rand(y0, y1),
      vx: (Math.random() < 0.5 ? -1 : 1) * rand(speed * 0.6, speed),
    }));
  // Seabed items get their own slots across the floor, so they never pile on each other.
  const slots = [10, 26, 42, 58, 74, 90].sort(() => Math.random() - 0.5);
  const bed = (kind: Kind, n: number) =>
    Array.from({ length: n }, () => ({ id: id++, kind, x: slots.pop()! + rand(-3, 3), y: rand(115, 123), vx: 0 }));
  return [...swim('small', 5, 44, 82, 14), ...swim('big', 3, 74, 104, 7), ...bed('treasure', 2), ...bed('junk', 3)];
};

/**
 * Gold-miner style fishing: the hook swings under the boat; tap to drop it along the swing.
 * Whatever it hooks is reeled in, heavy catches slowly. Score 250 before the time runs out.
 */
export const FishingGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [items, setItems] = useState<Item[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_S);
  const [flash, setFlash] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const sfx = useGameSfx();
  const line = useRef<SVGLineElement>(null);
  const hook = useRef<SVGGElement>(null);
  const itemEls = useRef(new Map<number, SVGGElement>());
  const g = useRef({
    t: 0,
    angle: 0,
    len: REST,
    phase: 'swing' as 'swing' | 'out' | 'back',
    reel: EMPTY_REEL,
    caught: null as Item | null,
    items: [] as Item[],
    score: 0,
    end: 0,
  });

  useEffect(() => {
    if (status !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      const s = g.current;
      if (s.phase === 'swing') {
        s.t += dt;
        s.angle = Math.sin(s.t * 1.8) * SWING_DEG * (Math.PI / 180);
      }
      const tipOf = (len: number) => ({ x: PIVOT.x + Math.sin(s.angle) * len, y: PIVOT.y + Math.cos(s.angle) * len });

      for (const it of s.items) {
        if (it === s.caught || !it.vx) continue;
        it.x += it.vx * dt;
        if (it.x < 6 || it.x > 94) it.vx *= -1;
      }

      if (s.phase === 'out') {
        s.len += SHOOT_SPEED * dt;
        const tip = tipOf(s.len);
        const hit = s.items.find((it) => Math.hypot(it.x - tip.x, it.y - tip.y) < KINDS[it.kind].r + 1.5);
        if (hit) {
          s.caught = hit;
          s.reel = EMPTY_REEL / KINDS[hit.kind].weight / 1.3;
          s.phase = 'back';
          sfx(FISHING_BITE);
        } else if (tip.x < 2 || tip.x > W - 2 || tip.y > H - 3) {
          s.reel = EMPTY_REEL;
          s.phase = 'back';
        }
      } else if (s.phase === 'back') {
        s.len -= s.reel * dt;
        if (s.len <= REST) {
          s.len = REST;
          s.phase = 'swing';
          if (s.caught) {
            const got = s.caught;
            s.items = s.items.filter((it) => it !== got);
            s.caught = null;
            s.score += KINDS[got.kind].value;
            sfx(FISHING_CATCH, got.kind === 'junk' ? 0.4 : 1);
            setItems(s.items);
            setScore(s.score);
            setFlash({ id: now, text: `+${KINDS[got.kind].value}`, good: got.kind !== 'junk' });
          }
        }
      }

      const tip = tipOf(s.len);
      if (s.caught) {
        s.caught.x = tip.x;
        s.caught.y = tip.y + KINDS[s.caught.kind].r * 0.6;
      }
      // Moving parts are written straight to the SVG, so the frame never waits on React.
      line.current?.setAttribute('x2', String(tip.x));
      line.current?.setAttribute('y2', String(tip.y));
      hook.current?.setAttribute('transform', `translate(${tip.x} ${tip.y}) rotate(${(-s.angle * 180) / Math.PI})`);
      for (const it of s.items) {
        const el = itemEls.current.get(it.id);
        const flip = it === s.caught ? 1 : it.vx > 0 ? -1 : 1;
        el?.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${flip} 1)`);
      }

      const left = Math.max(0, (s.end - now) / 1000);
      setTimeLeft(left);
      if (s.score >= GOAL) {
        setStatus('won');
        onWin();
        return;
      }
      if (left === 0 || (!s.items.length && s.phase === 'swing')) {
        setStatus('lost');
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, onWin, sfx]);

  const drop = () => {
    if (status !== 'playing' || g.current.phase !== 'swing') return;
    g.current.phase = 'out';
    sfx(FISHING_SPLASH, 0.7);
  };

  const start = () => {
    const fresh = spawn();
    g.current = {
      t: 0,
      angle: 0,
      len: REST,
      phase: 'swing',
      reel: EMPTY_REEL,
      caught: null,
      items: fresh,
      score: 0,
      end: performance.now() + ROUND_S * 1000,
    };
    setItems(fresh);
    setScore(0);
    setTimeLeft(ROUND_S);
    setFlash(null);
    setStatus('playing');
  };

  return (
    <div>
      <GameHud left={`Score ${score}/${GOAL}`} right={<span className={timeLeft < 10 ? 'text-[#e5483b]' : ''}>{Math.ceil(timeLeft)}s</span>} />
      <div className='relative aspect-[3/4] w-full touch-none select-none overflow-hidden rounded-[20px]'>
        <svg viewBox={`0 0 ${W} ${H}`} className='absolute inset-0 h-full w-full' aria-hidden='true'>
          <defs>
            <linearGradient id='fish-sky' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0' stopColor='#bfe6ff' />
              <stop offset='1' stopColor='#e3f4ff' />
            </linearGradient>
            <linearGradient id='fish-sea' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0' stopColor='#5cc3ee' />
              <stop offset='0.6' stopColor='#2f8fd0' />
              <stop offset='1' stopColor='#1f6fae' />
            </linearGradient>
          </defs>
          <rect width={W} height={30} fill='url(#fish-sky)' />
          <rect y={28} width={W} height={H - 28} fill='url(#fish-sea)' />
          <path d='M0 28 Q 12.5 26 25 28 T 50 28 T 75 28 T 100 28 V 31 H 0 Z' fill='#8fd8f7' opacity='0.7' />
          {/* Light rays and seabed */}
          <path d='M20 30 L8 133 L22 133 Z M62 30 L58 133 L72 133 Z' fill='#fff' opacity='0.06' />
          <path d={`M0 ${H - 12} Q 20 ${H - 18} 40 ${H - 13} T 80 ${H - 14} T 100 ${H - 12} V ${H} H 0 Z`} fill='#f2d49b' />
          <path d={`M0 ${H - 6} Q 30 ${H - 10} 60 ${H - 6} T 100 ${H - 7} V ${H} H 0 Z`} fill='#e5bf7d' />
          <path
            d={`M10 ${H - 12} q -2 -8 1 -14 M13 ${H - 12} q 3 -7 0 -12 M88 ${H - 13} q -2 -9 2 -15`}
            stroke='#3fae6a'
            strokeWidth='1.6'
            fill='none'
            strokeLinecap='round'
          />

          {items.map((it) => {
            const k = KINDS[it.kind];
            return (
              <g
                key={it.id}
                ref={(el) => {
                  if (el) itemEls.current.set(it.id, el);
                  else itemEls.current.delete(it.id);
                }}
                transform={`translate(${it.x} ${it.y})`}
              >
                {it.kind === 'treasure' && <circle r={k.w * 0.55} fill='#fff6b0' opacity='0.35' />}
                <image
                  href={k.src}
                  x={-k.w / 2}
                  y={-k.w * 0.4}
                  width={k.w}
                  height={k.w * 0.8}
                  preserveAspectRatio='xMidYMid meet'
                  style={it.kind === 'big' ? { filter: 'hue-rotate(-25deg) saturate(1.2)' } : undefined}
                />
              </g>
            );
          })}

          {/* Boat with the pet fishing off its side */}
          <path d='M33 22 H67 L62 30 H38 Z' fill='#b5683a' />
          <path d='M33 22 H67 L66 24 H34 Z' fill='#d98a52' />
          <image href={SPRITES['kitten-head'].src} x={39} y={6} width={18} height={18} />
          <line ref={line} x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x} y2={PIVOT.y + REST} stroke='#fff' strokeWidth='0.5' />
          <circle cx={PIVOT.x} cy={PIVOT.y} r='1.4' fill='#6b4a2f' />
          <g ref={hook} transform={`translate(${PIVOT.x} ${PIVOT.y + REST})`}>
            <path d='M0 -1 V2.6 Q0 5 2.2 4.6 Q3.6 4.2 3.2 2.6' stroke='#cfd6e2' strokeWidth='0.9' fill='none' strokeLinecap='round' />
            <circle r='1.2' fill='#e5483b' />
          </g>
        </svg>
        {flash && (
          <span
            key={flash.id}
            className={`pointer-events-none absolute inset-x-0 top-[3%] animate-[floatUp_800ms_ease-out_forwards] text-center font-display text-3xl font-extrabold ${
              flash.good ? 'text-[#2f9a76]' : 'text-[#8a5a33]'
            }`}
          >
            {flash.text}
          </span>
        )}
        <button type='button' aria-label='Drop the hook' onPointerDown={drop} className='absolute inset-0 cursor-pointer' />
        {status === 'ready' && (
          <GameOverlay
            title='Pet Fishing'
            hint={`Tap to drop the hook as it swings. Big fish are slow to reel in. Score ${GOAL}.`}
            action='Start'
            onAction={start}
          />
        )}
        {status === 'lost' && <GameOverlay title='Time’s up!' hint={`You scored ${score} of ${GOAL}`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
