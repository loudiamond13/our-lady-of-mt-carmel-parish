import { cdp } from 'vitest/browser';

/** Windows high contrast: the browser puts a few strong colors in place of those of the page (D-359). */
export const highContrast = (on: boolean) =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: on ? 'active' : '' }] });

/** What a system color such as CanvasText is at this moment. */
export function systemColor(name: string) {
  const probe = document.createElement('i');
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}
