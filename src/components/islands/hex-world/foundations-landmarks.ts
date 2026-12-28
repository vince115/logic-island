import { C, ball, beam, box, cone, cyl, dome, group, hall, lamp, on, panel, plinth, ring, type Part, type Piece } from '../../p9/landmarks/kit';

/*
 * Home map: 基礎程式島's five subjects (src/content/curriculum/units.ts), each a landmark on the mother island, beside its
 * lighthouse, workshop and dock. Built from the same kit as every other island's landmarks; warm timber and pale stone.
 */
const TIMBER = '#b9824f', SAIL = '#fbf3e2';

/** 程式入門: a gate with a lit terminal; its first line is waiting for input. */
const gate = (accent: string): Part[] => [
  cyl(.72, .75, .08, C.path, [0, .04, 0], 10),
  ...[-.5, .5].flatMap((x): Part[] => [box(.2, .95, .22, C.wall, [x, .55, 0]), box(.26, .08, .28, C.stoneDark, [x, 1.06, 0]), ball(.08, C.window, [x, 1.19, 0], { glow: true })]),
  box(1.36, .16, .24, accent, [0, 1.0, -.02]),
  ...group(panel(.62, .42, '#1f3350', TIMBER, .3), [0, .06, 0]), box(.16, .04, .02, '#7ef0c8', [-.16, .66, .05], { glow: true }), box(.26, .04, .02, C.window, [-.1, .56, .05], { glow: true }),
  ...lamp([.62, .06, .38]),
];
/** 條件與迴圈: a windmill on the hill: its sails go round, and its two doors are the two ways a condition goes. */
const windmill = (accent: string): Part[] => [
  ...plinth(1, 1), cyl(.24, .42, 1.25, C.wall, [0, .76, 0], 8), cyl(.27, .27, .08, TIMBER, [0, 1.36, 0], 8), cone(.33, .38, accent, [0, 1.58, 0], 8),
  ...[-.17, .17].map((x): Part => box(.15, .3, .06, x < 0 ? '#34a853' : '#db4437', [x, .29, .38])), box(.14, .14, .05, C.window, [0, .85, .31], { glow: true }),
  cyl(.06, .06, .2, TIMBER, [0, 1.3, .36], 8, { tilt: Math.PI / 2 }),
  ...[0, 1, 2, 3].flatMap((i): Part[] => { const a = i * Math.PI / 2 + .45, c = Math.cos(a), s = Math.sin(a);
    return [beam([0, 1.3, .44], [c * .8, 1.3 + s * .8, .44], .035, .035, TIMBER), box(.5, .19, .02, SAIL, [c * .5 - s * .1, 1.3 + s * .5 + c * .1, .45], { roll: a })]; }),
];
/** 字串與陣列: the harbour storehouse: numbered bays in a row, crates in a line on the quay, and a crane. */
const storehouse = (accent: string): Part[] => [
  box(1.5, .1, 1.15, C.stone, [0, .05, .02]),
  ...group(hall({ w: 1.25, d: .5, h: .5, wall: C.wallWarm, roof: accent, kind: 'hip', door: null }), [0, .1, -.28]),
  ...[-.45, -.15, .15, .45].map((x): Part => box(.2, .28, .03, TIMBER, [x, .24, -.02])),
  ...['#db4437', '#f4b400', '#34a853', '#4285f4', '#8a4fd1'].map((c, i): Part => box(.18, .18, .18, c, [-.5 + i * .23, .19, .34])),
  box(.18, .18, .18, '#f4b400', [-.27, .37, .34]),
  cyl(.05, .06, 1.05, C.slate, [.66, .62, .3], 6), beam([.66, 1.1, .3], [.1, 1.2, .34], .05, .05, C.slate), cyl(.012, .012, .52, C.ink, [.16, .94, .34], 4, { fine: true }), box(.16, .16, .16, '#4285f4', [.16, .62, .34]),
];
/** 函式與遞迴: a tower that holds a smaller copy of itself, and that one another. */
const nested = (accent: string): Part[] => [
  ...plinth(1.15, 1.15),
  ...[[.86, .44, .14], [.6, .36, .74], [.4, .28, 1.24], [.24, .2, 1.64]].flatMap(([w, h, y], i): Part[] => [
    box(w, h, w, i % 2 ? C.wallWarm : C.wall, [0, y + h / 2, 0]), box(w * .34, h * .6, .02, C.window, [0, y + h * .34, w / 2 + .006], { glow: true }),
    { ...cone((w + .24) * Math.SQRT1_2, .18, accent, [0, y + h + .08, 0], 4), turn: Math.PI / 4 }]),
  ball(.06, C.gold, [0, 2.02, 0]),
];
/** 除錯、複雜度與挑戰: steps that grow as input grows, and the lens that looks for what went wrong. */
const lookout = (accent: string): Part[] => [
  cyl(.74, .78, .08, C.path, [0, .04, 0], 10),
  ...[.16, .28, .46, .74, 1.1].map((h, i): Part => box(.2, h, .3, i === 4 ? accent : ['#cfe3c4', '#b8d8c8', '#f4d58a', '#f0a96b'][i], [-.5 + i * .22, .08 + h / 2, -.28])),
  cyl(.24, .28, .34, C.wall, [.3, .25, .3], 10), dome(.24, C.roofBlue, [.3, .42, .3]), cyl(.06, .08, .42, C.slate, [.3, .68, .42], 8, { tilt: .9 }),
  ring(.2, .035, C.gold, [-.32, .56, .34], { tilt: 0 }), cyl(.17, .17, .02, C.glass, [-.32, .56, .34], 12, { tilt: Math.PI / 2, glow: true }), cyl(.03, .04, .36, TIMBER, [-.32, .2, .34], 6),
];

const SUBJECTS = [gate, windmill, storehouse, nested, lookout];
/** The pieces of one subject's landmark, by the subject's id (`foundations-1` … `foundations-5`); none for any other id. */
export function foundationsPieces(id: string, accent: string): Piece[] {
  const build = SUBJECTS[Number(/^foundations-(\d+)$/.exec(id)?.[1]) - 1];
  return build ? on(0, build(accent)) : [];
}
