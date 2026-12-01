import Image from 'next/image';
import { MiniGameConfig } from './game-config';

/** Game thumbnail: the clay render, slowly breathing so the card feels alive. `delay` staggers neighbouring cards. */
export const GameArt = ({ game, delay = 0, sizes }: { game: MiniGameConfig; delay?: number; sizes: string }) => (
  <Image
    src={game.art}
    alt=''
    fill
    sizes={sizes}
    placeholder='blur'
    draggable={false}
    className='object-cover animate-[art-breathe_5s_ease-in-out_infinite] motion-reduce:animate-none'
    style={{ animationDelay: `${-delay}s` }}
  />
);
