import { useRef, useCallback } from 'react';

/**
 * Hook to prevent spam clicking on buttons
 */
export function usePreventSpam(delay: number = 1000) {
  const lastClickRef = useRef<number>(0);
  const isBlockedRef = useRef<boolean>(false);

  const preventSpam = useCallback((callback: () => void | Promise<void>) => {
    const now = Date.now();
    
    if (isBlockedRef.current) {
      return;
    }
    
    if (now - lastClickRef.current < delay) {
      return;
    }
    
    lastClickRef.current = now;
    isBlockedRef.current = true;
    
    Promise.resolve(callback()).finally(() => {
      setTimeout(() => {
        isBlockedRef.current = false;
      }, delay);
    });
  }, [delay]);

  return preventSpam;
}

