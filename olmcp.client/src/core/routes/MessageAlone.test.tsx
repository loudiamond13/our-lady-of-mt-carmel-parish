import '../../index.css';

import axe from 'axe-core';
import { useLocation } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { announce } from '@/components/Announcer';
import { forgetVisit } from '@/hooks/useArrival';

import { forgetTry } from './LoadError';
import { openFresh } from './openFresh';
import { createAppRouter } from './router';

// The real one leaves the page, which a test cannot do.
vi.mock('./openFresh', () => ({ openFresh: vi.fn<() => void>() }));

const broken = vi.hoisted(() => ({ part: '' }));

// Drawn again on each move to another page, as a part that shows the current page is.
function useBreak(part: string) {
  useLocation();
  if (broken.part === part) throw new Error('a detail that no visitor reads');
}
vi.mock('@/modules/public/components/PublicHeader', async (original) => {
  const { PublicHeader } = await original<typeof import('@/modules/public/components/PublicHeader')>();
  return {
    PublicHeader: () => {
      useBreak('header');
      return <PublicHeader />;
    },
  };
});
vi.mock('@/modules/public/components/PublicFooter', async (original) => {
  const { PublicFooter } = await original<typeof import('@/modules/public/components/PublicFooter')>();
  return {
    PublicFooter: ({ className }: { className: string }) => {
      useBreak('footer');
      return <PublicFooter className={className} />;
    },
  };
});
vi.mock('@/modules/public/components/BottomMenu', async (original) => {
  const { BottomMenu } = await original<typeof import('@/modules/public/components/BottomMenu')>();
  return {
    BottomMenu: () => {
      useBreak('bottom menu');
      return <BottomMenu />;
    },
  };
});
vi.mock('@/modules/admin/components/AdminPhoneHeader', async (original) => {
  const { AdminPhoneHeader } = await original<typeof import('@/modules/admin/components/AdminPhoneHeader')>();
  return {
    AdminPhoneHeader: () => {
      useBreak('admin header');
      return <AdminPhoneHeader />;
    },
  };
});

const couldNotLoad = 'This page could not load.';
const checkAndTry = 'Check your connection and try again.';

beforeEach(async () => {
  await page.viewport(390, 844);
  forgetVisit();
  forgetTry();
  announce('');
  broken.part = '';
  vi.mocked(openFresh).mockReset();
  // React and the router both write such an error to the console, which other tests do not allow.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  await page.viewport(414, 896);
});

async function open(address: string) {
  window.history.replaceState(null, '', address);
  const router = createAppRouter();
  const screen = await render(<RouterProvider router={router} />);
  const main = screen.getByRole('main');
  return {
    screen,
    router,
    heading: (name: string) => main.getByRole('heading', { level: 1, name, exact: true }),
    tryAgain: main.getByRole('button', { name: 'Try again' }),
  };
}

type Opened = Awaited<ReturnType<typeof open>>;

async function expectMessageAlone({ screen, heading, tryAgain }: Opened) {
  await expect.element(heading(couldNotLoad)).toHaveFocus();
  await expect.element(tryAgain).toBeVisible();
  await expect.element(screen.getByRole('status')).toHaveTextContent(checkAndTry);
  for (const role of ['banner', 'contentinfo', 'navigation']) {
    await expect.element(screen.getByRole(role)).not.toBeInTheDocument();
  }
  expect(document.body.textContent).not.toContain('detail');
}

for (const [part, address, first, next] of [
  ['header', '/', 'Our Lady of Mt. Carmel Parish', '/news'],
  ['footer', '/', 'Our Lady of Mt. Carmel Parish', '/news'],
  ['bottom menu', '/', 'Our Lady of Mt. Carmel Parish', '/news'],
  ['admin header', '/admin', 'Dashboard', '/admin/mass-schedule'],
] as const) {
  test(`D-384: when the ${part} breaks, the message stands alone, and "Try again" brings the page`, async () => {
    const app = await open(address);
    await expect.element(app.heading(first)).toBeVisible();

    // A line that comes with its words already in it is often not read out, so the same one stays.
    const line = app.screen.getByRole('status').element();

    broken.part = part;
    await app.router.navigate(next);

    await expectMessageAlone(app);
    expect(app.screen.getByRole('status').element()).toBe(line);
    broken.part = '';
    await app.tryAgain.click();
    await expect.element(app.screen.getByRole('banner')).toBeVisible();
    await expect.element(app.heading(couldNotLoad)).not.toBeInTheDocument();
    expect(openFresh).not.toHaveBeenCalled();
  });
}

test('D-384: when the header breaks again after "Try again", the page opens fresh', async () => {
  const app = await open('/');
  await expect.element(app.heading('Our Lady of Mt. Carmel Parish')).toBeVisible();
  broken.part = 'header';
  await app.router.navigate('/news');
  await expect.element(app.tryAgain).toBeVisible();

  await app.tryAgain.click();

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
});

// The shapes of the first load have the real header around them, above every layout.
test('D-384: a header that breaks on the first page shows the message too, and axe finds nothing', async () => {
  broken.part = 'header';
  const app = await open('/news');

  await expectMessageAlone(app);

  const { violations } = await axe.run(document.body);
  expect(violations.map((violation) => violation.id)).toEqual([]);
});
