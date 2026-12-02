'use client';

import CAR_BLUE from '@/assets/images/race/toy-sky.svg';
import CAR_GREEN from '@/assets/images/race/toy-mint.svg';
import CAR_RED from '@/assets/images/race/toy-coral.svg';
import CAR_YELLOW from '@/assets/images/race/toy-honey.svg';
import GEM from '@/assets/images/race/gem.svg';
import { SPRITES } from '@/assets/images/sprites';
import { isGameMusicEnabled, soundVolume } from '@/store/settings.store';
import { RACE_BOOST, RACE_CRASH, RACE_ENGINE, RACE_GEM } from '@/utils/constants/sounds';
import { useAtomValue } from 'jotai';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay, useGameSfx } from './GameShell';

const TARGET = 15;
const LANES = 3;
// Field units are % of the field: x across its width, y down its height.
const ROAD_X = 12;
const LANE_W = (100 - ROAD_X * 2) / LANES;
const CAR_W = 17;
const CAR_H = 19;
const PLAYER_Y = 80;
const SPAWN_GAP = 42;
const TRAFFIC = [CAR_BLUE, CAR_YELLOW, CAR_GREEN];
const GEM_W = 11;
const GEM_CHANCE = 0.35;
const BOOST_S = 3;
const BOOST_SPEED = 1.7;

type Car = { id: number; lane: number; y: number; look: number };
type Gem = { id: number; lane: number; y: number };

const laneX = (lane: number) => ROAD_X + LANE_W * (lane + 0.5);
/** Starts gentle and speeds up with every car passed, so the last few are the hard ones. */
const speedFor = (passed: number) => 42 + passed * 3.5;

/**
 * Steer between three lanes and dodge the traffic. Pass 15 cars to win.
 * A diamond gives a few seconds of boost: faster, and the car smashes through traffic instead of crashing.
 */
export const RaceGame = ({ onWin }: { onWin: () => void }) => {
  const [status, setStatus] = useState<'ready' | 'playing' | 'lost' | 'won'>('ready');
  const [lane, setLane] = useState(1);
  const [cars, setCars] = useState<Car[]>([]);
  const [passed, setPassed] = useState(0);
  const [gems, setGems] = useState<Gem[]>([]);
  const [boosting, setBoosting] = useState(false);
  const carRefs = useRef(new Map<number, HTMLSpanElement>());
  const gemRefs = useRef(new Map<number, HTMLSpanElement>());
  const roadRefs = useRef(new Map<number, HTMLSpanElement>());
  const playerRef = useRef<HTMLSpanElement>(null);
  const state = useRef({ lane: 1, cars: [] as Car[], gems: [] as Gem[], passed: 0, id: 0, offset: 0, boost: 0 });
  const soundOn = useAtomValue(isGameMusicEnabled);
  const volume = useAtomValue(soundVolume);
  const engine = useRef<HTMLAudioElement | null>(null);
  const sfx = useGameSfx();

  // Engine hum runs only while racing; its pitch follows the speed in the loop below.
  useEffect(() => {
    if (status !== 'playing' || !soundOn) return;
    const audio = (engine.current ??= Object.assign(new Audio(RACE_ENGINE), { loop: true, preservesPitch: false }));
    audio.volume = volume * 0.35;
    void audio.play().catch((error) => console.debug('[RaceGame] engine skipped:', error));
    return () => audio.pause();
  }, [status, soundOn, volume]);

  useEffect(() => {
    if (status !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 1000;
      last = now;
      const s = state.current;
      const previousCars = s.cars.map((c) => c.id).join();
      const previousGems = s.gems.map((g) => g.id).join();
      const previousPassed = s.passed;
      const wasBoosting = s.boost > 0;
      s.boost = Math.max(0, s.boost - dt);
      const speed = speedFor(s.passed) * (s.boost > 0 ? BOOST_SPEED : 1);
      if (engine.current) engine.current.playbackRate = 0.8 + speed / 110;
      s.offset = (s.offset + speed * dt) % 20;
      s.cars = s.cars.map((c) => ({ ...c, y: c.y + speed * dt }));
      s.gems = s.gems.map((g) => ({ ...g, y: g.y + speed * dt }));

      let crashed = false;
      s.cars = s.cars.filter((c) => {
        if (c.lane !== s.lane || Math.abs(c.y - PLAYER_Y) >= CAR_H * 0.85) return true;
        // Boosting rams the car off the road and still counts it as passed.
        if (s.boost > 0) {
          s.passed++;
          sfx(RACE_CRASH, 0.5);
          return false;
        }
        crashed = true;
        return true;
      });
      s.gems = s.gems.filter((g) => {
        if (g.lane !== s.lane || Math.abs(g.y - PLAYER_Y) >= CAR_H * 0.7) return true;
        s.boost = BOOST_S;
        sfx(RACE_GEM);
        sfx(RACE_BOOST, 0.8);
        return false;
      });
      const gone = s.cars.filter((c) => c.y > 100 + CAR_H);
      s.passed += gone.length;
      s.cars = s.cars.filter((c) => c.y <= 100 + CAR_H);
      s.gems = s.gems.filter((g) => g.y <= 100 + CAR_H);
      // One car per row, so there is always an open lane to steer into; a diamond may sit in another lane.
      const lastCar = s.cars[s.cars.length - 1];
      if (!lastCar || lastCar.y > SPAWN_GAP) {
        const carLane = Math.floor(Math.random() * LANES);
        s.cars.push({ id: s.id++, lane: carLane, y: -CAR_H, look: Math.floor(Math.random() * TRAFFIC.length) });
        if (s.boost === 0 && Math.random() < GEM_CHANCE) {
          s.gems.push({ id: s.id++, lane: (carLane + 1 + Math.floor(Math.random() * (LANES - 1))) % LANES, y: -CAR_H });
        }
      }

      for (const c of s.cars) {
        const el = carRefs.current.get(c.id);
        if (el) el.style.transform = `translate3d(0, ${((c.y - CAR_H / 2) / CAR_H) * 100}%, 0)`;
      }
      for (const gem of s.gems) {
        const el = gemRefs.current.get(gem.id);
        if (el) el.style.transform = `translate3d(${laneX(gem.lane)}%, ${gem.y}%, 0)`;
      }
      for (const el of roadRefs.current.values()) el.style.transform = `translate3d(-50%, ${(s.offset / 120) * 100}%, 0)`;
      if (previousCars !== s.cars.map((c) => c.id).join()) setCars([...s.cars]);
      if (previousGems !== s.gems.map((gem) => gem.id).join()) setGems([...s.gems]);
      if (wasBoosting !== s.boost > 0) setBoosting(s.boost > 0);
      if (previousPassed !== s.passed) setPassed(s.passed);
      if (crashed) {
        sfx(RACE_CRASH);
        setStatus('lost');
        return;
      }
      if (s.passed >= TARGET) {
        setStatus('won');
        onWin();
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, onWin, sfx]);

  const steer = (dir: -1 | 1) => {
    if (status !== 'playing') return;
    const next = Math.min(LANES - 1, Math.max(0, state.current.lane + dir));
    state.current.lane = next;
    setLane(next);
    if (playerRef.current)
      playerRef.current.style.transform = `translate3d(${((laneX(next) - laneX(1)) / CAR_W) * 100}%, ${((PLAYER_Y - CAR_H / 2) / CAR_H) * 100}%, 0)`;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') steer(-1);
      if (e.key === 'ArrowRight') steer(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const start = () => {
    state.current = { lane: 1, cars: [], gems: [], passed: 0, id: 0, offset: 0, boost: 0 };
    setLane(1);
    setCars([]);
    setGems([]);
    setBoosting(false);
    setPassed(0);
    setStatus('playing');
  };

  const carStyle = (x: number, y: number) => ({
    left: `${x - CAR_W / 2}%`,
    top: 0,
    width: `${CAR_W}%`,
    height: `${CAR_H}%`,
    transform: `translate3d(0, ${((y - CAR_H / 2) / CAR_H) * 100}%, 0)`,
  });

  return (
    <div>
      <GameHud
        left={`Cars ${passed}/${TARGET}`}
        right={boosting ? <span className='font-extrabold text-[#e5483b]'>BOOST!</span> : 'Diamond = 3s boost'}
      />
      <div className='relative aspect-[3/4] w-full touch-none select-none overflow-hidden rounded-[20px] bg-[linear-gradient(90deg,#6db89c,#b8e99e_12%,#b8e99e_88%,#6db89c)]'>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className='pointer-events-none absolute h-[8%] w-[12%] rounded-full bg-[radial-gradient(circle_at_30%_25%,#e5f5a6,#90cc8d_50%,#539e82)] shadow-[2px_5px_0_#4a97794d,inset_0_2px_2px_#f0ffd5]'
            style={{ left: i % 2 === 0 ? '-5%' : '93%', top: `${5 + Math.floor(i / 2) * 35}%` }}
          />
        ))}

        <div
          className='absolute inset-y-0 border-x-[5px] border-[#ffefd2] bg-[linear-gradient(90deg,#727f9a,#8c9ab1_48%,#727f9a)] shadow-[0_0_0_4px_#e8a08c,0_0_18px_#396d5d66]'
          style={{ left: `${ROAD_X}%`, right: `${ROAD_X}%` }}
        >
          <span className='absolute inset-y-0 left-0 w-1 bg-white/50' />
          <span className='absolute inset-y-0 right-0 w-1 bg-white/50' />
          {/* Dashed lane lines scroll with the traffic to sell the speed. */}
          {[1, 2].map((i) => (
            <span
              key={i}
              ref={(el) => {
                if (el) roadRefs.current.set(i, el);
                else roadRefs.current.delete(i);
              }}
              className='absolute h-[120%] w-1 rounded-full will-change-transform'
              style={{
                left: `${(i * 100) / LANES}%`,
                // One dash tile is 20% of the field; sliding by `roadOffset` (0..20) and wrapping is seamless.
                top: '-20%',
                backgroundImage: 'linear-gradient(#fff3d4 55%, transparent 55%)',
                backgroundSize: `100% ${20 / 1.2}%`,
              }}
            />
          ))}
        </div>
        {cars.map((c) => (
          <span
            key={c.id}
            ref={(el) => {
              if (el) carRefs.current.set(c.id, el);
              else carRefs.current.delete(c.id);
            }}
            className='pointer-events-none absolute will-change-transform'
            style={carStyle(laneX(c.lane), c.y)}
          >
            <Image src={TRAFFIC[c.look]} alt='' draggable={false} className='h-full w-full drop-shadow-[3px_6px_3px_#34435b66]' />
          </span>
        ))}
        {gems.map((g) => (
          <span
            key={g.id}
            ref={(el) => {
              if (el) gemRefs.current.set(g.id, el);
              else gemRefs.current.delete(g.id);
            }}
            className='pointer-events-none absolute inset-0 will-change-transform'
            style={{ transform: `translate3d(${laneX(g.lane)}%, ${g.y}%, 0)` }}
          >
            <Image
              src={GEM}
              alt=''
              draggable={false}
              className='absolute left-0 top-0 h-auto -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_3px_6px_#d3faff]'
              style={{ width: `${GEM_W}%` }}
            />
          </span>
        ))}
        <span
          ref={playerRef}
          className={`pointer-events-none absolute will-change-transform ${boosting ? 'drop-shadow-[0_0_10px_rgba(255,170,60,0.95)]' : ''}`}
          style={{
            ...carStyle(laneX(1), PLAYER_Y),
            transform: `translate3d(${((laneX(lane) - laneX(1)) / CAR_W) * 100}%, ${((PLAYER_Y - CAR_H / 2) / CAR_H) * 100}%, 0)`,
            transition: 'transform 140ms cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {boosting && (
            <span className='absolute left-1/2 top-[88%] h-[45%] w-[55%] -translate-x-1/2 motion-safe:animate-pulse rounded-b-full bg-linear-to-b from-[#fff3a0] via-[#ffa83a] to-transparent' />
          )}
          <Image src={CAR_RED} alt='' draggable={false} className='h-full w-full' />
          <Image src={SPRITES['kitten-head']} alt='' draggable={false} className='absolute left-[12%] top-[36%] h-auto w-[76%]' />
        </span>
        <span className='pointer-events-none absolute bottom-[3%] left-[19%] text-lg font-extrabold text-white/60'>‹</span>
        <span className='pointer-events-none absolute bottom-[3%] right-[19%] text-lg font-extrabold text-white/60'>›</span>
        <button type='button' aria-label='Steer left' onPointerDown={() => steer(-1)} className='absolute inset-y-0 left-0 w-1/2 cursor-pointer' />
        <button type='button' aria-label='Steer right' onPointerDown={() => steer(1)} className='absolute inset-y-0 right-0 w-1/2 cursor-pointer' />
        {status === 'ready' && <GameOverlay title='Pet Racer' hint={`Dodge the traffic and pass ${TARGET} cars`} action='Start' onAction={start} />}
        {status === 'lost' && <GameOverlay title='Crash!' hint={`You passed ${passed} cars`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
