import '../../../index.css';

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { adminNotReadyAddresses, type AdminAddress } from '@/core/routes/pageFiles';
import { forgetVisit } from '@/hooks/useArrival';

import AdminNotReadyPage from './AdminNotReadyPage';

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the first page';
});

async function open(address: AdminAddress) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <main>
            <AdminNotReadyPage address={address} />
          </main>
        ),
      },
    ],
    { initialEntries: [address] },
  );
  const screen = await render(<RouterProvider router={router} />);
  return screen.getByRole('main');
}

const names = [
  'Parish Information',
  'Pages and Links',
  'Mass Schedule',
  'News and Bulletin Board',
  'Weekly Bulletins (PDF)',
  'Users and Roles',
];

test.for(adminNotReadyAddresses.map((address, index) => [address, names[index]!] as const))(
  '%s has the heading "%s", the one sentence and its tab title',
  async ([address, name]) => {
    const main = await open(address);

    await expect.element(main.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
    await expect.poll(() => document.title).toBe(`${name} | OLMC Admin`);
    // D-285: nothing else.
    expect(main.element().textContent).toBe(`${name}This page is not ready yet.`);
    expect(main.element().querySelectorAll('a, button, input')).toHaveLength(0);
  },
);
