import { Link, Outlet } from 'react-router';

export default function PublicLayout() {
  return (
    <>
      <header>
        <Link to="/">Our Lady of Mt. Carmel Parish</Link>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
