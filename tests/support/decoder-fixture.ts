import type { BeamExplorer, LlmExercise, LlmLessonContent, RepeatExplorer } from '@/lib/llm/lesson';

/** LLM-2b: a small beam search and a small loop, with the numbers of tests/decoder-engine.test.ts. */
export const beamExplorer = (): BeamExplorer => ({ id: 'd-beam', view: 'beam', title: '留下幾句', description: '看每一步留下哪幾句。', prompt: [], width: 2, most: 8, model: { end: '<end>', contexts: [
  { context: [], candidates: [{ token: '甲', probability: 0.6 }, { token: '乙', probability: 0.4 }] },
  { context: ['甲'], candidates: [{ token: '丙', probability: 0.4 }, { token: '丁', probability: 0.35 }, { token: '戊', probability: 0.25 }] },
  { context: ['乙'], candidates: [{ token: '丁', probability: 0.9 }, { token: '丙', probability: 0.1 }] },
  ...['丙', '丁', '戊'].map((t, i) => ({ context: [t], candidates: [{ token: '<end>', probability: 0.999 - i / 1000 }, { token: '甲', probability: 0.001 + i / 1000 }] })),
] } });
export const repeatExplorer = (): RepeatExplorer => ({ id: 'd-repeat', view: 'repeat', title: '重複與停止', description: '看懲罰怎麼打斷重複。', prompt: ['很'], most: 6, penalties: [1, 2], penalty: 1, stops: ['很好很'], model: { end: '<end>', contexts: [
  { context: ['很'], candidates: [{ token: '好', logit: 2 }, { token: '吃', logit: 1.2 }, { token: '<end>', logit: -1 }] },
  { context: ['好'], candidates: [{ token: '很', logit: 1.5 }, { token: '<end>', logit: 0.9 }, { token: '吃', logit: -0.5 }] },
  { context: ['吃'], candidates: [{ token: '<end>', logit: 3 }, { token: '很', logit: 0 }] },
] } });
const rest = { hints: ['看探索器。'], explanation: '由探索器算出。' };
export const decoderExercises = (): LlmExercise[] => [
  { id: 'x-best', kind: 'field', title: '第一名', statement: '寬度 2 的第一名是哪一句？', blank: { id: 'v', label: '句子', query: { of: 'beam-best', explorer: 'd-beam', width: 2 }, answer: '乙丁' }, ...rest, mistakes: [{ answer: { value: '甲丙' }, why: '那是 greedy 的結果' }] },
  { id: 'x-prob', kind: 'table', title: '機率與次數', statement: '寬度 2。', blanks: [{ id: 'p', label: '機率', query: { of: 'beam-probability', explorer: 'd-beam', width: 2 }, answer: 0.3593, tolerance: 0.001 }, { id: 'n', label: '次數', query: { of: 'beam-asked', explorer: 'd-beam', width: 2 }, answer: 5 }], ...rest, mistakes: [{ answer: { p: '0.24', n: '3' }, why: '用了寬度 1' }] },
  { id: 'x-why', kind: 'choice', title: '為什麼停', statement: '懲罰 1、停止序列「很好很」。', query: { of: 'repeat-stop', explorer: 'd-repeat', penalty: 1, stop: '很好很' }, options: ['選到結束 token', '出現停止序列', '到達長度上限'], answer: 1, ...rest, mistakes: [{ answer: { choice: '2' }, why: '那是不用停止序列時' }] },
  { id: 'x-text', kind: 'field', title: '輸出', statement: '懲罰 2。', blank: { id: 'v', label: '文字', query: { of: 'repeat-text', explorer: 'd-repeat', penalty: 2 }, answer: '好' }, ...rest, mistakes: [{ answer: { value: '好很好很好很' }, why: '沒有懲罰' }] },
  { id: 'x-share', kind: 'number', title: '懲罰後', statement: '懲罰 2，第 2 步「很」。', blank: { id: 'v', label: '機率', query: { of: 'repeat-probability', explorer: 'd-repeat', penalty: 2, step: 2, token: '很' }, answer: 0.4085, tolerance: 0.001 }, ...rest, mistakes: [{ answer: { value: '0.5934' }, why: '沒有懲罰' }] },
];
export const decoderContent = (): LlmLessonContent => ({ decoders: [beamExplorer(), repeatExplorer()], exercises: decoderExercises() });
