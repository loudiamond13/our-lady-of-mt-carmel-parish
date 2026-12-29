// The first load draws the frame of a public page, and the layout of the page then draws it anew. These two
// refs hand the focus from a part of the first frame to the same part of the second.
let held = -1;

// The links and buttons around the content of a page, and the page area itself.
const parts = (frame: Element) =>
  [...frame.querySelectorAll<HTMLElement>('a, button, main')].filter((part) => !part.parentElement!.closest('main'));

/** For the frame of the first load: notes what has the focus when it goes. */
export function keepFocus(frame: HTMLElement | null) {
  return () => {
    held = frame ? parts(frame).findIndex((part) => part === document.activeElement) : -1;
  };
}

/** For the frame that takes its place. */
export function takeFocus(frame: HTMLElement | null) {
  if (frame) parts(frame)[held]?.focus({ preventScroll: true });
  held = -1;
}
