'use client';

import { usePetSound } from '@/hooks/usePetSound';
import { feedbacks, stats } from '@/store/pet.store';
import { trackAction } from '@/store/progress.store';
import { PET_ENUM } from '@/utils/enums/pet.enum';
import { isBuiltInPetId } from '@/utils/helpers/pet.helper';
import { PetIdType } from '@/utils/types/pet.type';
import { useSetAtom } from 'jotai';
import { Check, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FindDifferenceGame, MazeRunGame, SlidingPuzzleGame } from '../AdvancedMiniGames';
import { BubbleGame } from './BubbleGame';
import { CatchGame } from './CatchGame';
import { ClassicMiniGames } from './ClassicMiniGames';
import { FlappyGame } from './FlappyGame';
import { GameKind, getMiniGame } from './game-config';
import { SimonGame } from './SimonGame';
import { WhackGame } from './WhackGame';

const Game = ({ kind, petId, onWin }: { kind: GameKind; petId: PetIdType; onWin: () => void }) => {
  // Picture puzzles need bundled art, so custom pets fall back to Mochi.
  const picturePet = isBuiltInPetId(petId) ? (petId as PET_ENUM) : PET_ENUM.BLACK_CAT;
  switch (kind) {
    case 'catch':
      return <CatchGame onWin={onWin} />;
    case 'whack':
      return <WhackGame onWin={onWin} />;
    case 'simon':
      return <SimonGame onWin={onWin} />;
    case 'flappy':
      return <FlappyGame onWin={onWin} />;
    case 'bubbles':
      return <BubbleGame onWin={onWin} />;
    case 'sliding':
      return <SlidingPuzzleGame petId={picturePet} onWin={onWin} />;
    case 'differences':
      return <FindDifferenceGame petId={picturePet} onWin={onWin} />;
    case 'maze':
      return <MazeRunGame onWin={onWin} />;
    default:
      return <ClassicMiniGames kind={kind} onWin={onWin} />;
  }
};

/** Plays one chosen game and pays its reward once on a win. */
export const GameModal = ({ kind, petId, onClose }: { kind: GameKind; petId: PetIdType; onClose: () => void }) => {
  const game = getMiniGame(kind);
  const { play } = usePetSound();
  const setStats = useSetAtom(stats);
  const setFeedbacks = useSetAtom(feedbacks);
  const track = useSetAtom(trackAction);
  const [won, setWon] = useState(false);
  const wonRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Stable, so the arcade games' animation loops are not restarted on every render.
  const finish = useCallback(() => {
    if (wonRef.current) return;
    wonRef.current = true;
    setWon(true);
    play();
    setStats((prev) => ({
      ...prev,
      happiness: Math.min(100, prev.happiness + 25),
      hunger: Math.max(0, prev.hunger - 15),
      energy: Math.max(0, prev.energy - 20),
      coins: prev.coins + game.reward,
    }));
    setFeedbacks((prev) => [...prev, { id: Date.now() + Math.random(), text: `🏆 +${game.reward}`, color: 'pink', x: '45%', y: '40%' }]);
    track('play');
  }, [game.reward, play, setFeedbacks, setStats, track]);

  return (
    <div
      role='dialog'
      aria-modal='true'
      aria-label={game.title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className='fixed inset-0 z-[100] flex items-center justify-center bg-[#14213a]/40 p-4 backdrop-blur-[2px]'
    >
      <div className='clay max-h-[92dvh] w-full max-w-[400px] overflow-y-auto p-4 sm:p-5'>
        <div className='mb-3 flex items-start justify-between gap-3'>
          <div>
            <h2 className='font-display text-2xl font-extrabold leading-tight'>{game.title}</h2>
            <p className='text-sm font-semibold text-muted'>{game.subtitle}</p>
          </div>
          <button
            type='button'
            aria-label='Close game'
            onClick={onClose}
            className='clay clay-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full!'
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>
        <Game kind={kind} petId={petId} onWin={finish} />
        <div className='mt-4 flex items-center justify-between gap-3'>
          <span className='font-bold text-[#a36b00]'>Win {game.reward} coins</span>
          {won ? (
            <span role='status' className='flex items-center gap-1.5 font-extrabold text-[#2f9a76]'>
              <Check size={18} strokeWidth={3} /> Reward collected!
            </span>
          ) : null}
        </div>
        {won && (
          <button type='button' onClick={onClose} className='btn-game mt-3 w-full cursor-pointer py-3 text-lg'>
            Back to games
          </button>
        )}
      </div>
    </div>
  );
};
