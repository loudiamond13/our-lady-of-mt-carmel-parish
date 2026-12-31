import type { ComponentProps } from 'react';

import { buttonClasses, type ButtonLook } from './buttonClasses';

type ButtonProps = ComponentProps<'button'> & {
  look: ButtonLook;
  /** Working: it stays focusable, and a press does nothing. */
  busy?: boolean;
};

export function Button({ look, busy = false, type = 'button', className, onClick, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${buttonClasses(look)} ${className ?? ''}`}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) {
          // Also keeps a submit button from sending its form again.
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    />
  );
}
