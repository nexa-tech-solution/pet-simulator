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
    // Name and shortcuts share the first row; coins and level get the full width below, so the
    // shortcut buttons never squeeze them on narrow phones.
    <header className='relative z-10 mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 pt-safe-top sm:px-6'>
      <h1 className='title-game col-start-1 row-start-1 truncate font-display text-[32px] font-extrabold leading-none'>
        {hydrated ? displayName : ' '}
      </h1>
      <div className='col-span-2 row-start-2 flex flex-wrap gap-2'>
        <span className='clay flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full! pl-1.5 pr-3 text-[15px] font-bold tabular-nums'>
          <Image src={ICONS.coin} alt='' width={22} height={22} className='h-[22px] w-[22px]' />
          <span className='sr-only'>Coins</span>
          {hydrated ? coins.toLocaleString() : '…'}
        </span>
        <LevelBadge />
      </div>

      <nav aria-label='More' className='col-start-2 row-start-1 flex gap-2'>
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
