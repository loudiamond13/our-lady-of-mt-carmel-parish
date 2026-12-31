import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';

import { useScreenRange } from './useScreenRange';

/**
 * The opening and closing rules of every menu (D-295). No menu is a dialog, so no focus is trapped.
 * Put the panel right after its button in reading order, so that Tab goes from one into the other.
 */
export function useMenu() {
  const range = useScreenRange();
  const { pathname } = useLocation();
  // The screen range and page the menu was opened on. Another of either closes it (D-295, D-326).
  const place = `${range} ${pathname}`;
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  if (openedOn !== null && openedOn !== place) setOpenedOn(null);
  const open = openedOn === place;

  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement | null>(null);
  const setPanel = useCallback((element: HTMLElement | null) => {
    panel.current = element;
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpenedOn(null);
    const inside = (target: EventTarget | null) =>
      target instanceof Node && [button.current, panel.current].some((part) => part?.contains(target));
    let tabbing = false;

    const keyDown = (event: KeyboardEvent) => {
      tabbing = event.key === 'Tab';
      if (event.key === 'Escape') {
        close();
        button.current?.focus();
      }
    };
    const keyUp = () => {
      tabbing = false;
    };
    // Only a Tab: a press takes the focus before it ends, and closing then would move what is pressed.
    const focusOut = (event: FocusEvent) => {
      if (tabbing && inside(event.target) && !inside(event.relatedTarget)) close();
    };
    // A finished press, also on another menu's button. The path holds even when the target has gone.
    const click = (event: MouseEvent) => {
      const path = event.composedPath();
      const holds = (part: Element | null) => part !== null && path.includes(part);
      const onLink = event.target instanceof Element && event.target.closest('a') !== null;
      if (holds(panel.current) ? onLink : !holds(button.current)) close();
    };

    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    document.addEventListener('focusout', focusOut);
    document.addEventListener('click', click);
    return () => {
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
      document.removeEventListener('focusout', focusOut);
      document.removeEventListener('click', click);
    };
  }, [open]);

  return {
    open,
    buttonProps: {
      ref: button,
      'aria-expanded': open,
      'aria-controls': panelId,
      onClick: () => setOpenedOn(open ? null : place),
    },
    // Inert: a menu that slides shut still shows for a moment, and can no longer be used.
    panelProps: { ref: setPanel, id: panelId, hidden: !open, inert: !open },
  };
}
