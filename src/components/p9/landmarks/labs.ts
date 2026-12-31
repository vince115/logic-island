import { C, ball, beam, box, cone, cyl, dome, group, lamp, on, panel, plinth, ring, type Part, type Piece } from './kit';

/*
 * 互動實驗島 (home map, 2026-12-28): the Lab Dome, the Graph Garden, the Array Ground and the Playback Board, one
 * for each kind of lab (home-map.ts LAB_UNITS). Its labs let
 * you put in your own data and step through what happens, so what stands here is what you would watch and press.
 */
const CELLS = ['#4285f4', '#34a853', '#f4b400', '#db4437', '#8a4fd1'] as const;

export function labsPieces(accent: string): Piece[] {
  // Lab dome: a round hall under a glass dome, an accent band, a lit ring of windows and a telescope arm.
  const lab: Part[] = [
    cyl(.72, .78, .14, C.stoneDark, [0, .07, 0], 12), cyl(.62, .66, .5, C.white, [0, .39, 0], 14),
    cyl(.67, .67, .1, C.window, [0, .42, 0], 14, { glow: true }), cyl(.68, .68, .07, accent, [0, .62, 0], 14),
    dome(.6, C.glass, [0, .66, 0]), ring(.6, .035, C.steel, [0, .67, 0]), beam([-.42, .98, 0], [.42, 1.32, 0], .05, .05, C.steel),
    cyl(.09, .13, .6, C.steel, [.3, 1.34, 0], 8, { roll: -1.1 }), ball(.07, C.gold, [0, 1.3, 0], { glow: true }),
    box(.24, .32, .1, C.woodDark, [0, .3, .64]),
  ];
  // Graph garden (圖論): six places and the ways between them; the start is lit, and the ways it reaches first are gold.
  const nodes = ([[-.46, .34, .22], [-.12, .72, -.2], [-.08, .3, .3], [.3, .98, .02], [.34, .42, .32], [.52, .56, -.26]] as const), ways = [[0, 1], [0, 2], [1, 3], [2, 4], [4, 5], [3, 5], [1, 2]] as const;
  const graph: Part[] = [
    cyl(.72, .78, .1, C.stone, [0, .05, 0], 12),
    ...nodes.map(([x, y, z]): Part => cyl(.03, .04, y - .1, C.slate, [x, .1 + (y - .1) / 2, z], 6)),
    ...ways.map(([a, b], i): Part => beam([...nodes[a]], [...nodes[b]], .05, .05, i < 2 ? C.gold : C.white)),
    ...nodes.map(([x, y, z], i): Part => ball(i ? .12 : .15, i ? [CELLS[0], CELLS[1], accent, CELLS[3], CELLS[0]][i - 1] : C.gold, [x, y, z], i ? undefined : { glow: true })),
  ];
  // Array ground: seven numbered plates in a row, a bar standing on each, a pointer arch over the one being looked at.
  const ground: Part[] = [
    box(1.3, .05, .62, C.path, [0, .025, 0]),
    ...[.2, .5, .32, .72, .44].flatMap((h, i): Part[] => [box(.22, .05, .3, C.white, [-.5 + i * .25, .075, .02]), box(.15, h, .15, CELLS[i], [-.5 + i * .25, .1 + h / 2, .02])]),
    box(.05, 1.02, .05, C.slate, [.13, .51, -.2]), box(.05, 1.02, .05, C.slate, [.37, .51, -.2]), box(.3, .06, .06, accent, [.25, 1.03, -.2]),
    cone(.08, .14, '#ff6b5a', [.25, .94, -.05], 4, { tilt: Math.PI, glow: true }),
  ];
  // Playback board: a big screen with a play triangle and a progress bar, lamps beside it.
  const board: Part[] = [
    ...plinth(1.05, .5, C.stoneDark, .1), ...group(panel(.95, .6, '#26364a', C.slate, .3), [0, .1, 0]),
    { ...cone(.16, .03, '#8df0c0', [0, .74, .05], 3, { glow: true }), tilt: Math.PI / 2, turn: 0, roll: -Math.PI / 2 },
    box(.7, .04, .02, '#5b7089', [0, .5, .05]), box(.42, .045, .025, C.window, [-.14, .5, .052], { glow: true }),
    // Before it a stack, the last one in on top, and a queue waiting in line (資料結構).
    ...[0, 1, 2, 3].map((i): Part => box(.26, .1, .26, CELLS[i], [-.24, .06 + i * .12, .52])),
    ...[0, 1, 2].map((i): Part => cyl(.07, .08, .2, CELLS[i + 1], [.06 + i * .2, .11, .52], 8)),
    ...lamp([-.55, 0, .35]), ...lamp([.55, 0, .35]),
  ];
  return [...on(0, lab), ...on(1, graph), ...on(2, ground), ...on(3, board)];
}
