'use client';

import { Image as ImageIcon, Upload } from 'lucide-react';
import { ChangeEvent } from 'react';

type ImageControlsProps = {
  imageUrl: string;
  setImageUrl: (imageUrl: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  setSavedText: (text: string) => void;
};

export const ImageControls = ({ imageUrl, setImageUrl, fileInputRef, handleFileChange, setSavedText }: ImageControlsProps) => (
  <div className='flex flex-col gap-2'>
    <label className='flex flex-col gap-2'>
      <span className='text-xs font-bold uppercase text-muted flex items-center gap-1.5'>
        <ImageIcon size={14} /> Image URL
      </span>
      <input
        value={imageUrl}
        onChange={(event) => {
          setImageUrl(event.target.value);
          setSavedText('');
        }}
        placeholder='https://example.com/pet.png'
        className='w-full rounded-xl border border-slate-200 bg-card px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-indigo-400'
      />
    </label>
    <button
      type='button'
      onClick={() => fileInputRef.current?.click()}
      className='h-10 w-fit px-3 rounded-xl bg-card border border-slate-200 text-slate-700 dark:text-white text-sm font-bold flex items-center gap-2 transition'
    >
      <Upload size={16} /> Upload
    </button>
    <input ref={fileInputRef} type='file' accept='image/png,image/jpeg,image/webp,image/gif' onChange={handleFileChange} className='hidden' />
  </div>
);
