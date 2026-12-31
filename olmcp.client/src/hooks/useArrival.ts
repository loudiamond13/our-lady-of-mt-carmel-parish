import { useEffect, type RefObject } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

// The place where the visit opened, and whether the visitor has moved on since.
let opened: string | undefined;
let moved = false;

/** For tests: the next page counts as the first one again. */
export function forgetVisit() {
  opened = undefined;
  moved = false;
}

/**
 * Each page calls this once: its tab title, then focus on its heading. The first page takes no focus.
 * A load error passes its `failure`: its heading takes focus for each one, also on the first page.
 */
export function useArrival(title: string | undefined, heading: RefObject<HTMLElement | null>, failure?: unknown) {
  const { key } = useLocation();
  const type = useNavigationType();

  useEffect(() => {
    if (title !== undefined) document.title = title;
  }, [title]);

  useEffect(() => {
    opened ??= key;
    // A link moves on, also from a first screen without this hook. After a reload, Back has another key.
    // After a load error, the page that does load takes focus too.
    moved ||= failure !== undefined || type !== NavigationType.Pop || key !== opened;
    // The router keeps the scroll place, so the focus must not scroll.
    if (moved) heading.current?.focus({ preventScroll: true });
  }, [key, type, heading, failure]);
}
