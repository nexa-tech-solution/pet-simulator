import { AppClientOnly } from '@/components/app-client-only/AppClientOnly';
import { HeaderSection } from '@/features/home/HeaderSection';

type AppPageProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

/** Shell for the secondary tabs: the usual header (coins, level, settings), a title, a centred column. */
export const AppPage = ({ title, subtitle, children }: AppPageProps) => (
  <div className='flex flex-1 flex-col'>
    <div className='mx-auto w-full max-w-5xl'>
      <HeaderSection />
    </div>
    <main className='mx-auto w-full max-w-5xl flex-1 px-4 pb-8'>
      <div className='mb-5 mt-5 px-1'>
        <h1 className='title-game font-display text-3xl font-bold text-ink md:text-4xl'>{title}</h1>
        <p className='mt-0.5 font-semibold text-muted'>{subtitle}</p>
      </div>
      <AppClientOnly>{children}</AppClientOnly>
    </main>
  </div>
);
