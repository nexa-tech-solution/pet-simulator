'use client';
import { isSleeping } from '@/store/pet.store';
import { isLightMode } from '@/store/theme.store';
import { useAtomValue } from 'jotai';
import { useEffect } from 'react';

/** Mirrors app state onto <html>: `data-sleep` and the `dark` class drive the theme variables. */
export default function AppMetaDataProvider() {
  const sleeping = useAtomValue(isSleeping);
  const lightMode = useAtomValue(isLightMode);

  useEffect(() => {
    document.documentElement.dataset.sleep = sleeping ? 'true' : 'false';
  }, [sleeping]);

  // Lives here rather than in the toggle button, which is now only mounted inside Settings.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', !lightMode);
  }, [lightMode]);

  return null;
}
