import LoadError from './LoadError';

/** D-384: when a layout itself breaks, nothing is left to stand in, so the message stands alone. */
export function MessageAlone() {
  return (
    <main>
      <LoadError />
    </main>
  );
}
