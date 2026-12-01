'use client';

import { AppProgressBar } from '@/components/app-progress-bar/AppProgressBar';
import { stats } from '@/store/pet.store';
import { useAtomValue } from 'jotai';

export const TrackingInfoSection = () => {
  const { hunger, happiness, energy } = useAtomValue(stats);

  return (
    <section aria-label='Pet needs' className='clay grid grid-cols-3 gap-3 px-4 py-3.5 sm:gap-6 sm:px-6'>
      <AppProgressBar value={hunger || 0} max={100} color='bg-[#48a9e6]' label='Hunger' />
      <AppProgressBar value={happiness || 0} max={100} color='bg-[#ff7fa8]' label='Happy' />
      <AppProgressBar value={energy || 0} max={100} color='bg-[#ffc94d]' label='Energy' />
    </section>
  );
};
