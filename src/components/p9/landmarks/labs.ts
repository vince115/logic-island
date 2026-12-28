import { C, ball, beam, box, cone, cyl, dome, group, hall, lamp, on, panel, plinth, ring, type Part, type Piece } from './kit';

/*
 * 互動實驗島 (home map, 2026-12-28): the Lab Dome, the Greenhouse, the Array Ground and the Playback Board. Its labs let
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
  // Greenhouse: a long glass hall on ribs, with a row of plants of growing height inside.
  const greenhouse: Part[] = [
    ...plinth(1.2, .8, C.stone, .1),
    { ...cyl(.36, .36, 1.05, C.glass, [0, .32, 0], 12), roll: Math.PI / 2 },
    ...[-.5, -.17, .17, .5].map((x): Part => ({ ...ring(.37, .025, C.white, [x, .32, 0]), tilt: 0, turn: Math.PI / 2 })),
    ...[-.36, -.12, .12, .36].map((x, i): Part => cone(.09, .2 + i * .07, C.leaf, [x, .2 + i * .035, .46], 6)),
    box(1.05, .1, .16, C.wood, [0, .15, .46]),
  ];
  // Array ground: seven numbered plates in a row, a bar standing on each, a pointer arch over the one being looked at.
  const ground: Part[] = [
    box(1.3, .05, .62, C.path, [0, .025, 0]),
    ...[.2, .5, .32, .72, .44].flatMap((h, i): Part[] => [box(.22, .05, .3, C.white, [-.5 + i * .25, .075, .02]), box(.15, h, .15, CELLS[i], [-.5 + i * .25, .1 + h / 2, .02])]),
    box(.05, 1.02, .05, C.slate, [.13, .51, -.2]), box(.05, 1.02, .05, C.slate, [.37, .51, -.2]), box(.3, .06, .06, accent, [.25, 1.03, -.2]),
    cone(.08, .14, '#ff6b5a', [.25, .94, -.05], 4, { tilt: Math.PI, glow: true }),
  ];
  // Playback board: a big screen with a play triangle and a progress bar, a console in front, lamps beside it.
  const board: Part[] = [
    ...plinth(1.05, .5, C.stoneDark, .1), ...group(panel(.95, .6, '#26364a', C.slate, .3), [0, .1, 0]),
    { ...cone(.16, .03, '#8df0c0', [0, .74, .05], 3, { glow: true }), tilt: Math.PI / 2, turn: 0, roll: -Math.PI / 2 },
    box(.7, .04, .02, '#5b7089', [0, .5, .05]), box(.42, .045, .025, C.window, [-.14, .5, .052], { glow: true }),
    ...group(hall({ w: .5, d: .2, h: .2, wall: accent, roof: C.white, kind: 'flat', windows: null, door: null }).slice(0, 2), [0, .0, .5]),
    ...lamp([-.55, 0, .35]), ...lamp([.55, 0, .35]),
  ];
  return [...on(0, lab), ...on(1, greenhouse), ...on(2, ground), ...on(3, board)];
}
