import { createElement, useEffect, type ComponentType } from 'react';
import { useLoaderData } from 'react-router';

import { forgetTry, untilTryIsDrawn } from './LoadError';

// D-286: a page that needs longer counts as failed.
const limit = 15_000;

type Loaded = { Page: ComponentType };

function withinLimit<T>(loading: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The page took too long.')), limit);
    loading.then(
      (page) => {
        clearTimeout(timer);
        resolve(page);
      },
      // An error of its own each time, so that the load error sees every failure.
      (cause: unknown) => {
        clearTimeout(timer);
        reject(new Error('The page could not load.', { cause }));
      },
    );
  });
}

function LoadedPage() {
  const { Page } = useLoaderData<Loaded>();
  // It was drawn, so the next failure is a first one again.
  useEffect(forgetTry);
  return createElement(Page);
}

/**
 * The part of a page's route that loads its file. It is a `loader` and not the router's `lazy`: after a failed
 * `lazy` the router draws nothing but the root, so the layout and the message would be gone.
 */
export const lazyPage = (load: () => Promise<ComponentType>) => ({
  loader: async (): Promise<Loaded> => {
    const Page = await withinLimit(load());
    await untilTryIsDrawn();
    return { Page };
  },
  Component: LoadedPage,
});
