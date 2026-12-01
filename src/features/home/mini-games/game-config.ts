import { StaticImageData } from 'next/image';
import ART_CATCH from '@/assets/images/games/catch.webp';
import ART_WHACK from '@/assets/images/games/whack.webp';
import ART_SIMON from '@/assets/images/games/simon.webp';
import ART_FLAPPY from '@/assets/images/games/flappy.webp';
import ART_BUBBLES from '@/assets/images/games/bubbles.webp';
import ART_MEMORY from '@/assets/images/games/memory.webp';
import ART_CUPS from '@/assets/images/games/cups.webp';
import ART_XO from '@/assets/images/games/xo.webp';
import ART_QUIZ from '@/assets/images/games/quiz.webp';
import ART_SLIDING from '@/assets/images/games/sliding.webp';
import ART_DIFFERENCES from '@/assets/images/games/differences.webp';
import ART_MAZE from '@/assets/images/games/maze.webp';

export type GameKind = 'catch' | 'whack' | 'simon' | 'flappy' | 'bubbles' | 'memory' | 'cups' | 'xo' | 'quiz' | 'sliding' | 'differences' | 'maze';

export type GameCategory = 'action' | 'puzzle' | 'brain';

export type MiniGameConfig = {
  kind: GameKind;
  title: string;
  subtitle: string;
  category: GameCategory;
  reward: number;
  /** Card background behind the animated preview. */
  tint: string;
  isNew?: boolean;
  /** Thumbnail art (3D clay render, 768x576). */
  art: StaticImageData;
};

export const MINI_GAMES: MiniGameConfig[] = [
  {
    kind: 'catch',
    title: 'Catch the Fish',
    subtitle: 'Move the bowl, catch 15 fish.',
    category: 'action',
    reward: 40,
    tint: 'bg-tint-sky',
    isNew: true,
    art: ART_CATCH,
  },
  {
    kind: 'whack',
    title: 'Whack-a-Mouse',
    subtitle: 'Tap 10 mice in 30 seconds.',
    category: 'action',
    reward: 25,
    tint: 'bg-tint-mint',
    isNew: true,
    art: ART_WHACK,
  },
  {
    kind: 'simon',
    title: 'Simon Paws',
    subtitle: 'Repeat the paw pattern.',
    category: 'brain',
    reward: 30,
    tint: 'bg-tint-pink',
    isNew: true,
    art: ART_SIMON,
  },
  {
    kind: 'flappy',
    title: 'Flappy Pet',
    subtitle: 'Flap through 8 pipes.',
    category: 'action',
    reward: 35,
    tint: 'bg-tint-sky',
    isNew: true,
    art: ART_FLAPPY,
  },
  {
    kind: 'bubbles',
    title: 'Bubble Pop',
    subtitle: 'Pop only the target bubbles. Avoid bombs!',
    category: 'action',
    reward: 20,
    tint: 'bg-tint-sky',
    art: ART_BUBBLES,
  },
  {
    kind: 'memory',
    title: 'Memory Match',
    subtitle: 'Flip the cards and find all 3 pairs.',
    category: 'brain',
    reward: 10,
    tint: 'bg-tint-lilac',
    art: ART_MEMORY,
  },
  {
    kind: 'cups',
    title: 'Three Cups',
    subtitle: 'Remember the ball and pick the right cup.',
    category: 'brain',
    reward: 15,
    tint: 'bg-tint-butter',
    art: ART_CUPS,
  },
  { kind: 'xo', title: 'Tic-tac-toe', subtitle: 'Make a row of 3 marks to win.', category: 'puzzle', reward: 10, tint: 'bg-tint-coral', art: ART_XO },
  {
    kind: 'quiz',
    title: 'Quick Quiz',
    subtitle: 'Answer correctly to earn your reward.',
    category: 'brain',
    reward: 10,
    tint: 'bg-tint-mint',
    art: ART_QUIZ,
  },
  {
    kind: 'sliding',
    title: 'Sliding Puzzle',
    subtitle: 'Slide the tiles to rebuild your pet.',
    category: 'puzzle',
    reward: 35,
    tint: 'bg-tint-pink',
    art: ART_SLIDING,
  },
  {
    kind: 'differences',
    title: 'Spot the Difference',
    subtitle: 'Find all 3 differences in the scene.',
    category: 'puzzle',
    reward: 30,
    tint: 'bg-tint-lilac',
    art: ART_DIFFERENCES,
  },
  {
    kind: 'maze',
    title: 'Maze Run',
    subtitle: 'Guide your pet through the maze to the star.',
    category: 'puzzle',
    reward: 40,
    tint: 'bg-tint-butter',
    art: ART_MAZE,
  },
];

export const getMiniGame = (kind: GameKind) => MINI_GAMES.find((game) => game.kind === kind) ?? MINI_GAMES[0];
