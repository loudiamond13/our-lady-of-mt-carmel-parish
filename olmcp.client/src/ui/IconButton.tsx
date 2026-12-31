import type { ComponentProps, ReactNode } from 'react';

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label' | 'children'> & {
  /** The name in words. It stays the same when the icon changes. */
  label: string;
  icon: ReactNode;
  size?: string;
};

/** The menu button of the headers. */
export function IconButton({
  label,
  icon,
  size = 'size-11 md:size-11.5',
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      className={`inline-flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-control-large bg-ridge-back text-surface hover:bg-placeholder-navy active:bg-ridge-back-facet forced-colors:border ${className ?? ''}`}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
