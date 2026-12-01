import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False during SSR and the hydration pass, true after. Atoms read with `getOnInit` (see
 * `progress.store`) already hold the stored value on the first client render, so anything
 * that prints them must wait for this or React reports a hydration mismatch.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
