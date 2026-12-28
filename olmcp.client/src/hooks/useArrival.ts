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

/** Each page calls this once: its tab title, then focus on its heading. The first page takes no focus. */
export function useArrival(title: string, heading: RefObject<HTMLElement | null>) {
  const { key } = useLocation();
  const type = useNavigationType();

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    opened ??= key;
    // A link moves on, also from a first screen without this hook. After a reload, Back has another key.
    moved ||= type !== NavigationType.Pop || key !== opened;
    // The router keeps the scroll place, so the focus must not scroll.
    if (moved) heading.current?.focus({ preventScroll: true });
  }, [key, type, heading]);
}
