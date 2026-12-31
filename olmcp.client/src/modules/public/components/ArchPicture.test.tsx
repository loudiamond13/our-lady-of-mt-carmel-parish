import '../../../index.css';

import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import arch from '@/assets/arch.svg';

import { ArchPicture } from './ArchPicture';

// Bytes that are no picture, so it fails without a request.
const broken = 'data:image/png;base64,AAAA';

const sizes = [
  { screen: [390, 844], width: 280, height: 350, radius: '140px' },
  { screen: [834, 1000], width: 300, height: 470, radius: '150px' },
  { screen: [1440, 900], width: 460, height: 600, radius: '230px' },
] as const;

async function open([width, height]: readonly [number, number], src?: string) {
  await page.viewport(width, height);
  const screen = await render(<ArchPicture {...(src ? { src } : {})} />);
  const picture = screen.container.querySelector('img');
  const shape = screen.container.firstElementChild;
  if (!picture || !(shape instanceof HTMLElement)) throw new Error('there is no arch');
  return { screen, picture, shape };
}

const sizeOf = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return [width, height];
};

const gone = (shape: HTMLElement) => expect.poll(() => shape.querySelector('img')).toBeNull();

test('the picture is the drawing of the project, skipped by screen readers and not loaded lazily', async () => {
  const { screen, picture } = await open([1440, 900]);

  expect(picture.getAttribute('src')).toBe(arch);
  expect(picture.getAttribute('alt')).toBe('');
  expect([picture.getAttribute('width'), picture.getAttribute('height')]).toEqual(['460', '600']);
  expect(picture.loading).not.toBe('lazy');
  expect(screen.getByRole('img').elements()).toHaveLength(0);
  await expect.poll(() => picture.naturalWidth).toBe(460);
});

for (const { screen: size, width, height, radius } of sizes) {
  test(`at ${size[0]} px the arch is ${width} by ${height}, round at the top and square at the bottom`, async () => {
    const { shape } = await open(size, broken);
    await gone(shape);

    expect(sizeOf(shape)).toEqual([width, height]);
    const style = getComputedStyle(shape);
    expect(style.backgroundColor).toBe(c.placeholderNavy);
    expect([style.borderTopLeftRadius, style.borderTopRightRadius]).toEqual([radius, radius]);
    expect([style.borderBottomLeftRadius, style.borderBottomRightRadius]).toEqual(['0px', '0px']);
    expect(style.overflow).toBe('hidden');
  });
}

// Every pixel that a screenshot of the arch shows inside its shape, other than the color of the frame. The smooth
// pixels of the curve itself are left out.
async function otherPixels(shape: HTMLElement) {
  const data = await page.elementLocator(shape).screenshot({ save: false });
  const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext('2d')!;
  context.drawImage(bitmap, 0, 0);
  const pixels = context.getImageData(0, 0, width, height).data;
  const radius = width / 2;
  let other = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y < radius && Math.hypot(x + 0.5 - radius, y + 0.5 - radius) > radius - 1.5) continue;
      const at = (y * width + x) * 4;
      if (`rgb(${pixels[at]}, ${pixels[at + 1]}, ${pixels[at + 2]})` !== c.placeholderNavy) other++;
    }
  }
  return { size: [width, height], other };
}

// D-298.
test('a picture that fails leaves the color, with no sign of a broken picture', async () => {
  const { shape } = await open([834, 1000], broken);
  await gone(shape);

  expect(await otherPixels(shape)).toEqual({ size: [300, 470], other: 0 });
});

test('another picture fills the same space', async () => {
  const wide = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1000" height="200"%3E%3C/svg%3E';
  const { picture, shape } = await open([390, 844], wide);
  await expect.poll(() => picture.naturalWidth).toBe(1000);

  expect(picture.getAttribute('src')).toBe(wide);
  expect(sizeOf(shape)).toEqual([280, 350]);
  expect(sizeOf(picture)).toEqual([280, 350]);
  expect(getComputedStyle(picture).objectFit).toBe('cover');
});

test('a new picture is tried after one that failed', async () => {
  const { screen, shape } = await open([390, 844], broken);
  await gone(shape);

  await screen.rerender(<ArchPicture src={arch} />);

  await expect.poll(() => shape.querySelector('img')?.naturalWidth).toBe(460);
});
