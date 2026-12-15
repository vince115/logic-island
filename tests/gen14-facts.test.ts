import { describe, expect, it } from 'vitest';
import { CODEC_PIPELINE, GEN14, MEL_PIPELINE, STREAM_PIPELINE } from '@/content/curriculum/content/GEN14';
import { callsOf, firstSettings, numbersOf, workOf, type StagesExplorer } from '@/lib/ml/assemble';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN14's prose and tables, worked out again by the engine the page runs. */
const prose = textOf(GEN14), [mel, codec, stream] = GEN14.ml!.explorers as StagesExplorer[];
const whole = (v: number) => v.toLocaleString('en-US'), at = <S extends Record<string, number>>(x: { settings: StagesExplorer['settings'] }, change: Partial<S> = {}) => ({ ...firstSettings(x.settings), ...change });
/** Each codebook entry is one of 1024, so 10 bits. */
const BITS = Math.log2(1024);

describe('GEN14', () => {
  it('has the explorers the prose speaks of, on the pipelines it exports', () => {
    expect([mel, codec, stream].map(x => x.stages)).toEqual([MEL_PIPELINE.stages, CODEC_PIPELINE.stages, STREAM_PIPELINE.stages]);
    expect(at(mel)).toEqual({ seconds: 5, rate: 24000 }); expect(at(codec)).toEqual({ seconds: 10, fps: 75, layers: 8 }); expect(at(stream)).toEqual({ seconds: 10, chunk: 20 });
    expect(codec.stages[2].out).toEqual([{ name: '編號', size: 1024 }]); expect(BITS).toBe(10);
  });
  it('has the table of a five-second sentence, and how much bigger the waveform is', () => {
    expect(tableAt(GEN14, 'gen14-pipeline', 0).map(r => r[1])).toEqual(mel.stages.map(s => whole(numbersOf(s.out, at(mel)))));
    const ratio = (rate: number) => numbersOf(mel.versus!.out, at(mel, { rate })) / numbersOf(mel.stages[1].out, at(mel, { rate }));
    expect(prose).toContain(`是梅爾頻譜的 ${ratio(24000)} 倍；取樣率改成 48,000 Hz 就是 ${ratio(48000)} 倍`);
    expect(GEN14.quiz.find(q => q.id === 'gen14-q-mel')!.explanation).toContain(`5 秒的話，梅爾頻譜是 ${whole(numbersOf(mel.stages[1].out, at(mel)))} 個數字，24,000 Hz 的波形是 ${whole(numbersOf(mel.stages[2].out, at(mel)))} 個`);
  });
  it('has the table of codebooks: tokens and bits a second, and the 64 times', () => {
    const perSecond = (layers: number) => numbersOf(codec.stages[1].out, at(codec, { seconds: 1, layers }) as never);
    expect(tableAt(GEN14, 'gen14-codec', 0)).toEqual([2, 4, 8, 16].map(layers => [`${layers} 層`, whole(perSecond(layers)), whole(perSecond(layers) * BITS)]));
    expect(prose).toContain(`8 層每秒是 ${whole(perSecond(8) * BITS)} 個位元`);
    expect(24000 * 16 / (perSecond(8) * BITS)).toBe(64); expect(prose).toContain('每秒是 384,000 個位元，大了 64 倍');
    expect(prose).toContain(`10 秒、每秒 75 格、8 層就要猜 ${whole(callsOf(codec.stages[2], at(codec)))} 次`);
  });
  it('has the table of streaming: what is worked out before the first sound', () => {
    const before = (chunk: number) => numbersOf(stream.stages[1].out, at(stream, { chunk })), all = numbersOf(stream.versus!.out, at(stream));
    expect(tableAt(GEN14, 'gen14-stream', 0)).toEqual([10, 20, 40, 80].map(chunk => [`每段 ${chunk} 格（${chunk / 80} 秒）`, whole(before(chunk)), whole(all / before(chunk))]));
    // A sentence of 30 seconds needs no more before the first sound: only the chunk changes it.
    expect(workOf(stream.stages[1], at(stream, { seconds: 30 }))).toBe(workOf(stream.stages[1], at(stream))); expect(workOf(stream.stages[1], at(stream, { chunk: 40 }))).toBe(2 * workOf(stream.stages[1], at(stream)));
    // 300 samples a frame is 24,000 Hz at 80 frames a second.
    expect(stream.stages[2].out[1].size).toBe(24000 / 80);
  });
  it('works out the quiz and the exercises\' sums', () => {
    expect(50 * 4 * BITS).toBe(2000);
    expect(numbersOf(mel.stages[1].out, at(mel, { seconds: 10, rate: 16000 }))).toBe(800 * 80);
  });
});
