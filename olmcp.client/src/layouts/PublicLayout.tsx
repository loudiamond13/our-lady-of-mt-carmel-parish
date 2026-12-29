import { Outlet } from 'react-router';

import { PageLink } from '@/core/routes/PageLink';

export default function PublicLayout() {
  return (
    <>
      <header>
        <PageLink to="/">Our Lady of Mt. Carmel Parish</PageLink>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
