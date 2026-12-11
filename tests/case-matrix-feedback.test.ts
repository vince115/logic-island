import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { checkCaseAnswer, matrixKey } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import type { CaseAnswer, CaseExercise, MatrixRule } from '@/lib/case/types';

/*
 * FIX-MATRIX: a matrix exercise must not give its answers away. The check's messages never point at a cell the learner left
 * blank, and the rules listed above the board (read before the first check) never name the cells they require.
 */
type Matrix = CaseExercise & { kind: 'matrix' };
const matrices = lessons.flatMap(l => {
  const c = curriculum.contents[l.lessonId]?.cases;
  return (c?.exercises ?? []).filter((e): e is Matrix => e.kind === 'matrix')
    .map(e => ({ id: `${l.lessonId} ${e.id}`, lessonId: l.lessonId as string, e, s: resolveScenario(c!.scenarios.find(s => s.id === e.scenario)!) }));
});

/** Labels that name a required cell on purpose: the exercise itself states it, so the rule only repeats what was given. */
const GIVEN: Record<string, RegExp> = {
  SA05: /^(設計書|測試計畫)寫明的連結都在/, // copied from the design's and the test plan's 「依據的需求」 columns
  IXD03: /^「返回/, // the statement: 「返回」 goes back to the screen before
};
const words = (label: string) => label.split(/[\s與、，：（）()「」`]+/).filter(w => w.length > 1);
/** The other side of the cells a rule requires, one by one: naming it would give the answer. */
function required(e: Matrix, r: MatrixRule): string[] {
  const label = (xs: { id: string; label: string }[], id: string) => xs.find(x => x.id === id)!.label;
  if (r.rule === 'cell') return r.must ? [label(e.columns, r.column)] : [];
  if (!r.of || !r.lines || r.min !== r.of.length) return [];
  return r.of.map(id => label(r.per === 'row' ? e.columns : e.rows, id));
}

describe('matrix exercises keep their answers', () => {
  it('covers every published matrix', () => expect(matrices.length).toBeGreaterThanOrEqual(18));

  it.each(matrices)('$id: no check names a blank cell', ({ e, s }) => {
    const answers = Object.entries(e.reference).filter(([, v]) => v);
    const boards: CaseAnswer[] = [{}, ...e.mistakes.map(m => m.answer),
      ...answers.map(([k]) => ({ ...e.reference, [k]: '' })), ...answers.map(([k, v]) => ({ [k]: v }))];
    const labels = new Map(e.rows.flatMap(r => e.columns.map(c => [matrixKey(r.id, c.id), `${r.label} × ${c.label}`] as const)));
    for (const board of boards) {
      const { failures } = checkCaseAnswer(e, s, board);
      for (const f of failures) for (const [key, label] of labels) if (!board[key]) {
        expect(f.key).not.toBe(key);
        expect(f.message).not.toContain(label);
      }
      // Two blank cells of a row must not say the same thing twice: give such rules different labels, or count them.
      expect(new Set(failures.map(f => f.message)).size).toBe(failures.length);
    }
  });

  // One kind of mark (✓, 支援…): knowing the cell is knowing the answer.
  it.each(matrices.filter(m => m.e.values.length === 1))('$id: the listed rules never name a cell they require', ({ e, lessonId }) => {
    for (const r of e.rules) if (!GIVEN[lessonId]?.test(r.label))
      for (const word of required(e, r).flatMap(words)) expect(r.label).not.toContain(word);
  });
});
