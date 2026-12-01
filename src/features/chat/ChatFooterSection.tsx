'use client';

import { isLightMode } from '@/store/theme.store';
import { useAtom } from 'jotai';
import { useTranslations } from 'next-intl';

export const ChatFooterSection = () => {
  const t = useTranslations('common');
  const [lightModeAtom] = useAtom(isLightMode);
  return (
    <footer className={`p-4 text-center text-xs font-semibold ${lightModeAtom ? 'text-muted' : 'text-white/50'}`}>
      <p>© 2026 PetPal AI Chat • {t('poweredBy', { technology: 'Nexa Team' })}</p>
    </footer>
  );
};
