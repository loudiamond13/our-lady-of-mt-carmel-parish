import { Outlet, ScrollRestoration } from 'react-router';

import { Announcer } from '@/components/Announcer';

/** Above every layout, once: the scroll place of each page, and the line that reads out messages. */
export default function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <Announcer />
    </>
  );
}
