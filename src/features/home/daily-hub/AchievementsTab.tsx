'use client';

import { progress } from '@/store/progress.store';
import { ACHIEVEMENTS } from '@/utils/constants/progress.constant';
import { levelFromXp } from '@/utils/helpers/progress.helper';
import { useAtomValue } from 'jotai';
import { Coins, Flame, Gamepad2, Lock, MessageCircle, Star, Timer, Utensils } from 'lucide-react';

/** Medal colours cycle so a full shelf looks like a collection, not a list. */
const MEDAL_TINTS = ['bg-amber-300', 'bg-pink-300', 'bg-sky-300', 'bg-emerald-300', 'bg-violet-300', 'bg-orange-300'];

export const AchievementsTab = () => {
  const p = useAtomValue(progress);
  const done = new Set(p.achievements);
  const lifetime = p.lifetime;
  const stats = [
    { label: 'Level', value: levelFromXp(p.xp), icon: Star, tint: 'bg-amber-200' },
    { label: 'Best streak', value: p.bestStreak, icon: Flame, tint: 'bg-orange-200' },
    { label: 'Games won', value: lifetime.play ?? 0, icon: Gamepad2, tint: 'bg-pink-200' },
    { label: 'Meals', value: lifetime.feed ?? 0, icon: Utensils, tint: 'bg-rose-200' },
    { label: 'Chats', value: lifetime.chat ?? 0, icon: MessageCircle, tint: 'bg-tint-sky' },
    { label: 'Focus', value: lifetime.focus ?? 0, icon: Timer, tint: 'bg-emerald-200' },
  ];

  return (
    <div className='space-y-6'>
      <dl className='grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6'>
        {stats.map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className='clay flex flex-col items-center gap-1 px-2 py-3'>
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink ${tint}`}>
              <Icon size={16} strokeWidth={2.5} />
            </span>
            <dd className='font-display text-2xl font-bold leading-none'>{value}</dd>
            <dt className='text-center text-xs font-bold opacity-60'>{label}</dt>
          </div>
        ))}
      </dl>

      <section>
        <div className='mb-3 flex items-baseline justify-between px-1'>
          <h2 className='font-display text-xl font-bold text-ink'>Badge shelf</h2>
          <span className='font-display font-semibold text-muted'>
            {done.size} / {ACHIEVEMENTS.length}
          </span>
        </div>
        <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
          {ACHIEVEMENTS.map((a, i) => {
            const unlocked = done.has(a.id);
            return (
              <li key={a.id} className={`clay flex flex-col items-center p-4 text-center ${unlocked ? '' : 'opacity-75'}`}>
                <span
                  className={`mb-2 flex h-16 w-16 items-center justify-center rounded-full border-[3px] font-display text-2xl font-bold ${
                    unlocked ? `${MEDAL_TINTS[i % MEDAL_TINTS.length]} text-ink` : 'border-dashed text-muted'
                  }`}
                >
                  {unlocked ? a.title[0] : <Lock size={22} />}
                </span>
                <p className='font-display font-bold leading-tight'>{a.title}</p>
                <p className='mt-0.5 text-xs font-semibold opacity-70'>{a.description}</p>
                <p className='mt-2 flex items-center gap-1 font-display text-sm font-bold text-amber-600 dark:text-amber-300'>
                  <Coins size={14} /> {a.reward}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
