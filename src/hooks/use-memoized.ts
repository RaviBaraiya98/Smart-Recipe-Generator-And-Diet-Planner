import { useMemo } from 'react';

/**
 * Memoize expensive calculations
 */
export function useMemoized<T>(factory: () => T, deps: React.DependencyList): T {
  return useMemo(factory, deps);
}

