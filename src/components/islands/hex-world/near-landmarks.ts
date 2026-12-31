import { C, ball, beam, box, cone, cyl, dome, group, hall, lamp, mast, on, panel, plinth, ring, type Part, type Piece } from '../../p9/landmarks/kit';

/*
 * Home map: the subjects of 資料結構島, 演算法島 and 資料庫應用島 (their units, src/content/curriculum/units.ts) that the
 * islands' own buildings (src/components/p9/landmarks) have no landmark for. Same kit, and none higher than the houses
 * beside it. Where each stands, and which subject it is: NEAR_SITES in src/lib/islands/home-map.ts.
 */
const TILES = ['#4285f4', '#34a853', '#f4b400', '#db4437', '#8a4fd1'] as const;

/** 線性結構: an array, five numbered bays side by side, and before it a linked list, each node holding on to the next. */
const linear = (accent: string): Part[] => [
  box(1.5, .08, 1.15, C.path, [0, .04, 0]),
  box(1.4, .07, .4, C.woodDark, [0, .12, -.28]), box(1.4, .07, .4, accent, [0, .56, -.28]),
  ...[0, 1, 2, 3, 4, 5].map((i): Part => box(.05, .42, .4, C.woodDark, [-.675 + i * .27, .34, -.28])),
  ...TILES.map((c, i): Part => box(.18, .22, .24, c, [-.54 + i * .27, .27, -.24])),
  ...[-.5, 0, .5].map((x, i): Part => cyl(.15, .17, .26, TILES[i + 1], [x, .21, .32], 8)),
  ...[-.25, .25].flatMap((x): Part[] => [beam([x - .12, .24, .32], [x + .08, .24, .32], .05, .05, C.slate), cone(.06, .1, C.slate, [x + .08, .24, .32], 6, { roll: -Math.PI / 2 })]),
];
/** 集合與雜湊: a funnel (the hash function) over a cabinet of numbered buckets; one bucket holds two, a collision. */
const hash = (accent: string): Part[] => [
  ...plinth(1.2, .85),
  box(1.05, .74, .45, C.wood, [0, .51, 0]),
  ...[0, 1, 2, 3].flatMap((x): Part[] => [0, 1].map((y): Part => box(.2, .26, .04, y ? C.wallWarm : C.wall, [-.375 + x * .25, .34 + y * .33, .225]))),
  ...[[0, 1, 0], [1, 0, 1], [2, 1, 2], [3, 0, 3]].map(([x, y, c]): Part => ball(.075, TILES[c], [-.375 + x * .25, .32 + y * .33, .27])), ball(.075, TILES[4], [.02, .67, .3]),
  cyl(.38, .09, .34, accent, [0, 1.17, 0], 10), cyl(.39, .39, .04, C.gold, [0, 1.35, 0], 10), ball(.09, TILES[2], [-.1, 1.42, .05]), ball(.09, TILES[3], [.14, 1.41, -.06]),
];
/** 陣列技巧: a row of values, the window that slides along it, and a pointer coming in from each end. */
const windowed = (accent: string): Part[] => [
  box(1.6, .1, .8, C.stone, [0, .05, 0]),
  ...[.3, .5, .38, .62, .46, .7, .34].map((h, i): Part => box(.15, h, .24, i > 1 && i < 5 ? TILES[2] : C.wallCool, [-.6 + i * .2, .1 + h / 2, 0])),
  ...[-.32, .32].map((x): Part => box(.05, .9, .4, accent, [x, .55, 0])), box(.69, .05, .4, accent, [0, 1, 0]),
  ...[-1, 1].flatMap((s): Part[] => [cone(.1, .2, C.roofBlue, [s * .6, .98, 0], 6, { tilt: Math.PI }), cyl(.03, .03, .2, C.roofBlue, [s * .6, 1.16, 0], 6)]),
];
/** 遞迴、回溯與貪心: a gate within a gate within a gate, the smallest (the base case) lit, and a path that forks before it. */
const gates = (accent: string): Part[] => [
  box(1.35, .06, 1.35, C.path, [0, .03, 0]),
  ...[[1.2, 1.15, -.5], [.9, .87, -.2], [.62, .61, .1], [.38, .38, .38]].flatMap(([w, h, z], i): Part[] => [
    ...[-1, 1].map((s): Part => box(.12, h, .13, i % 2 ? C.wallWarm : C.wall, [s * (w - .12) / 2, .06 + h / 2, z])), box(w + .06, .11, .17, i % 2 ? C.stoneDark : accent, [0, .08 + h, z])]),
  box(.14, .26, .03, C.window, [0, .19, .38], { glow: true }),
];
/** 動態規劃與 APCS: a table filled in step by step, each cell built on the ones before it, and the cup in its last corner. */
const table = (accent: string): Part[] => [
  box(1.3, .08, 1.3, C.stoneDark, [0, .04, 0]),
  ...[0, 1, 2, 3].flatMap((x): Part[] => [0, 1, 2, 3].map((z): Part => { const h = .1 + (x + (3 - z)) * .11; return box(.27, h, .27, x === 3 && z === 0 ? accent : ['#cfe3c4', '#b8d8c8', '#f4d58a', '#f0a96b'][Math.floor((x + 3 - z) / 2)], [-.43 + x * .287, .08 + h / 2, -.43 + z * .287]); })),
  cyl(.05, .09, .08, C.gold, [.43, .88, -.43], 8), cyl(.12, .06, .16, C.gold, [.43, 1, -.43], 8), ring(.12, .016, C.gold, [.43, 1.01, -.43], { tilt: 0 }),
];
/** 資料庫設計: a drawing board with an ER diagram, two entities and the relationship between them, and rolled plans. */
const drawing = (accent: string): Part[] => [
  box(1.3, .06, .85, C.wood, [0, .03, 0]),
  ...group(panel(1.1, .66, '#2f5f8f', C.woodDark, .28), [0, .06, -.1]),
  ...[-.36, .36].map((x): Part => box(.26, .17, .02, C.white, [x, .7, -.05])), box(.17, .17, .02, accent, [0, .7, -.05], { roll: Math.PI / 4 }),
  ...[-.17, .17].map((x): Part => box(.12, .02, .02, C.white, [x, .7, -.055])), ...[-.44, -.28, .28, .44].map((x): Part => cyl(.04, .04, .02, C.gold, [x, .5, -.05], 8, { tilt: Math.PI / 2 })),
  ...[0, 1, 2].map((i): Part => cyl(.05, .05, .5, [C.white, C.wallCool, C.wallWarm][i], [.2 + (i % 2) * .1, .11 + (i === 2 ? .08 : 0), .24 + i * .03], 8, { roll: Math.PI / 2 })), ...lamp([-.52, .06, .26]),
];
/** 交易、應用程式與安全: a strongroom: a round steel door with its wheel, bolts, and a lit keyhole. */
const vault = (accent: string): Part[] => [
  ...plinth(1.15, .95),
  ...group(hall({ w: 1, d: .7, h: .82, wall: C.wallCool, roof: C.roofDark, kind: 'flat', windows: null, door: null }), [0, .14, 0]),
  cyl(.35, .35, .08, C.slate, [0, .56, .37], 14, { tilt: Math.PI / 2 }), cyl(.28, .28, .08, C.steel, [0, .56, .4], 14, { tilt: Math.PI / 2 }), ring(.15, .025, C.gold, [0, .56, .47], { tilt: 0 }),
  ...[0, 1, 2].map((i): Part => box(.34, .035, .03, C.gold, [0, .56, .47], { roll: i * Math.PI / 3 })), ball(.045, C.window, [0, .56, .49], { glow: true }),
  ...[-.43, .43].map((x): Part => box(.1, .82, .08, accent, [x, .55, .37])),
];
/** 資料模型、架構與綜合挑戰: one store and its replicas, joined by the lines that keep them the same. */
const replicas = (accent: string): Part[] => {
  const store = (r: number, x: number, y: number, z: number, n: number): Part[] => [...Array.from({ length: n }, (_, i) => i).flatMap((i): Part[] => [cyl(r, r, .2, C.wall, [x, y + .1 + i * .25, z], 12), cyl(r * 1.03, r * 1.03, .05, accent, [x, y + .225 + i * .25, z], 12)]), dome(r * .95, C.roofBlue, [x, y + n * .25, z])];
  return [cyl(.8, .84, .08, C.stone, [0, .04, 0], 12), ...store(.25, 0, .08, -.3, 3), ...store(.19, -.46, .08, .25, 2), ...store(.19, .46, .08, .25, 2),
    ...[-1, 1].map((s): Part => beam([s * .1, .3, -.15], [s * .4, .2, .15], .05, .05, C.gold)), beam([-.3, .2, .27], [.3, .2, .27], .05, .05, C.gold), ...group(mast(.7), [.5, .08, -.35])];
};

const NEAR: Record<string, ((accent: string) => Part[])[]> = { structures: [linear, hash], algorithms: [windowed, gates, table], databases: [drawing, vault, replicas] };
/** The pieces made for the home map, on the tiles from `from` on; none for an island that needs none. */
export const nearPieces = (islandId: string, accent: string, from: number): Piece[] => (NEAR[islandId] ?? []).flatMap((build, i) => on(from + i, build(accent)));
