'use client';

import { useHydrated } from '@/hooks/useHydrated';

/** Renders children only after hydration; see `useHydrated`. */
export const AppClientOnly = ({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) =>
  useHydrated() ? children : fallback;
