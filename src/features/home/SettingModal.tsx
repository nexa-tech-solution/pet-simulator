'use client';

import { useTranslations } from 'next-intl';
import { AppChangeModeButton } from '@/components/app-button/AppChangeModeButton';
import { isLightMode } from '@/store/theme.store';
import { useAtom } from 'jotai';
import { ICONS } from '@/assets/images/icons';
import { Moon, Sun, X } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { PetCustomizePanel } from './pet-customize/PetCustomizePanel';
import { SoundSettings } from './SoundSettings';
import { BackupSettings } from './BackupSettings';

export const SettingModal = () => {
  const t = useTranslations('settings');
  const [isOpen, setIsOpen] = useState(false);
  const [lightMode] = useAtom(isLightMode);
  const closeSettings = () => setIsOpen(false);

  return (
    <>
      <button
        aria-label={t('title')}
        className='clay clay-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl! text-muted'
        onClick={() => setIsOpen(true)}
      >
        <Image src={ICONS.settings} alt='' width={30} height={30} className='h-[30px] w-[30px]' />
      </button>

      {isOpen &&
        // Portalled: the header is a z-10 stacking context and would otherwise sit under the fixed nav.
        createPortal(
          <div
            className='fixed inset-0 z-[60] flex items-end justify-center md:items-stretch md:justify-end bg-[#14213a]/30 backdrop-blur-[2px]'
            onClick={closeSettings}
          >
            <div
              className='clay flex h-[80%] w-full max-w-[560px] flex-col overflow-y-auto rounded-b-none! p-6 animate-[slideUp_0.4s_cubic-bezier(0.16,1,0.3,1)] md:h-full md:w-[440px] md:rounded-b-[24px]! md:rounded-r-none! md:animate-[slideInRight_0.4s_cubic-bezier(0.16,1,0.3,1)]'
              onClick={(event) => event.stopPropagation()}
            >
              <div className='mb-6 flex items-center justify-between'>
                <div>
                  <h2 className='font-display text-2xl font-extrabold'>{t('title')}</h2>
                  <p className='font-semibold text-muted'>{t('customize')}</p>
                </div>
                <button onClick={closeSettings} className='clay clay-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-full!'>
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <div className='space-y-4'>
                {/* Pet Customization */}
                <PetCustomizePanel onCreateSuccess={closeSettings} />

                {/* Dark Mode Toggle */}
                <div className='flex items-center justify-between rounded-2xl bg-wall p-4'>
                  <div className='flex items-center gap-3'>
                    <div
                      className={`
                          p-3 rounded-xl transition-colors duration-300
                          ${!lightMode ? 'bg-indigo-900 text-indigo-300' : 'bg-orange-100 text-orange-500'}
                        `}
                    >
                      {!lightMode ? <Moon size={24} /> : <Sun size={24} />}
                    </div>
                    <div className='flex flex-col'>
                      <span className='font-bold'>{t('theme')}</span>
                      <span className='text-sm font-semibold text-muted'>{!lightMode ? t('darkMode') : t('lightMode')}</span>
                    </div>
                  </div>

                  <AppChangeModeButton />
                </div>

                {/* Sound Effects */}
                <SoundSettings />

                {/* Backup & restore */}
                <BackupSettings />

                {/* Placeholder for Notifications */}
                {/* <div className='flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-2xl border border-slate-100 dark:border-slate-700 opacity-70'>
                <div className='flex items-center gap-3'>
                  <div className='p-3 bg-orange-100 text-orange-600 dark:bg-orange-900 dark:text-orange-300 rounded-xl'>
                    <Bell size={24} />
                  </div>
                  <span className='font-bold text-slate-800 dark:text-white'>Notifications</span>
                </div>
                <div className='text-xs font-bold text-slate-400 uppercase'>Coming Soon</div>
              </div> */}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
