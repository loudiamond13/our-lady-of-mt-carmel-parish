export type ButtonLook = 'main' | 'gold' | 'white' | 'outlined' | 'secondary';

// High contrast takes the fill away, so a line keeps the shape (D-359).
const every =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center text-center disabled:cursor-default aria-disabled:cursor-default forced-colors:border forced-colors:aria-disabled:border-[GrayText] forced-colors:aria-disabled:text-[GrayText]';

// Colors are those of the "Control states" table of the UI contract. The navy looks are never disabled.
// A busy button is aria-disabled, and looks like a disabled one (D-365).
const looks: Record<ButtonLook, string> = {
  main: 'rounded-control px-5 text-control font-semibold bg-primary text-surface hover:bg-primary-small active:bg-navy disabled:bg-divider disabled:text-text-secondary aria-disabled:bg-divider aria-disabled:text-text-secondary',
  gold: 'rounded-control-large px-6.5 py-3.75 text-base font-bold bg-gold text-ink hover:bg-surface active:bg-on-navy',
  white:
    'rounded-control px-5 py-2.75 text-base xl:text-control font-semibold bg-surface text-navy hover:bg-pale-blue active:bg-on-navy',
  outlined:
    'rounded-control-large border border-border-on-navy px-6 py-3.5 text-base font-semibold text-surface hover:bg-ridge-back active:bg-placeholder-navy',
  secondary:
    'rounded-control border border-border-secondary px-5 text-control font-semibold bg-surface text-ink hover:bg-pale-blue active:bg-placeholder-light disabled:bg-divider disabled:text-text-secondary aria-disabled:bg-divider aria-disabled:text-text-secondary',
};

/** The classes of a button. A link that looks like a button takes the same ones. */
export const buttonClasses = (look: ButtonLook): string => `${every} ${looks[look]}`;
