'use client';

import { useHydrated } from '@/hooks/useHydrated';
import { Link } from '@/i18n/navigation';
import { hasClaimable, progress, todayDaily } from '@/store/progress.store';
import { DAILY_QUESTS } from '@/utils/constants/progress.constant';
import { getLocalDay } from '@/utils/helpers/ad-quota.helper';
import { previousDay } from '@/utils/helpers/progress.helper';
import { useAtomValue } from 'jotai';
import { ICONS } from '@/assets/images/icons';
import Image from 'next/image';

/** Home-screen nudge into the Rewards page: streak, quests done today, and whether anything is waiting. */
export const StreakStrip = () => {
  const p = useAtomValue(progress);
  const claimable = useAtomValue(hasClaimable);
  const hydrated = useHydrated();
  if (!hydrated) return <div className='h-[64px]' />;

  const today = getLocalDay();
  const alive = p.streak.lastDay === today || p.streak.lastDay === previousDay(today);
  const daily = todayDaily(p);
  const done = DAILY_QUESTS.filter((q) => (daily.counts[q.action] ?? 0) >= q.target).length;

  return (
    <Link href='/rewards' className='clay clay-press flex items-center gap-3 px-4 py-3'>
      <Image src={ICONS.flame} alt='' width={40} height={40} className='h-10 w-10 shrink-0' />
      <span className='min-w-0 flex-1 leading-tight'>
        <b className='block text-base'>{alive ? p.streak.count : 0}-day streak</b>
        <span className='text-sm font-semibold text-muted'>
          {done} of {DAILY_QUESTS.length} daily quests done
        </span>
      </span>
      <span className='btn-game px-3.5 py-1.5 text-sm'>{claimable ? 'Claim' : 'View'}</span>
    </Link>
  );
};
