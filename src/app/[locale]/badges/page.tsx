import { AppPage } from '@/components/app-page/AppPage';
import { AchievementsTab } from '@/features/home/daily-hub/AchievementsTab';

export default function BadgesPage() {
  return (
    <AppPage title='Badges' subtitle='Everything you and your pet have done together.'>
      <AchievementsTab />
    </AppPage>
  );
}
