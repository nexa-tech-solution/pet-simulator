import { GameScreen } from '@/features/home/mini-games/GameScreen';
import { GameKind, MINI_GAMES } from '@/features/home/mini-games/game-config';
import { notFound } from 'next/navigation';

export default async function GamePage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!MINI_GAMES.some((g) => g.kind === kind)) notFound();
  return <GameScreen kind={kind as GameKind} />;
}
