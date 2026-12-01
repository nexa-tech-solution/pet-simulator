'use client';

import { useCurrentPet } from '@/hooks/useCurrentPet';
import { useHydrated } from '@/hooks/useHydrated';
import { Link, usePathname } from '@/i18n/navigation';
import { stats } from '@/store/pet.store';
import { hasClaimable } from '@/store/progress.store';
import { useAtomValue } from 'jotai';
import { ICONS } from '@/assets/images/icons';
import Image from 'next/image';
import { LevelBadge } from './daily-hub/LevelBadge';
import { SettingModal } from './SettingModal';

const SHORTCUTS = [
  { href: '/rewards', label: 'Rewards', icon: ICONS.gift },
  { href: '/focus', label: 'Focus', icon: ICONS.focus },
  { href: '/badges', label: 'Badges', icon: ICONS.badges },
] as const;

/** Pet name, coins and level on the left; secondary pages and settings on the right. */
export const HeaderSection = () => {
  const { displayName } = useCurrentPet();
  const { coins } = useAtomValue(stats);
  const claimable = useAtomValue(hasClaimable);
  const hydrated = useHydrated();
  const pathname = usePathname();

  return (
    <header className='relative z-10 mx-auto flex w-full max-w-5xl items-start justify-between gap-3 px-4 pt-safe-top sm:px-6'>
      <div className='flex min-w-0 flex-col gap-1.5'>
        <h1 className='title-game truncate font-display text-[32px] font-extrabold leading-none'>{hydrated ? displayName : ' '}</h1>
        <div className='flex gap-2'>
          <span className='clay flex h-8 items-center gap-1.5 rounded-full! pl-1.5 pr-3 text-[15px] font-bold tabular-nums'>
            <Image src={ICONS.coin} alt='' width={22} height={22} className='h-[22px] w-[22px]' />
            <span className='sr-only'>Coins</span>
            {hydrated ? coins.toLocaleString() : '…'}
          </span>
          <LevelBadge />
        </div>
      </div>

      <nav aria-label='More' className='flex shrink-0 gap-2'>
        {SHORTCUTS.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={pathname.startsWith(href) ? 'page' : undefined}
            className={`clay clay-press relative flex h-11 w-11 items-center justify-center rounded-2xl! aria-[current=page]:ring-[3px] aria-[current=page]:ring-accent`}
          >
            <Image src={icon} alt='' width={32} height={32} className='h-8 w-8' />
            {href === '/rewards' && hydrated && claimable && (
              <span className='absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#ff4d6d] shadow-[0_0_0_2px_var(--card)]' />
            )}
          </Link>
        ))}
        <SettingModal />
      </nav>
    </header>
  );
};
