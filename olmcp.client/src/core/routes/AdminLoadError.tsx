import { useEffect, type ReactNode } from 'react';
import { useRevalidator } from 'react-router';

import { announce } from '@/components/Announcer';
import { loadingWords } from '@/components/PageArea';
import { useWaited } from '@/hooks/useWaited';
import { AdminShell } from '@/layouts/AdminFirstLoad';

/**
 * Around the load error of the admin layout. There is no menu to keep, so the message stands alone. After a
 * short wait "Try again" shows the shapes of the menu in its place. The message is only hidden: it still knows
 * that it was tried, so a second failure opens the page fresh, or shows it again without a connection (D-366).
 */
export function AdminLoadError({ children }: { children: ReactNode }) {
  const waited = useWaited(useRevalidator().state === 'loading');

  // Taken off when the wait ends.
  useEffect(() => (waited ? announce(loadingWords) : undefined), [waited]);

  return (
    <>
      <main hidden={waited}>{children}</main>
      {waited && <AdminShell shown />}
    </>
  );
}
