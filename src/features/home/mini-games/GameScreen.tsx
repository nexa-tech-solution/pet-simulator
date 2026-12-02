'use client';

import { AppCelebration } from '@/components/app-celebration/AppCelebration';
import { AppClientOnly } from '@/components/app-client-only/AppClientOnly';
import { useAppRouter } from '@/hooks/useAppRouter';
import { useCurrentPet } from '@/hooks/useCurrentPet';
import { usePetSound } from '@/hooks/usePetSound';
import { feedbacks, stats, unlockedGameKinds } from '@/store/pet.store';
import { trackAction } from '@/store/progress.store';
import { isGameMusicEnabled, soundVolume } from '@/store/settings.store';
import { GAME_MUSIC } from '@/utils/constants/sounds';
import { PET_ENUM } from '@/utils/enums/pet.enum';
import { isBuiltInPetId } from '@/utils/helpers/pet.helper';
import { PetIdType } from '@/utils/types/pet.type';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FindDifferenceGame, MazeRunGame, SlidingPuzzleGame } from '../AdvancedMiniGames';
import { BubbleGame } from './BubbleGame';
import { CatchGame } from './CatchGame';
import { ClassicMiniGames } from './ClassicMiniGames';
import { FlappyGame } from './FlappyGame';
import { FishingGame } from './FishingGame';
import { HoopGame } from './HoopGame';
import { RaceGame } from './RaceGame';
import { StackGame } from './StackGame';
import { GameKind, getMiniGame } from './game-config';
import { WhackGame } from './WhackGame';

const Game = ({ kind, petId, onWin }: { kind: GameKind; petId: PetIdType; onWin: () => void }) => {
  // Picture puzzles need bundled art, so custom pets fall back to Mochi.
  const picturePet = isBuiltInPetId(petId) ? (petId as PET_ENUM) : PET_ENUM.BLACK_CAT;
  switch (kind) {
    case 'catch':
      return <CatchGame onWin={onWin} />;
    case 'whack':
      return <WhackGame onWin={onWin} />;
    case 'race':
      return <RaceGame onWin={onWin} />;
    case 'stack':
      return <StackGame onWin={onWin} />;
    case 'hoop':
      return <HoopGame onWin={onWin} />;
    case 'fishing':
      return <FishingGame onWin={onWin} />;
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

/** Full-page screen for one game: back button, music toggle, pays its reward once on a win. */
export const GameScreen = ({ kind }: { kind: GameKind }) => {
  const game = getMiniGame(kind);
  const { petId } = useCurrentPet();
  const { play } = usePetSound();
  const router = useAppRouter();
  const setStats = useSetAtom(stats);
  const setFeedbacks = useSetAtom(feedbacks);
  const track = useSetAtom(trackAction);
  const [musicOn, setMusicOn] = useAtom(isGameMusicEnabled);
  const volume = useAtomValue(soundVolume);
  const [won, setWon] = useState(false);
  // Bumped by 'Play again' to remount the game with a fresh round.
  const [round, setRound] = useState(0);
  const wonRef = useRef(false);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  const goBack = useCallback(() => router.push('/play'), [router]);
  const unlockedGames = useAtomValue(unlockedGameKinds);
  const locked = Boolean(game.adLocked) && !unlockedGames.includes(kind);

  // A locked game is opened from the picker's ad; a direct link to it goes back there.
  useEffect(() => {
    if (locked) router.replace('/play');
  }, [locked, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && goBack();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goBack]);

  // One looping track for the life of the screen; stopped when leaving the page.
  useEffect(() => {
    const audio = new Audio(game.music ?? GAME_MUSIC);
    audio.loop = true;
    musicRef.current = audio;
    return () => {
      audio.pause();
      musicRef.current = null;
    };
  }, [game.music]);

  useEffect(() => {
    const audio = musicRef.current;
    if (!audio) return;
    audio.volume = Math.min(1, Math.max(0, volume * 0.5));
    if (musicOn) void audio.play().catch((error) => console.debug('[GameScreen] music skipped:', error));
    else audio.pause();
  }, [musicOn, volume]);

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
    <main className='fixed inset-x-0 top-0 z-50 flex h-dvh flex-col overflow-y-auto bg-wall px-4 pb-[max(16px,var(--safe-area-bottom))] pt-safe-top text-ink'>
      <header className='mx-auto mb-3 mt-3 flex w-full max-w-3xl items-center gap-3'>
        <button
          type='button'
          aria-label='Back to games'
          onClick={goBack}
          className='clay clay-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full!'
        >
          <ArrowLeft size={22} strokeWidth={2.5} />
        </button>
        <div className='min-w-0 flex-1'>
          <h1 className='truncate font-display text-2xl font-extrabold leading-tight'>{game.title}</h1>
          <p className='truncate text-sm font-semibold text-muted'>{game.subtitle}</p>
        </div>
        <button
          type='button'
          aria-label={musicOn ? 'Turn sound off' : 'Turn sound on'}
          aria-pressed={musicOn}
          onClick={() => setMusicOn(!musicOn)}
          className='clay clay-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full!'
        >
          {musicOn ? <Volume2 size={22} strokeWidth={2.5} /> : <VolumeX size={22} strokeWidth={2.5} />}
        </button>
      </header>
      {/* The boards size by width, so cap the width by the space left under the header to fit one screen. */}
      <div className='flex flex-1 flex-col items-center justify-center'>
        <div className='w-full max-w-[min(100%,calc((100dvh-190px)*0.8))]'>
          <AppClientOnly>{locked ? null : <Game key={round} kind={kind} petId={petId} onWin={finish} />}</AppClientOnly>
        </div>
      </div>
      <footer className='mx-auto mt-3 w-full max-w-[min(100%,calc((100dvh-190px)*0.8))]'>
        <span className='font-bold text-[#a36b00]'>Win {game.reward} coins</span>
      </footer>
      {won && (
        <AppCelebration
          title='You win!'
          message={`+${game.reward} coins`}
          actionLabel='Play again'
          onAction={() => {
            wonRef.current = false;
            setWon(false);
            setRound((r) => r + 1);
          }}
        />
      )}
    </main>
  );
};
