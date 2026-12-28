export type RidgeColor = 'ridge-back' | 'ridge-back-facet' | 'ridge-middle' | 'ridge-middle-facet' | 'page-public';

type Shape = { color: RidgeColor; points: readonly (readonly [across: number, down: number])[] };

/** The ridgeline of the UI contract, on a drawing of 1440 by 300, from back to front. Each color is a token. */
export const ridgelineShapes: readonly Shape[] = [
  {
    color: 'ridge-back',
    points: [
      [0, 190],
      [140, 120],
      [230, 160],
      [420, 90],
      [560, 170],
      [735, 20],
      [900, 170],
      [1010, 130],
      [1180, 200],
      [1330, 120],
      [1440, 180],
      [1440, 286],
      [0, 286],
    ],
  },
  {
    color: 'ridge-back-facet',
    points: [
      [735, 20],
      [900, 170],
      [820, 210],
      [760, 130],
    ],
  },
  {
    color: 'ridge-back-facet',
    points: [
      [420, 90],
      [560, 170],
      [470, 190],
    ],
  },
  {
    color: 'ridge-back-facet',
    points: [
      [1330, 120],
      [1440, 180],
      [1370, 200],
    ],
  },
  {
    color: 'ridge-back-facet',
    points: [
      [140, 120],
      [230, 160],
      [170, 180],
    ],
  },
  {
    color: 'ridge-middle',
    points: [
      [0, 240],
      [180, 190],
      [330, 230],
      [520, 165],
      [690, 235],
      [860, 180],
      [1040, 240],
      [1220, 190],
      [1440, 235],
      [1440, 286],
      [0, 286],
    ],
  },
  {
    color: 'ridge-middle-facet',
    points: [
      [520, 165],
      [690, 235],
      [580, 250],
    ],
  },
  {
    color: 'ridge-middle-facet',
    points: [
      [860, 180],
      [1040, 240],
      [920, 252],
    ],
  },
  {
    color: 'ridge-middle-facet',
    points: [
      [1220, 190],
      [1440, 235],
      [1290, 250],
    ],
  },
  {
    color: 'ridge-middle-facet',
    points: [
      [180, 190],
      [330, 230],
      [230, 240],
    ],
  },
  {
    color: 'page-public',
    points: [
      [0, 262],
      [260, 238],
      [480, 266],
      [760, 234],
      [1020, 268],
      [1240, 240],
      [1440, 262],
      [1440, 300],
      [0, 300],
    ],
  },
];
