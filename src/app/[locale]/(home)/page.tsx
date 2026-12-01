import { StreakStrip } from '@/features/home/daily-hub/StreakStrip';
import { HeaderSection } from '@/features/home/HeaderSection';
import PetSection from '@/features/home/PetSection';
import { RewardGiftButton } from '@/features/home/RewardGiftButton';
import { RoomBackdrop } from '@/features/home/RoomBackdrop';
import { TrackingInfoSection } from '@/features/home/TrackingInfoSection';
import { SITE_URL } from '@/utils/constants/meta.constant';
import { Metadata } from 'next';

export async function generateMetadata(props: Omit<LayoutProps<'/[locale]'>, 'children'>): Promise<Metadata> {
  // const { locale } = await props.params;

  // const tCommon = await getTranslations({
  //   locale: locale as Locale,
  //   namespace: 'common',
  // });

  const canonicalUrl = SITE_URL;

  return {
    title: `PetPal | Pet Simulator`,
    description: `PetPal | A virtual pet simulation experience`,
    keywords: ['PetPal', 'virtual pet', 'simulation'],
    icons: {
      icon: [
        // { url: '/favicon.ico', sizes: '16x16', type: 'image/png' },
        // { url: '/favicon.ico', sizes: '32x32', type: 'image/png' },
        // { url: '/favicon.ico', sizes: '48x48', type: 'image/png' },
        { url: '/favicon.ico', sizes: 'any' },
      ],
      // apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    openGraph: {
      title: `PetPal | Pet Simulator`,
      description: `PetPal | A virtual pet simulation experience`,
      url: canonicalUrl,
      siteName: 'PetPal',
      images: [
        {
          url: `${SITE_URL}/images/logo.png`,
          width: 1200,
          height: 630,
          alt: 'PetPal',
        },
      ],
      locale: 'en_US',
      type: 'website',
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${SITE_URL}`,
      },
    },
  };
}

export default async function HomePage() {
  return (
    <div className='relative flex w-full flex-1 flex-col overflow-hidden'>
      <RoomBackdrop />
      <HeaderSection />
      <PetSection />
      <RewardGiftButton />
      <div className='relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 pb-3 sm:px-6'>
        <TrackingInfoSection />
        <StreakStrip />
      </div>
    </div>
  );
}
