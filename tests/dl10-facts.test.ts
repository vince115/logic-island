import { describe, expect, it } from 'vitest';
import { DL10 } from '@/content/curriculum/content/DL10';

/* DL10's prose against what its programs print; the dl-python job runs them. */
const text = JSON.stringify(DL10.sections), output = (id: string) => DL10.examples.find(e => e.id === id)!.output!;

describe('DL10 says what its programs print', () => {
  it('the first photo: a right arrow whose shaft is the brightest row on average', () => {
    const rows = output('dl10-e-dataset').split('\n').slice(2, 7).map(l => l.trim().split(/\s+/).map(Number)), sums = rows.map(r => r.reduce((a, b) => a + b));
    expect(rows.every(r => r.length === 5)).toBe(true); expect(sums.indexOf(Math.max(...sums))).toBe(2); expect(output('dl10-e-dataset')).toContain('label: 1.0');
  });
  it('the loader: 4, 4 and 2, a new order in the second pass, the first one again from the same seed', () => {
    const lines = new Map(output('dl10-e-loader').split('\n').filter(l => l.includes('[[')).map(l => [l.slice(0, l.indexOf('[[')).trim(), JSON.parse(l.slice(l.indexOf('[['))) as number[][]]));
    expect(lines.get('in order')!.map(b => b.length)).toEqual([4, 4, 2]); expect(lines.get('drop_last')!.map(b => b.length)).toEqual([4, 4]);
    expect(lines.get('made again')).toEqual(lines.get('epoch 1')); expect(lines.get('epoch 2')).not.toEqual(lines.get('epoch 1'));
    for (const name of ['epoch 1', 'epoch 2']) expect(lines.get(name)!.flat().sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it('the split: no photo twice, yet every arrow of the validation photos was in the training', () => {
    const [byPhoto, byArrow] = output('dl10-e-split').split(/\n(?=by arrow)/), valid = JSON.parse(/valid (\[.*\])/.exec(byPhoto)![1]) as number[];
    expect(byPhoto).toContain('photos in both: 0'); expect(JSON.parse(/arrows in both: (\[.*\])/.exec(byPhoto)![1])).toEqual([...new Set(valid.map(i => Math.floor(i / 3)))]); expect(byArrow).toContain('arrows in both: []');
  });
  it('the augmentation, the four trainings and the padding', () => {
    const asked = /unchanged\? \[(.*)\]/.exec(output('dl10-e-transforms'))![1].split(', '); expect(asked).toHaveLength(8); expect(new Set(asked).size).toBe(2);
    expect(output('dl10-e-full').split('\n').map(l => l.includes('more than 180'))).toEqual([false, true, true, false]); expect(text).toContain('也在 180 張以上');
    expect(output('dl10-e-collate')).toContain('with the padding 6.67, without it 20.00'); expect(text).toContain('6.67');
  });
  it('says that worker processes are described and were not run, and runs none', () => {
    expect(text).toContain('多個程序的做法只有說明，沒有執行過');
    for (const p of [...DL10.examples.map(e => e.code.Python!), ...DL10.exercises.map(x => x.solution.Python!)]) expect(p).not.toMatch(/num_workers|multiprocessing/);
  });
});
