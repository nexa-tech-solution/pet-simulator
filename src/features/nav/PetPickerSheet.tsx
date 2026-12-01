'use client';

import { PetSelector } from '@/features/home/PetSelector';
import { X } from 'lucide-react';
import { useEffect } from 'react';

/** Bottom sheet opened from the pet in the nav bar. */
export const PetPickerSheet = ({ onClose }: { onClose: () => void }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className='fixed inset-0 z-50 flex items-end justify-center bg-[#14213a]/30 backdrop-blur-[2px]' onClick={onClose}>
      <div
        role='dialog'
        aria-modal='true'
        aria-label='Choose your pet'
        onClick={(e) => e.stopPropagation()}
        className='clay max-h-[80dvh] w-full max-w-[560px] overflow-y-auto rounded-b-none! px-5 pb-[calc(var(--safe-area-bottom)+24px)] pt-5 animate-[slideUp_0.35s_cubic-bezier(0.16,1,0.3,1)]'
      >
        <div className='mb-3 flex items-center justify-between'>
          <h2 className='font-display text-2xl font-extrabold'>Choose your pet</h2>
          <button
            type='button'
            aria-label='Close'
            onClick={onClose}
            className='clay clay-press flex h-10 w-10 cursor-pointer items-center justify-center rounded-full!'
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>
        <PetSelector onPicked={onClose} />
      </div>
    </div>
  );
};
