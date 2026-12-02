'use client';

import basketballArt from '@/assets/images/hoop/basketball.webp';
import courtArt from '@/assets/images/hoop/court.webp';
import { SPRITES } from '@/assets/images/sprites';
import { HOOP_CLANK, HOOP_SWISH } from '@/utils/constants/sounds';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay, useGameSfx } from './GameShell';

const TARGET = 5;
const MAX_MISSES = 4;
// World units: the field is 100 wide and 133.3 tall (3:4), y pointing down.
const W = 100;
const H = 133.3;
const R = 4.6; // ball radius
const G = 190; // gravity
const RIM_Y = 46;
const RIM_FRONT = 63; // the rim's near edge, a small solid knob
const RIM_BACK = 83; // where the rim meets the backboard
const RIM_KNOB = 1.2;
const BOARD_X = 86;
const BOARD_TOP = 24;
const BOARD_BOTTOM = 52;
const FLOOR = H - 6;
/** Drag length (in world units) to launch speed. */
const POWER = 4.4;
const MAX_SPEED = 250;
const SHOT_TIMEOUT_S = 4.5;

type Ball = { x: number; y: number; vx: number; vy: number; spin: number };
type Shot = { scored: boolean; age: number; settled: number; touchedRim: boolean };

const startSpot = () => ({ x: 14 + Math.random() * 26, y: H - 20 - Math.random() * 14 });

/** Bounce a ball off a fixed point (a rim knob), keeping some of its speed. */
const bounceOffPoint = (b: Ball, px: number, py: number, radius: number) => {
  const dx = b.x - px;
  const dy = b.y - py;
  const dist = Math.hypot(dx, dy);
  if (dist >= R + radius || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  b.x = px + nx * (R + radius);
  b.y = py + ny * (R + radius);
  const dot = b.vx * nx + b.vy * ny;
  if (dot < 0) {
    b.vx -= 1.6 * dot * nx;
    b.vy -= 1.6 * dot * ny;
  }
  return true;
};

/** Steps the ball one tick: gravity, rim, backboard, walls and floor. Returns what it touched. */
const step = (b: Ball, dt: number) => {
  const prevY = b.y;
  b.vy += G * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.spin += b.vx * dt * 6;
  let rim = bounceOffPoint(b, RIM_FRONT, RIM_Y, RIM_KNOB);
  rim = bounceOffPoint(b, RIM_BACK, RIM_Y, RIM_KNOB) || rim;
  let board = false;
  if (b.x + R > BOARD_X && b.x < BOARD_X + 3 && b.y > BOARD_TOP && b.y < BOARD_BOTTOM && b.vx > 0) {
    b.x = BOARD_X - R;
    b.vx *= -0.65;
    board = true;
  }
  if (b.x < R) {
    b.x = R;
    b.vx = Math.abs(b.vx) * 0.6;
  }
  if (b.x > W - R) {
    b.x = W - R;
    b.vx = -Math.abs(b.vx) * 0.6;
  }
  let floor = false;
  if (b.y > FLOOR - R) {
    b.y = FLOOR - R;
    floor = b.vy > 30;
    b.vy = -b.vy * 0.55;
    b.vx *= 0.82;
  }
  // Through the hoop: crossing the rim line downwards between the two knobs.
  const through = prevY < RIM_Y && b.y >= RIM_Y && b.vy > 0 && b.x > RIM_FRONT + RIM_KNOB && b.x < RIM_BACK - RIM_KNOB;
  return { rim, board, floor, through };
};

/** Drag toward the hoop to aim (the dotted arc shows the throw), let go to shoot. Sink 5 before 4 misses. */
export const HoopGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const ballRef = useRef<HTMLSpanElement>(null);
  const ballArtRef = useRef<HTMLSpanElement>(null);
  const [ball, setBall] = useState<Ball>({ x: 27, y: 106, vx: 0, vy: 0, spin: 0 });
  const [aim, setAim] = useState<{ vx: number; vy: number } | null>(null);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [flash, setFlash] = useState<{ id: number; text: string } | null>(null);
  const [flying, setFlying] = useState(false);
  const sfx = useGameSfx();
  const fieldRef = useRef<HTMLDivElement>(null);
  const g = useRef({ ball: { ...startSpot(), vx: 0, vy: 0, spin: 0 } as Ball, shot: null as Shot | null, score: 0, misses: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      const s = g.current;
      const shot = s.shot;
      if (shot) {
        // Sub-steps keep a fast ball from tunnelling through the rim.
        for (let i = 0; i < 4; i++) {
          const hit = step(s.ball, dt / 4);
          if (hit.rim && !shot.touchedRim) {
            shot.touchedRim = true;
            sfx(HOOP_CLANK, 0.7);
          } else if (hit.board) sfx(HOOP_CLANK, 0.4);
          if (hit.through && !shot.scored) {
            shot.scored = true;
            s.score++;
            setScore(s.score);
            sfx(HOOP_SWISH);
            setFlash({ id: now, text: shot.touchedRim ? 'Nice!' : 'Swish!' });
          }
        }
        shot.age += dt;
        const resting = s.ball.y >= FLOOR - R - 0.5 && Math.abs(s.ball.vy) < 25;
        shot.settled = resting ? shot.settled + dt : 0;
        // The shot is over once the ball has settled on the floor or the clock runs out.
        if (shot.settled > 0.35 || shot.age > SHOT_TIMEOUT_S || (shot.scored && s.ball.y > FLOOR - R - 1)) {
          if (!shot.scored) s.misses++;
          s.shot = null;
          setFlying(false);
          s.ball = { ...startSpot(), vx: 0, vy: 0, spin: 0 };
          setBall({ ...s.ball });
          setScore(s.score);
          setMisses(s.misses);
          if (s.score >= TARGET) {
            setStatus('won');
            onWin();
            return;
          }
          if (s.misses >= MAX_MISSES) {
            setStatus('lost');
            return;
          }
        }
        if (ballRef.current) ballRef.current.style.transform = `translate3d(${s.ball.x}%, ${(s.ball.y / H) * 100}%, 0)`;
        if (ballArtRef.current) ballArtRef.current.style.transform = `translate(-50%, -50%) rotate(${s.ball.spin}deg)`;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, onWin, sfx]);

  const toWorld = (clientX: number, clientY: number) => {
    const r = fieldRef.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
  };

  const launch = (p: { x: number; y: number }) => {
    const from = drag.current!;
    let vx = (p.x - from.x) * POWER;
    let vy = (p.y - from.y) * POWER;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_SPEED) {
      vx *= MAX_SPEED / speed;
      vy *= MAX_SPEED / speed;
    }
    return { vx, vy };
  };

  const onDown = (e: React.PointerEvent) => {
    if (status !== 'playing' || g.current.shot) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = toWorld(e.clientX, e.clientY);
    setAim({ vx: 0, vy: 0 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setAim(launch(toWorld(e.clientX, e.clientY)));
  };
  const onUp = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const v = launch(toWorld(e.clientX, e.clientY));
    drag.current = null;
    setAim(null);
    // A tiny drag is a stray tap, not a throw.
    if (Math.hypot(v.vx, v.vy) < 40 || v.vy > -20) return;
    const s = g.current;
    s.ball = { ...s.ball, vx: v.vx, vy: v.vy };
    s.shot = { scored: false, age: 0, settled: 0, touchedRim: false };
    setFlying(true);
  };

  const start = () => {
    g.current = { ball: { ...startSpot(), vx: 0, vy: 0, spin: 0 }, shot: null, score: 0, misses: 0 };
    setBall({ ...g.current.ball });
    setScore(0);
    setMisses(0);
    setFlash(null);
    setFlying(false);
    setStatus('playing');
  };

  // Dotted preview of the throw (free flight only, no bounces), so aiming feels exact.
  const preview: Array<{ x: number; y: number }> = [];
  if (aim && Math.hypot(aim.vx, aim.vy) > 20) {
    const p = { ...ball, vx: aim.vx, vy: aim.vy };
    for (let i = 0; i < 24; i++) {
      for (let k = 0; k < 4; k++) {
        p.vy += G * 0.0125;
        p.x += p.vx * 0.0125;
        p.y += p.vy * 0.0125;
      }
      if (p.y > FLOOR) break;
      preview.push({ x: p.x, y: p.y });
    }
  }

  const pct = (x: number, y: number) => ({ left: `${x}%`, top: `${(y / H) * 100}%` });

  return (
    <div>
      <GameHud left={`Baskets ${score}/${TARGET}`} right={`Misses ${misses}/${MAX_MISSES}`} />
      <div
        ref={fieldRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null;
          setAim(null);
        }}
        className='relative aspect-[3/4] w-full cursor-grab touch-none select-none overflow-hidden rounded-[20px] bg-[#f6e7cf]'
      >
        {/* Gym, floor, pole, backboard and the back of the rim: everything behind the ball. */}
        <Image src={courtArt} alt='' fill sizes='(max-width: 640px) 100vw, 480px' className='pointer-events-none object-fill' priority />
        {preview.map((p, i) => (
          <span
            key={i}
            className='absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#fff9da] bg-[#fff9e4] shadow-[0_1px_3px_#40777860]'
            style={{ ...pct(p.x, p.y), opacity: 1 - i / 26 }}
          />
        ))}
        <span
          ref={ballRef}
          className='pointer-events-none absolute inset-0 will-change-transform'
          style={{ transform: `translate3d(${ball.x}%, ${(ball.y / H) * 100}%, 0)` }}
        >
          <span
            ref={ballArtRef}
            className='absolute left-0 top-0 rounded-full shadow-[1px_3px_3px_#6b3a1a40]'
            style={{ width: `${R * 2}%`, transform: 'translate(-50%, -50%)' }}
          >
            <Image src={basketballArt} alt='' draggable={false} className='block h-auto w-full' />
          </span>
        </span>
        {/* Net and the front of the rim drawn over the ball, so a make visibly drops through. */}
        <svg viewBox={`0 0 ${W} ${H}`} className='pointer-events-none absolute inset-0 h-full w-full' aria-hidden='true'>
          <g fill='none' strokeLinecap='round' strokeLinejoin='round'>
            {/* Curved diamond cords taper toward the soft open bottom of the net. */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const top = RIM_FRONT + (i / 6) * (RIM_BACK - RIM_FRONT);
              const bottom = RIM_FRONT + 4 + (i / 6) * (RIM_BACK - RIM_FRONT - 8);
              return (
                <g key={i}>
                  <path d={`M${top} ${RIM_Y + 1} Q${top} ${RIM_Y + 6} ${bottom} ${RIM_Y + 12}`} stroke='#497e7b' strokeWidth={0.85} opacity={0.3} />
                  <path d={`M${top} ${RIM_Y + 1} Q${top} ${RIM_Y + 6} ${bottom} ${RIM_Y + 12}`} stroke='#fff9e4' strokeWidth={0.48} />
                  {i < 6 && (
                    <path
                      d={`M${top} ${RIM_Y + 1} Q${top + 3} ${RIM_Y + 5} ${bottom + 2} ${RIM_Y + 8} L${bottom + 2} ${RIM_Y + 12}`}
                      stroke='#fff9e4'
                      strokeWidth={0.42}
                    />
                  )}
                </g>
              );
            })}
            <path
              d={`M65 ${RIM_Y + 5} Q73 ${RIM_Y + 7} 81 ${RIM_Y + 5} M66.5 ${RIM_Y + 9} Q73 ${RIM_Y + 10.5} 79.5 ${RIM_Y + 9} M67 ${RIM_Y + 12} Q73 ${RIM_Y + 13.5} 79 ${RIM_Y + 12}`}
              stroke='#fff9e4'
              strokeWidth={0.5}
            />
            <path d={`M${RIM_FRONT - RIM_KNOB} ${RIM_Y} A11.2 2.4 0 0 0 ${RIM_BACK + RIM_KNOB} ${RIM_Y}`} stroke='#ac4322' strokeWidth={1.9} />
            <path
              d={`M${RIM_FRONT - RIM_KNOB} ${RIM_Y - 0.25} A11.2 2.4 0 0 0 ${RIM_BACK + RIM_KNOB} ${RIM_Y - 0.25}`}
              stroke='#ff9349'
              strokeWidth={1.25}
            />
            <path d={`M${RIM_FRONT} ${RIM_Y + 0.4} Q73 ${RIM_Y + 3.5} ${RIM_BACK} ${RIM_Y + 0.4}`} stroke='#ffcf89' strokeWidth={0.35} />
          </g>
        </svg>
        <Image
          src={SPRITES['kitten-head']}
          alt=''
          draggable={false}
          className='pointer-events-none absolute bottom-[1.5%] left-[2%] h-auto w-[19%]'
        />
        {flash && (
          <span
            key={flash.id}
            className='pointer-events-none absolute inset-x-0 top-[12%] motion-safe:animate-[floatUp_800ms_ease-out_forwards] text-center font-display text-2xl font-extrabold text-[#b94326] [text-shadow:0_2px_0_#fff6dc]'
          >
            {flash.text}
          </span>
        )}
        {status === 'playing' && !aim && !flying && (
          <span className='pointer-events-none absolute inset-x-0 top-[4%] text-center mx-auto w-fit rounded-full bg-[#fff8e8]/95 px-3 py-1.5 text-xs font-bold text-[#345d5a] shadow-sm'>
            Drag toward the hoop, let go to shoot
          </span>
        )}
        {status === 'ready' && (
          <GameOverlay title='Hoop Shot' hint={`Drag to aim, release to shoot. Sink ${TARGET} baskets.`} action='Start' onAction={start} />
        )}
        {status === 'lost' && <GameOverlay title='Out of shots!' hint={`You sank ${score} of ${TARGET}`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
