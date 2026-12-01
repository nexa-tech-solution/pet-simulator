'use client';

import { checkIn, claimQuest, progress, todayDaily } from '@/store/progress.store';
import { DAILY_QUESTS, QuestType, STREAK_REWARDS } from '@/utils/constants/progress.constant';
import { getLocalDay } from '@/utils/helpers/ad-quota.helper';
import { previousDay } from '@/utils/helpers/progress.helper';
import { useAtomValue, useSetAtom } from 'jotai';
import { Check, Coins, Flame, Gamepad2, Hand, MessageCircle, PawPrint, Utensils } from 'lucide-react';

const QUEST_ICON: Partial<Record<QuestType['action'], typeof Utensils>> = {
  feed: Utensils,
  play: Gamepad2,
  pet: Hand,
  chat: MessageCircle,
};

const QUEST_TINT: Partial<Record<QuestType['action'], string>> = {
  feed: 'bg-orange-200',
  play: 'bg-pink-200',
  pet: 'bg-rose-200',
  chat: 'bg-tint-sky',
};

export const DailyTab = () => {
  const p = useAtomValue(progress);
  const doCheckIn = useSetAtom(checkIn);
  const doClaim = useSetAtom(claimQuest);
  const today = getLocalDay();
  const checkedToday = p.streak.lastDay === today;
  // A streak broken yesterday shows as 0 until today's check-in restarts it.
  const alive = checkedToday || p.streak.lastDay === previousDay(today);
  const streak = alive ? p.streak.count : 0;
  // Index of today's slot in the 7-day strip.
  const slot = (checkedToday ? streak - 1 : streak) % STREAK_REWARDS.length;
  const daily = todayDaily(p);

  return (
    <div className='space-y-5'>
      {/* Streak card */}
      <section className='clay overflow-hidden bg-card'>
        <div className='flex flex-wrap items-center justify-between gap-3border-dashed p-4'>
          <div className='flex items-center gap-3'>
            <span className='flex h-12 w-12 -rotate-6 items-center justify-center rounded-2xl border border-line bg-accent text-white'>
              <Flame size={26} strokeWidth={2.5} className='fill-yellow-200' />
            </span>
            <div>
              <p className='font-display text-2xl font-bold leading-none'>{streak} days</p>
              <p className='text-sm font-semibold opacity-70'>{checkedToday ? 'See you tomorrow!' : 'Check in to keep it going'}</p>
            </div>
          </div>
          <button
            type='button'
            disabled={checkedToday}
            onClick={() => doCheckIn()}
            className='clay-press flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-accent px-4 py-2 font-display font-semibold text-white disabled:cursor-default disabled:bg-transparent disabled:text-muted disabled:shadow-none dark:disabled:border-white/20 dark:disabled:text-white/50'
          >
            {checkedToday ? (
              <>
                <Check size={18} strokeWidth={3} /> Done
              </>
            ) : (
              <>
                Check in <Coins size={16} /> {STREAK_REWARDS[slot]}
              </>
            )}
          </button>
        </div>

        <ol className='grid grid-cols-7 gap-1.5 p-4 sm:gap-2.5'>
          {STREAK_REWARDS.map((coins, index) => {
            const done = index < slot || (checkedToday && index === slot);
            const isToday = index === slot && !checkedToday;
            const isBig = index === STREAK_REWARDS.length - 1;
            return (
              <li key={index} className='flex flex-col items-center gap-1'>
                <span
                  className={`flex aspect-square w-full max-w-14 items-center justify-center rounded-full border-2 font-display text-sm font-bold ${
                    done
                      ? 'border-ink bg-accent text-white'
                      : isToday
                        ? 'animate-pulse motion-reduce:animate-none border-orange-500 bg-card text-orange-600 dark:bg-white/10'
                        : isBig
                          ? 'border-ink bg-amber-300 text-ink'
                          : 'border-ink/20 bg-white/60 text-muted dark:bg-white/5'
                  }`}
                >
                  {done ? <PawPrint size={18} strokeWidth={2.5} /> : coins}
                </span>
                <span className='text-[11px] font-bold opacity-60'>Day {index + 1}</span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Quests */}
      <section className='clay p-4'>
        <h2 className='mb-3 font-display text-xl font-bold'>Today&apos;s quests</h2>
        <ul className='divide-y-2 divide-dashed divide-ink/15 dark:divide-white/10'>
          {DAILY_QUESTS.map((q) => {
            const value = Math.min(q.target, daily.counts[q.action] ?? 0);
            const claimed = daily.claimedQuests.includes(q.id);
            const ready = value >= q.target && !claimed;
            const Icon = QUEST_ICON[q.action] ?? PawPrint;
            return (
              <li key={q.id} className='flex items-center gap-3 py-3 first:pt-0 last:pb-0'>
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink ${claimed ? 'bg-emerald-300' : (QUEST_TINT[q.action] ?? 'bg-amber-200')}`}
                >
                  {claimed ? <Check size={20} strokeWidth={3} /> : <Icon size={20} strokeWidth={2.5} />}
                </span>
                <div className='min-w-0 flex-1'>
                  <p className={`font-bold leading-tight ${claimed ? 'line-through opacity-50' : ''}`}>{q.title}</p>
                  <div className='mt-1.5 flex items-center gap-2'>
                    <div className='h-2.5 flex-1 overflow-hidden rounded-full border border-line bg-card dark:bg-white/10'>
                      <div className='h-full bg-emerald-400 transition-[width] duration-500' style={{ width: `${(value / q.target) * 100}%` }} />
                    </div>
                    <span className='w-8 text-right font-display text-xs font-bold opacity-70'>
                      {value}/{q.target}
                    </span>
                  </div>
                </div>
                <button
                  type='button'
                  disabled={!ready}
                  onClick={() => doClaim(q.id)}
                  aria-label={ready ? `Claim ${q.reward} coins` : undefined}
                  className={`clay-press flex shrink-0 items-center gap-1 rounded-full border-2 px-3 py-1.5 font-display text-sm font-bold ${
                    ready ? 'cursor-pointer bg-amber-300 text-ink' : 'border-transparent text-muted'
                  }`}
                >
                  <Coins size={15} /> {q.reward}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
