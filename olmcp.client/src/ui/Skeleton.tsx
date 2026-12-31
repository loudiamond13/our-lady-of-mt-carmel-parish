import type { AnimationEvent } from 'react';

/** What the shape lies on: the light page, a white panel or sidebar, or navy. */
type Surface = 'page' | 'panel' | 'navy';

const colors: Record<Surface, string> = {
  page: 'bg-placeholder-light',
  panel: 'bg-divider',
  navy: 'bg-placeholder-navy',
};

// Every fade counts from the same moment, so shapes that appear later are in step.
function fadeTogether(event: AnimationEvent) {
  for (const animation of event.currentTarget.getAnimations()) {
    animation.startTime = 0;
  }
}

/**
 * A shape over each line of the real words, so it wraps and measures as they do. A shape is as high as its own
 * font size makes it: with a smaller one it is about as tall as the letters (D-367). The words get theirs back.
 */
export function SkeletonLine({ surface, children }: { surface: Surface; children: string }) {
  return (
    <span
      aria-hidden="true"
      className={`animate-skeleton rounded-line box-decoration-clone text-[0.625em] ${colors[surface]}`}
      onAnimationStart={fadeTogether}
    >
      {/* Not only clear: a check of contrast reads clear words too. */}
      <span className="invisible text-[1.6em]">{children}</span>
    </span>
  );
}

/** A shape in place of a part. The size and the radius are classes, those of the real part. */
export function SkeletonBlock({ surface, size, radius }: { surface: Surface; size: string; radius: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-skeleton ${size} ${radius} ${colors[surface]}`}
      onAnimationStart={fadeTogether}
    />
  );
}
