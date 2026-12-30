import type { ComponentProps, ReactNode } from 'react';

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> & {
  /** The name in words. It stays the same when the icon changes. */
  label: string;
  icon: ReactNode;
};

/** The menu button of the headers. */
export function IconButton({ label, icon, type = 'button', className, ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control-large bg-ridge-back text-surface hover:bg-placeholder-navy active:bg-ridge-back-facet md:size-11.5 forced-colors:border ${className ?? ''}`}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
