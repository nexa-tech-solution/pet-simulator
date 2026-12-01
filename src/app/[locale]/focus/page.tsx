import { AppPage } from '@/components/app-page/AppPage';
import { FocusTab } from '@/features/home/daily-hub/FocusTab';

export default function FocusPage() {
  return (
    <AppPage title='Focus' subtitle='Study or work next to your pet and earn coins.'>
      <FocusTab />
    </AppPage>
  );
}
