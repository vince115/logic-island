import { describe, expect, it } from 'vitest';
import { GEN08 } from '@/content/curriculum/content/GEN08';
import { cosine, embeddingSpaceProblems, nearest, type EmbeddingSpace } from '@/lib/llm/embedding';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN08's prose and tables against its explorers and against what its programs print (CI runs the programs). */
const [labels, photos] = GEN08.llm!.embeddings!.map(e => e.space as Extract<EmbeddingSpace, { kind: 'document' }>), prose = textOf(GEN08);
const output = (id: string) => GEN08.examples.find(e => e.id === id)!.output!, program = (id: string) => GEN08.examples.find(e => e.id === id)!.code.Python!;
const three = (v: number) => String(Math.round(v * 1000) / 1000);

describe('GEN08', () => {
  it('gives the program the same vectors as the explorer', () => {
    const rows = (name: string) => JSON.parse(`[${program('gen08-e-zero').split(`${name} = np.array([`)[1].split('])')[0]}]`) as number[][];
    expect(rows('texts')).toEqual(labels.items.map(i => i.vector)); expect(rows('images')).toEqual(labels.queries!.map(i => i.vector)); expect(photos.items).toEqual(labels.queries);
  });
  it('has the same winner and cosine in the program, the table and the explorer', () => {
    const lines = output('gen08-e-zero').split('\n').map(l => /-> (\w+) +cos ([\d.]+) +share (\d+%)/.exec(l)!.slice(1)), names = ['cat', 'dog', 'bus', 'noodles'];
    labels.queries!.forEach((q, i) => {
      const best = nearest(labels, q.id)[0], e = labels.items.map(l => Math.exp(10 * cosine(q.vector, l.vector))), all = e.reduce((a, b) => a + b, 0);
      expect(lines[i], q.text).toEqual([names[labels.items.findIndex(l => l.id === best.id)], best.score.toFixed(3), `${Math.round(100 * Math.max(...e) / all)}%`]);
    });
    expect(tableAt(GEN08, 'gen08-wrong', 0).map(r => r.slice(2))).toEqual([0, 4, 5].map(i => [lines[i][1], lines[i][2]]));
    expect(prose).toContain(`貓只有 ${three(cosine(labels.queries![4].vector, labels.items[0].vector))}`);
  });
  it('quotes the losses, the table and the training as the programs print them', () => {
    for (const loss of ['0.002', '7.988', '1.099']) { expect(output('gen08-e-loss')).toContain(loss); expect(prose).toContain(loss); }
    expect(tableAt(GEN08, 'gen08-contrastive', 0).map(r => r.slice(1).map(Number))).toEqual(output('gen08-e-loss').split('\n').slice(1, 4).map(l => l.match(/[\d.]+/g)!.map(Number)));
    expect(output('gen08-e-train')).toMatch(/step {3}0: 2\/6 right, own pair -0\.04[^]*step {2}10: 6\/6 right[^]*step 200: 6\/6 right, own pair \+0\.79/);
  });
  it('finds the cat for a room without a cat', () => {
    expect(nearest(photos, 'without')[0]).toMatchObject({ id: 'cat' }); expect(three(nearest(photos, 'without')[0].score)).toBe('0.995');
  });
  it('is a space of two media', () => {
    expect([labels, photos].flatMap(embeddingSpaceProblems)).toEqual([]);
    expect(embeddingSpaceProblems({ ...labels, media: { items: '圖片', queries: '圖片' } })).toContainEqual(expect.stringMatching(/items of one and queries of the other/));
    expect(embeddingSpaceProblems({ ...labels, queries: [] })).toContainEqual(expect.stringMatching(/items of one and queries of the other/));
  });
});
