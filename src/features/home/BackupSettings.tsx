'use client';

import { Copy, DatabaseBackup, Upload } from 'lucide-react';
import { useState } from 'react';

/** Only the app's own keys travel in a backup, and only these are ever written back. */
const BACKUP_KEYS = [
  'currentPet',
  'isSleeping',
  'stats',
  'petProfiles',
  'customPets',
  'unlockedFoodIds',
  'messages',
  'progress',
  'lastSeen',
  'isSoundEnabled',
  'soundVolume',
  'isLightMode',
];

// A loop, not fromCharCode(...bytes): custom pet photos make backups large enough to blow the arg limit.
const encode = (text: string) => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const decode = (code: string) => new TextDecoder().decode(Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0)));

/** Returns the restorable entries, or null if the code is not a backup. */
const parseBackup = (code: string): Record<string, string> | null => {
  try {
    const data = JSON.parse(decode(code));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const entries = Object.entries(data).filter(([k, v]) => BACKUP_KEYS.includes(k) && typeof v === 'string');
    // Every value must itself be valid JSON, since atomWithStorage will JSON.parse it.
    entries.forEach(([, v]) => JSON.parse(v as string));
    return entries.length ? (Object.fromEntries(entries) as Record<string, string>) : null;
  } catch {
    return null;
  }
};

export const BackupSettings = () => {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  const exportBackup = async () => {
    const data = Object.fromEntries(BACKUP_KEYS.flatMap((k) => (localStorage.getItem(k) === null ? [] : [[k, localStorage.getItem(k)]])));
    const backup = encode(JSON.stringify(data));
    setCode(backup);
    try {
      await navigator.clipboard.writeText(backup);
      setMessage('Backup code copied. Keep it somewhere safe.');
    } catch {
      setMessage('Copy the code below and keep it somewhere safe.');
    }
  };

  const importBackup = () => {
    const entries = parseBackup(code);
    if (!entries) {
      setMessage('That code is not a valid backup.');
      return;
    }
    if (!window.confirm('Restore this backup? Your current progress will be replaced.')) return;
    Object.entries(entries).forEach(([k, v]) => localStorage.setItem(k, v));
    window.location.reload();
  };

  return (
    <div className='space-y-3 rounded-2xl bg-wall p-4'>
      <div className='flex items-center gap-3'>
        <div className='rounded-xl bg-tint-accent p-3 text-accent'>
          <DatabaseBackup size={24} />
        </div>
        <div className='flex flex-col'>
          <span className='font-bold text-ink'>Backup & restore</span>
          <span className='text-xs font-medium text-muted'>Move your pet to another device</span>
        </div>
      </div>
      <label htmlFor='backup-code' className='sr-only'>
        Backup code
      </label>
      <textarea
        id='backup-code'
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder='Paste a backup code here to restore'
        rows={3}
        className='w-full resize-none rounded-xl border border-transparent bg-card p-2 font-mono text-[11px] text-slate-700'
      />
      <div className='flex gap-2'>
        <button
          type='button'
          onClick={exportBackup}
          className='flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-xs font-black text-white transition-colors'
        >
          <Copy size={14} /> Create backup
        </button>
        <button
          type='button'
          onClick={importBackup}
          disabled={!code.trim()}
          className='flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-track py-2 text-xs font-black text-slate-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50 dark:text-white'
        >
          <Upload size={14} /> Restore
        </button>
      </div>
      {message && (
        <p role='status' className='text-xs font-semibold text-muted'>
          {message}
        </p>
      )}
    </div>
  );
};
