import { ridgelineShapes, type RidgeColor } from './ridgelineShapes';

const fills: Record<RidgeColor, string> = {
  'ridge-back': 'fill-ridge-back',
  'ridge-back-facet': 'fill-ridge-back-facet',
  'ridge-middle': 'fill-ridge-middle',
  'ridge-middle-facet': 'fill-ridge-middle-facet',
  'page-public': 'fill-page-public',
};

type Point = readonly [across: number, down: number];

// The part of a closed shape on one side of an upright line.
function cut(points: readonly Point[], at: number, keeps: (across: number) => boolean): Point[] {
  return points.flatMap((point, index) => {
    const before = points.at(index - 1)!;
    const kept = keeps(point[0]) ? [point] : [];
    if (keeps(point[0]) === keeps(before[0])) return kept;
    const down = before[1] + ((point[1] - before[1]) * (at - before[0])) / (point[0] - before[0]);
    return [[at, down] as const, ...kept];
  });
}

// Tablets show the middle 960 of the drawing's 1440, phones the middle 720. The shapes are cut there: a drawing
// wider than the screen would count as a sideways scroll, also where nothing of it shows.
const views = [
  { from: 360, to: 1080, show: 'md:hidden' },
  { from: 240, to: 1200, show: 'max-md:hidden xl:hidden' },
  { from: 0, to: 1440, show: 'max-xl:hidden' },
].map(({ from, to, show }) => ({
  show,
  box: `${from} 0 ${to - from} 300`,
  shapes: ridgelineShapes.flatMap(({ color, points }) => {
    const inside = cut(
      cut(points, from, (across) => across >= from),
      to,
      (across) => across <= to,
    );
    return inside.length ? [{ color, list: inside.map((point) => point.join(',')).join(' ') }] : [];
  }),
}));

/** The hills at the foot of a navy block, stretched to its width. Their height does not grow with the text (D-330). */
export function Ridgeline({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none h-[170px] overflow-hidden md:h-[200px] xl:h-[250px] ${className ?? ''}`}
    >
      {views.map(({ show, box, shapes }) => (
        <svg key={box} viewBox={box} preserveAspectRatio="none" className={`h-full w-full ${show}`}>
          {shapes.map(({ color, list }) => (
            <polygon key={list} points={list} className={fills[color]} />
          ))}
        </svg>
      ))}
    </div>
  );
}
