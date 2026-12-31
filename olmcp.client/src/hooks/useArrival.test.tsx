import '../index.css';

import { StrictMode, useRef, useState } from 'react';
import { createBrowserRouter, createMemoryRouter, Link, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { PageHeading } from '../components/PageHeading';
import { forgetVisit, useArrival } from './useArrival';

const title = (name: string) => `${name} | Parish`;

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the first page';
  window.history.replaceState(null, '', '/');
  window.scrollTo(0, 0);
});

function Page({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(title(name), heading);
  return (
    <>
      <PageHeading ref={heading}>{name}</PageHeading>
      <div style={{ height: 3000 }} />
    </>
  );
}

// The links stay while the pages change, as in a layout.
function Layout() {
  return (
    <>
      <nav>
        <Link to="/">Home link</Link> <Link to="/news">News link</Link>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  );
}

const pages = [
  {
    Component: Layout,
    children: [
      { path: '/', element: <Page name="Home" /> },
      { path: '/news', element: <Page name="News" /> },
    ],
  },
];

async function open(address = '/') {
  window.history.replaceState(null, '', address);
  // As the app runs it: React then starts each effect twice.
  const screen = await render(
    <StrictMode>
      <RouterProvider router={createBrowserRouter(pages)} />
    </StrictMode>,
  );
  return {
    heading: (name: string) => screen.getByRole('heading', { level: 1, name }),
    link: (name: string) => screen.getByRole('link', { name }),
  };
}

test('the first load sets the title and takes no focus', async () => {
  const app = await open();

  await expect.element(app.heading('Home')).toBeVisible();

  await expect.poll(() => document.title).toBe(title('Home'));
  expect(document.activeElement).toBe(document.body);
});

test('after a link the title is set first, then the heading has focus', async () => {
  const app = await open();
  await expect.element(app.heading('Home')).toBeVisible();
  const titlesAtFocus: string[] = [];
  const note = (event: FocusEvent) => {
    if (event.target instanceof HTMLHeadingElement) titlesAtFocus.push(document.title);
  };
  document.addEventListener('focusin', note);

  await app.link('News link').click();

  await expect.element(app.heading('News')).toHaveFocus();
  document.removeEventListener('focusin', note);
  expect(titlesAtFocus).toEqual([title('News')]);
});

test('Back and Forward arrive in the same way', async () => {
  const app = await open();
  await app.link('News link').click();
  await expect.element(app.heading('News')).toHaveFocus();

  window.history.back();
  // Also the first page of the visit, now that the visitor comes back to it.
  await expect.element(app.heading('Home')).toHaveFocus();
  expect(document.title).toBe(title('Home'));

  window.history.forward();
  await expect.element(app.heading('News')).toHaveFocus();
  expect(document.title).toBe(title('News'));
});

test('the link of the open page focuses its heading and adds nothing to the history', async () => {
  const app = await open('/news');
  await expect.element(app.heading('News')).toBeVisible();
  const places = window.history.length;

  await app.link('News link').click();

  await expect.element(app.heading('News')).toHaveFocus();
  expect(window.history.length).toBe(places);
});

test('the focus does not move the scroll position', async () => {
  await page.viewport(400, 600);
  const app = await open();
  await expect.element(app.heading('Home')).toBeVisible();
  window.scrollTo(0, 500);

  // A click from code, which scrolls nothing by itself.
  app
    .link('News link')
    .element()
    .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  await expect.element(app.heading('News')).toHaveFocus();
  expect(window.scrollY).toBe(500);
});

test('a reload further on takes no focus, and Back from it does', async () => {
  const router = createMemoryRouter(pages, { initialEntries: ['/', '/news'], initialIndex: 1 });
  const screen = await render(<RouterProvider router={router} />);
  await expect.poll(() => document.title).toBe(title('News'));
  expect(document.activeElement).toBe(document.body);

  await router.navigate(-1);

  await expect.element(screen.getByRole('heading', { name: 'Home' })).toHaveFocus();
});

test('a link from a first screen without this hook still arrives', async () => {
  const router = createMemoryRouter([
    { path: '/', element: <Link to="/news">Try the news</Link> },
    { path: '/news', element: <Page name="News" /> },
  ]);
  const screen = await render(<RouterProvider router={router} />);

  await screen.getByRole('link', { name: 'Try the news' }).click();

  await expect.element(screen.getByRole('heading', { name: 'News' })).toHaveFocus();
});

test('a new title on the same page takes no focus', async () => {
  function Story() {
    const heading = useRef<HTMLHeadingElement>(null);
    const [name, setName] = useState('Story');
    useArrival(title(name), heading);
    return (
      <>
        <Link to="/story">Story link</Link>
        <PageHeading ref={heading}>{name}</PageHeading>
        <button type="button" onClick={() => setName('Longer story')}>
          Read on
        </button>
      </>
    );
  }
  const router = createMemoryRouter([{ path: '/story', element: <Story /> }], { initialEntries: ['/story'] });
  const screen = await render(<RouterProvider router={router} />);
  await screen.getByRole('link', { name: 'Story link' }).click();
  await expect.element(screen.getByRole('heading', { name: 'Story' })).toHaveFocus();

  const readOn = screen.getByRole('button', { name: 'Read on' });
  await readOn.click();

  await expect.poll(() => document.title).toBe(title('Longer story'));
  await expect.element(readOn).toHaveFocus();
});
