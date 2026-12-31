import type { ComponentProps } from 'react';

/** The one top heading of a page. Code can focus it, and Tab passes it by. */
export function PageHeading({ children, ...props }: ComponentProps<'h1'>) {
  return (
    <h1 {...props} tabIndex={-1}>
      {children}
    </h1>
  );
}
