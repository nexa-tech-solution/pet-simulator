'use client';

import { isLightMode } from '@/store/theme.store';
import { useAtom } from 'jotai';
import { Cloud, Moon, Star, Sun } from 'lucide-react';
import { useLayoutEffect } from 'react';

export const AppChangeModeButton = () => {
  const [lightMode, setLightMode] = useAtom(isLightMode);

  const handleToggle = () => {
    const next = !lightMode;
    setLightMode(next);

    // Update <html> class for Tailwind
    // if (next) document.documentElement.classList.remove('dark');
    // else document.documentElement.classList.add('dark');
  };

  // EFFECT
  useLayoutEffect(() => {
    if (lightMode) document.documentElement.classList.remove('dark');
    else document.documentElement.classList.add('dark');
  }, [lightMode]);

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        handleToggle();
      }}
      aria-label={lightMode ? 'Switch to dark mode' : 'Switch to light mode'}
      className={`relative h-10 w-[68px] cursor-pointer rounded-full border border-line p-[3px] transition-colors duration-500 ${lightMode ? 'bg-tint-sky' : 'bg-indigo-950'}`}
    >
      {/* Background Icons */}
      <div className='absolute inset-0 flex justify-between items-center px-2 opacity-50'>
        <Cloud size={12} className={`text-white transition-opacity duration-300 ${lightMode ? 'opacity-100' : 'opacity-0'}`} />
        <Star
          size={10}
          className={`text-yellow-200 transition-opacity duration-300 ${lightMode ? 'opacity-0' : 'opacity-100'}`}
          fill='currentColor'
        />
      </div>

      {/* Moving Knob */}
      <div
        className={`relative z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full border border-line transition-transform duration-500 ${lightMode ? 'translate-x-0 bg-amber-300 text-ink' : 'translate-x-7 bg-slate-600 text-yellow-300'}`}
      >
        {lightMode ? <Sun size={14} fill='currentColor' /> : <Moon size={14} fill='currentColor' />}
      </div>
    </button>
  );
};
