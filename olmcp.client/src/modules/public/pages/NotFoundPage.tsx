import { Link } from 'react-router';

const link = 'inline-flex min-h-11 items-center font-semibold underline';

// Words from D-265. The looks stay plain until the shared message layout.
export default function NotFoundPage() {
  return (
    <>
      <h1>We could not find that page.</h1>
      <p>It may have moved, or the address may be mistyped.</p>
      <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-control border px-5 font-semibold">
        Go to the home page
      </Link>
      <p className="mt-4 flex gap-6">
        <Link to="/mass-times" className={link}>
          Mass Times
        </Link>
        <Link to="/news" className={link}>
          News
        </Link>
      </p>
    </>
  );
}
