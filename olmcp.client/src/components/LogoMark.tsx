// In high contrast all lines take the color of the text (D-359).
const looks = {
  navy: {
    lines: 'stroke-surface forced-colors:stroke-[CanvasText]',
    cross: 'stroke-gold forced-colors:stroke-[CanvasText]',
  },
  white: {
    lines: 'stroke-navy forced-colors:stroke-[CanvasText]',
    cross: 'stroke-primary forced-colors:stroke-[CanvasText]',
  },
};

type LogoMarkProps = {
  /** What the mark lies on. */
  surface: keyof typeof looks;
  /** The size as classes, so that it can change with the screen. */
  size: string;
};

/** The parish's mark: a mountain and a cross in a circle. The words beside it name the parish. */
export function LogoMark({ surface, size }: LogoMarkProps) {
  const { lines, cross } = looks[surface];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 44 44"
      className={`pointer-events-none shrink-0 fill-none stroke-2 ${lines} ${size}`}
    >
      <circle cx="22" cy="22" r="20" />
      <polygon points="8,32 18,18 23,24 28,16 36,32" className="[stroke-linejoin:round]" />
      <line x1="22" y1="6" x2="22" y2="14" className={cross} />
      <line x1="18" y1="10" x2="26" y2="10" className={cross} />
    </svg>
  );
}
