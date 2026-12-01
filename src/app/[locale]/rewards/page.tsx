import { AppPage } from '@/components/app-page/AppPage';
import { DailyTab } from '@/features/home/daily-hub/DailyTab';
import { LuckyWheelTab } from '@/features/home/daily-hub/LuckyWheelTab';

export default function RewardsPage() {
  return (
    <AppPage title='Rewards' subtitle='Come back every day to keep your streak alive.'>
      <div className='grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]'>
        <DailyTab />
        <LuckyWheelTab />
      </div>
    </AppPage>
  );
}
