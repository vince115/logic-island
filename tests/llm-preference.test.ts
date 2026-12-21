import { describe, expect, it } from 'vitest';
import { bestBeta, labelCount, longerOf, preferenceProblems, push, type LabelExplorer, type PushExplorer } from '@/lib/llm/preference';

const answer = (id: string, prior: number, reward: number, quality: number) => ({ id, label: id, text: id, prior, reward, quality });
const x: PushExplorer = { view: 'push', id: 'x', title: 't', description: 'd', prompt: 'p', answers: [answer('a', 0.4, 0, 0), answer('b', 0.3, 1, 1), answer('c', 0.25, 2, 2), answer('d', 0.05, 3, -1)], betas: [100, 4, 2, 1, 0.5, 0.25], beta: 100 };
const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
describe('pushed by a reward (ENG-LLM-J, LLM19)', () => {
  it('the formula, by hand, and the trial of the specification', () => {
    const z = 0.4 + 0.3 * Math.E + 0.25 * Math.E ** 2 + 0.05 * Math.E ** 3, p = push(x, 1).probabilities; [0.4, 0.3 * Math.E, 0.25 * Math.E ** 2, 0.05 * Math.E ** 3].forEach((v, i) => expect(p[i]).toBeCloseTo(v / z, 12));
    expect(x.betas.map(b => push(x, b).quality.toFixed(3))).toEqual(['0.754', '0.847', '0.906', '0.862', '0.256', '-0.745']); expect(x.betas.map(b => push(x, b).reward.toFixed(3))).toEqual(['0.958', '1.172', '1.405', '1.850', '2.471', '2.912']); expect(bestBeta(x)).toBe(2);
  });
  it('far from the old model is the greatest reward; close to it, nothing changes; the reward always goes up', () => {
    push(x, 1e9).probabilities.forEach((p, i) => expect(p).toBeCloseTo(x.answers[i].prior, 6)); expect(push(x, 0.01).probabilities[3]).toBeCloseTo(1, 12); expect(push(x, 0.001).probabilities.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 12);
    const r = x.betas.map(b => push(x, b).reward); r.forEach((v, i) => { if (i) expect(v).toBeGreaterThan(r[i - 1]); });
  });
  it('a reward with a constant added is the same reward', () => { const up = { answers: x.answers.map(a => ({ ...a, reward: a.reward + 7 })) }; push(up, 0.5).probabilities.forEach((p, i) => expect(p).toBeCloseTo(push(x, 0.5).probabilities[i], 12)); });
  it('the loss of DPO, made smaller step by step, comes to the same probabilities when every pair is compared', () => {
    const beta = 1, prior = x.answers.map(a => Math.log(a.prior)), reward = x.answers.map(a => a.reward), n = prior.length; let logits = [...prior];
    for (let step = 0; step < 20_000; step++) { const g = Array<number>(n).fill(0);
      for (let w = 0; w < n; w++) for (let l = 0; l < n; l++) if (w !== l) { const margin = beta * ((logits[w] - prior[w]) - (logits[l] - prior[l])), pull = sigmoid(reward[w] - reward[l]) * (1 - sigmoid(margin)) * beta; g[w] += pull; g[l] -= pull; }
      logits = logits.map((v, i) => v + 0.2 * g[i]); }
    const z = logits.reduce((s, v) => s + Math.exp(v), 0); logits.forEach((v, i) => expect(Math.exp(v) / z).toBeCloseTo(push(x, beta).probabilities[i], 4));
  });
  it('refuses what a lesson may not have', () => {
    expect(preferenceProblems(x)).toEqual([]); const bad = (over: Partial<PushExplorer>, re: RegExp) => expect(preferenceProblems({ ...x, ...over }).join('\n')).toMatch(re);
    bad({ answers: x.answers.slice(0, 3) }, /four to six/); bad({ answers: [answer('a', 0.5, 0, 0), ...x.answers.slice(1)] }, /add up to 1/); bad({ prompt: ' ' }, /empty/); bad({ betas: [1, 2, 4, 8], beta: 1 }, /go down/); bad({ beta: 3 }, /include the first/);
    bad({ betas: [2, 1, 0.5, 0.25], beta: 2 }, /up and then down/); bad({ answers: x.answers.map(a => ({ ...a, quality: a.reward })) }, /up and then down/); bad({ betas: [4, 2, 1.9, 1], beta: 4 }, /leads by less/);
  });
});
describe('two people choosing (ENG-LLM-J, LLM19)', () => {
  const l: LabelExplorer = { view: 'labels', id: 'l', title: 't', description: 'd', pairs: [{ id: '1', question: 'q', answers: ['短', '比較長'], picks: [1, 1] }, { id: '2', question: 'q', answers: ['比較長', '短'], picks: [1, 1] }, { id: '3', question: 'q', answers: ['短', '比較長'], picks: [0, 1] }, { id: '4', question: 'q', answers: ['比較長', '短'], picks: [0, 0] }] };
  it('how many they agree on, and how often the longer one wins', () => { expect(labelCount(l.pairs)).toEqual({ pairs: 4, agreed: 3, longer: 2 }); expect(longerOf({ ...l.pairs[0], answers: ['𠮷𠮷', '一二三'] })).toBe(1); });
  it('refuses what a lesson may not have', () => {
    expect(preferenceProblems(l)).toEqual([]); const bad = (pairs: LabelExplorer['pairs'], re: RegExp) => expect(preferenceProblems({ ...l, pairs }).join('\n')).toMatch(re);
    bad([], /1 to 12/); bad([l.pairs[0], l.pairs[0]], /own id/); bad([{ ...l.pairs[0], question: '' }, l.pairs[2]], /empty/); bad([{ ...l.pairs[0], answers: ['一', '二'] }, l.pairs[2]], /neither/); bad([l.pairs[0]], /agree on some/);
  });
});
