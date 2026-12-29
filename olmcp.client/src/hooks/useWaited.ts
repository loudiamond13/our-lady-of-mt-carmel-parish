import { useEffect, useState } from 'react';

// D-284: a shorter wait shows nothing.
const quiet = 200;

/** Hides the shapes inside an element and keeps their room. */
export const hiddenShapes = '[&_.animate-skeleton]:invisible';

/** True once `waiting` has lasted 200 ms, and until it ends. */
export function useWaited(waiting: boolean): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(() => setOver(true), quiet);
    return () => {
      clearTimeout(timer);
      setOver(false);
    };
  }, [waiting]);
  return waiting && over;
}
