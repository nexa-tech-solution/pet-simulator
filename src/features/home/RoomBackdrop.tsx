import RUG from '@/assets/images/room/rug.webp';
import SHELF from '@/assets/images/room/shelf.webp';
import WINDOW_DAY from '@/assets/images/room/window-day.webp';
import WINDOW_NIGHT from '@/assets/images/room/window-night.webp';
import Image from 'next/image';

/** The pet's room: wall, floor, a window that turns to night while the pet sleeps, a shelf and a rug. Decorative only. */
export const RoomBackdrop = () => (
  <div aria-hidden='true' className='pointer-events-none absolute inset-0'>
    <div className='absolute inset-x-0 bottom-0 h-[44%] bg-floor transition-colors duration-700' />
    <div className='relative mx-auto h-full max-w-5xl'>
      <div className='absolute left-3 top-[15%] w-[27%] max-w-[150px] sm:left-[8%]'>
        <Image src={WINDOW_DAY} alt='' priority sizes='150px' className='h-auto w-full' />
        {/* Night view sits on top and fades in, so the swap is a crossfade instead of a jump. */}
        <Image
          src={WINDOW_NIGHT}
          alt=''
          sizes='150px'
          className='absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-700 group-data-[sleep=true]:opacity-100'
        />
      </div>
      <Image src={SHELF} alt='' sizes='180px' className='absolute right-3 top-[27%] h-auto w-[33%] max-w-[180px] sm:right-[8%]' />
      <Image
        src={RUG}
        alt=''
        sizes='340px'
        className='absolute bottom-[44%] left-1/2 h-auto w-[64%] max-w-[340px] -translate-x-1/2 translate-y-[58%]'
      />
    </div>
  </div>
);
