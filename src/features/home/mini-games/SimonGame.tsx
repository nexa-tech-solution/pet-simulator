'use client';

import { PawPrint } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GameHud, GameOverlay } from './GameShell';

const PADS = [
  { label: 'Coral', on: 'bg-[#ff7a59]', off: 'bg-[#ff7a59]/35' },
  { label: 'Mint', on: 'bg-[#3fae8a]', off: 'bg-[#3fae8a]/35' },
  { label: 'Lilac', on: 'bg-[#8a6ff0]', off: 'bg-[#8a6ff0]/35' },
  { label: 'Butter', on: 'bg-[#f5b93a]', off: 'bg-[#f5b93a]/35' },
];
const WIN_LENGTH = 6;
const randomPad = () => Math.floor(Math.random() * PADS.length);

/** Watch the paws light up, then repeat the sequence. Reach 6 steps to win. */
export const SimonGame = ({ onWin }: { onWin: () => void }) => {
  const [sequence, setSequence] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'showing' | 'input' | 'lost' | 'won'>('ready');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const show = (seq: number[]) => {
    setPhase('showing');
    setStep(0);
    seq.forEach((pad, i) => {
      timers.current.push(setTimeout(() => setLit(pad), 600 + i * 650));
      timers.current.push(setTimeout(() => setLit(null), 600 + i * 650 + 420));
    });
    timers.current.push(setTimeout(() => setPhase('input'), 600 + seq.length * 650));
  };

  const start = () => {
    const seq = [randomPad()];
    setSequence(seq);
    show(seq);
  };

  const press = (pad: number) => {
    if (phase !== 'input') return;
    setLit(pad);
    timers.current.push(setTimeout(() => setLit(null), 200));
    if (pad !== sequence[step]) {
      setPhase('lost');
      return;
    }
    if (step + 1 < sequence.length) {
      setStep(step + 1);
      return;
    }
    if (sequence.length >= WIN_LENGTH) {
      setPhase('won');
      onWin();
      return;
    }
    const next = [...sequence, randomPad()];
    setSequence(next);
    show(next);
  };

  return (
    <div>
      <GameHud
        left={`Round ${Math.max(1, sequence.length)}/${WIN_LENGTH}`}
        right={phase === 'showing' ? 'Watch…' : phase === 'input' ? 'Your turn' : ''}
      />
      <div className='relative overflow-hidden rounded-[20px] bg-tint-pink p-4'>
        <div className='mx-auto grid max-w-[260px] grid-cols-2 gap-3'>
          {PADS.map((pad, i) => (
            <button
              key={pad.label}
              type='button'
              aria-label={pad.label}
              disabled={phase !== 'input'}
              onClick={() => press(i)}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-3xl text-white transition-all duration-150 disabled:cursor-default ${
                lit === i ? `${pad.on} scale-105 shadow-[0_0_24px_rgba(255,255,255,0.8)]` : pad.off
              }`}
            >
              <PawPrint size={34} strokeWidth={2.5} className={lit === i ? 'opacity-100' : 'opacity-50'} />
            </button>
          ))}
        </div>
        {phase === 'ready' && (
          <GameOverlay title='Simon Paws' hint={`Repeat the paw pattern up to ${WIN_LENGTH} steps`} action='Start' onAction={start} />
        )}
        {phase === 'lost' && <GameOverlay title='Oops!' hint={`You reached round ${sequence.length}`} action='Try again' onAction={start} />}
      </div>
    </div>
  );
};
