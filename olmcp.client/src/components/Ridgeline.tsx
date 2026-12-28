import { ridgelineShapes, type RidgeColor } from './ridgelineShapes';

const fills: Record<RidgeColor, string> = {
  'ridge-back': 'fill-ridge-back',
  'ridge-back-facet': 'fill-ridge-back-facet',
  'ridge-middle': 'fill-ridge-middle',
  'ridge-middle-facet': 'fill-ridge-middle-facet',
  'page-public': 'fill-page-public',
};

/**
 * The hills at the foot of a navy block, stretched to its width.
 * Tablets show the middle 960 of the drawing's 1440, phones the middle 720.
 */
export function Ridgeline({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none h-42.5 overflow-hidden md:h-50 xl:h-62.5 ${className ?? ''}`}
    >
      <svg
        viewBox="0 0 1440 300"
        preserveAspectRatio="none"
        className="-ml-[50%] h-full w-[200%] md:-ml-[25%] md:w-[150%] xl:ml-0 xl:w-full"
      >
        {ridgelineShapes.map(({ color, points }) => {
          const list = points.map((point) => point.join(',')).join(' ');
          return <polygon key={list} points={list} className={fills[color]} />;
        })}
      </svg>
    </div>
  );
}
