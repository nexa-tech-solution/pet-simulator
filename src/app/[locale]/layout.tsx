import { routing } from '@/i18n/routing';
import { BottomNav } from '@/features/nav/BottomNav';
import { DailyLoopRunner } from '@/features/home/daily-hub/DailyLoopRunner';
import MantineProvider from '@/providers/MantineProvider';
import '@mantine/core/styles.layer.css';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  // Ensure that the incoming `locale` is valid
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  return (
    <NextIntlClientProvider>
      <MantineProvider>
        {/* Pages fill this column; the padding keeps them clear of the fixed nav. */}
        <div className='relative flex min-h-dvh flex-col bg-wall pb-(--nav-bottom-space) text-ink transition-colors duration-700'>{children}</div>
        <BottomNav />
        <DailyLoopRunner />
      </MantineProvider>
    </NextIntlClientProvider>
  );
}
