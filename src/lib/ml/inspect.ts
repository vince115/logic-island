import { blockAround, drawPictureNet, drawPictures, emptied, heatOf, HEATS, learned, learning, learnProblems, look, markBlock, markCells, MARKINGS, MAX_MAPS, pictureSpecProblems, rightOf, sumOver, type Heat, type Learning, type LearnSpec, type Marking, type Picture, type PictureNet, type PictureSpec } from './picture-net';
import type { MlValue } from './lesson';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.1): what the lesson on looking into a network puts in
 * `content.ml`: networks that learned from pictures with the mark in different places, the maps of what their scores
 * follow, and exams that tell whether one took the mark for the answer. The lesson gives settings; nothing learned is
 * stored. vision.ts takes it in beside its own.
 */
/** maps: one picture, and where its score comes from; check: how many each network gets right on each exam. */
export const HEATMAP_VIEWS = ['maps', 'check'] as const;
export type HeatmapView = typeof HEATMAP_VIEWS[number];
/** What every network of the explorer shares. `learn.seed` draws its start and the order of its pictures. */
export interface PictureClass { pictures: Omit<PictureSpec, 'marking'>; maps: number; learn: LearnSpec; /** Pictures no network learned from, drawn alike. */ exam: { count: number; seed: number } }
export interface HeatmapExplorer extends PictureClass {
  type: 'heatmap'; id: string; title: string; description: string; views: HeatmapView[]; dataset?: undefined;
  /** The networks, by which pictures they learned from; the exams, by which of theirs have the mark. The first of each is the one at first. */
  nets: { label: string; marking: Marking }[]; exams: { label: string; marking: Marking }[];
  /** Exactly with the maps view: the maps to choose from, and how many pictures. */
  heats?: Heat[]; shown?: number;
}
export const isHeatmap = (x: { type?: string }): x is HeatmapExplorer => x.type === 'heatmap';
export const MAX_SHOWN = 8;

const learnedFrom = (c: PictureClass, marking: Marking) => drawPictures({ ...c.pictures, marking }), startOf = (c: PictureClass) => drawPictureNet(c.pictures.side, c.maps, c.learn.seed);
/** The training of one network, to be gone on with a few passes at a time. */
export const teaching = (c: PictureClass, marking: Marking): Learning => learning(startOf(c), learnedFrom(c, marking), c.learn);
export const examOf = (c: PictureClass, marking: Marking): Picture[] => drawPictures({ ...c.pictures, ...c.exam, marking });
/** The first of an exam whose stamp keeps clear of the corner, so that what the two add can be told apart. The same ones whatever the marking. */
export const clearOf = (c: PictureClass, marking: Marking, count: number): Picture[] => {
  const corner = new Set(markBlock(c.pictures)); return examOf(c, marking).filter(p => !blockAround(c.pictures.side, p.row, p.column).some(i => corner.has(i))).slice(0, count);
};
/** The stamp with the cells of its 3 × 3; the corner of the mark with those beside it; whatever is left. */
export const PLACES = ['stamp', 'mark', 'rest'] as const;
export type Place = typeof PLACES[number];
export function placesOf(c: PictureClass, p: Picture): Record<Place, number[]> {
  const stamp = blockAround(c.pictures.side, p.row, p.column), mark = markBlock(c.pictures), taken = new Set([...stamp, ...mark]);
  return { stamp, mark, rest: p.cells.map((_, i) => i).filter(i => !taken.has(i)) };
}
/** How much the score falls when the stamp, or the mark's own cells, are emptied. */
export const without = (c: PictureClass, net: PictureNet, p: Picture, what: 'stamp' | 'mark') => look(net, p.cells).score - look(net, emptied(p.cells, what === 'mark' ? markCells(c.pictures) : placesOf(c, p).stamp)).score;

// ---- queries ------------------------------------------------------------------------------------------------------
/** Pictures count from 1, as on the page: those of clearOf. A network has learned all its passes. */
export type InspectQuery = PictureClass & { net: Marking; exam: PictureClass['exam']; dataset?: undefined } & (
  /** How many of an exam it gets right. */
  | { of: 'picture-right'; on: Marking }
  | { of: 'picture-score'; on: Marking; picture: number }
  /** What a map adds up to over a place. */
  | { of: 'picture-heat'; on: Marking; picture: number; heat: Heat; place: Place }
  /** How much the score falls with the stamp or the mark emptied. */
  | { of: 'picture-without'; on: Marking; picture: number; what: 'stamp' | 'mark' });
const INSPECT: Record<InspectQuery['of'], 'number'> = { 'picture-right': 'number', 'picture-score': 'number', 'picture-heat': 'number', 'picture-without': 'number' };
export const isInspectQuery = (q: { of: string }): q is InspectQuery => Object.hasOwn(INSPECT, q.of);
const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
/** A query's value; throws when it names something that is not there. */
export function inspectQueryValue(q: InspectQuery): MlValue {
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  sound(classProblems(q)); sound([q.net, q.on].every(m => MARKINGS.includes(m)) ? [] : ['unknown marking']);
  const picture = q.of === 'picture-right' ? undefined : clearOf(q, q.on, MAX_SHOWN)[q.picture - 1]; if (q.of !== 'picture-right' && !picture) throw new Error(`the picture is 1…${MAX_SHOWN}`);
  const net = learned(startOf(q), learnedFrom(q, q.net), q.learn);
  switch (q.of) {
    case 'picture-right': return number(rightOf(net, examOf(q, q.on)));
    case 'picture-score': return number(look(net, picture!.cells).score);
    case 'picture-heat': sound([...HEATS.includes(q.heat) ? [] : [`unknown map ${q.heat}`], ...PLACES.includes(q.place) ? [] : [`unknown place ${q.place}`]]); return number(sumOver(heatOf(net, picture!.cells, q.heat), placesOf(q, picture!)[q.place]));
    case 'picture-without': return number(without(q, net, picture!, q.what));
  }
}

// ---- validation ---------------------------------------------------------------------------------------------------
const classProblems = (c: PictureClass): string[] => [...pictureSpecProblems({ ...c.pictures, marking: 'none' }), ...pictureSpecProblems({ ...c.pictures, ...c.exam, marking: 'none' }).map(p => `exam: ${p}`), ...learnProblems(c.learn, c.pictures.count),
  ...Number.isInteger(c.maps) && c.maps >= 2 && c.maps <= MAX_MAPS ? [] : [`2…${MAX_MAPS} maps`], ...c.exam.seed === c.pictures.seed ? ['an exam has pictures of its own: another seed'] : []];
export function heatmapProblems(x: HeatmapExplorer): string[] {
  const own = (list: { label: string; marking: Marking }[], what: string) => !list.length || list.some(l => !l.label.trim() || !MARKINGS.includes(l.marking)) || new Set(list.map(l => l.label)).size !== list.length || new Set(list.map(l => l.marking)).size !== list.length ? [`needs ${what}, each with a name and a marking of its own`] : [];
  const maps = x.views.includes('maps'), problems = classProblems(x);
  return [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], ...!x.views.length || new Set(x.views).size !== x.views.length || x.views.some(v => !HEATMAP_VIEWS.includes(v)) ? [`needs distinct views of ${HEATMAP_VIEWS.join(', ')}`] : [],
    ...own(x.nets, 'networks'), ...own(x.exams, 'exams'), ...problems, ...maps !== !!x.heats || maps !== (x.shown !== undefined) ? ['has maps and a number of pictures exactly with the maps view'] : [],
    ...x.heats && (!x.heats.length || new Set(x.heats).size !== x.heats.length || x.heats.some(h => !HEATS.includes(h))) ? ['needs distinct maps'] : [],
    ...x.shown !== undefined && !(Number.isInteger(x.shown) && x.shown >= 2 && x.shown <= MAX_SHOWN && (problems.length || clearOf(x, 'none', x.shown).length === x.shown)) ? [`shows 2…${MAX_SHOWN} pictures, and the exam has that many with a clear corner`] : []];
}
