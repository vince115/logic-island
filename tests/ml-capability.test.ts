import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, ML_ACTIVITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkMlAnswer, matchesValue, mlContentProblems, mlQueryValue, referenceAnswer, type DataExplorer, type MlExercise, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { classificationContent, mlContent, mlLesson, mlMeta, prep, regressionContent, treeContent } from './support/ml-fixture';
import { CHECKPOINT, CLINIC, TRANSFER } from './support/learn-examples';
import { BLOCK, SELF_ATTENTION, WINDOW } from './support/sequential-examples';

/*
 * ENG-ML1a (docs/curriculum/ML1A_DATA_EXPLORER.md): the ml-explorer capability in the curriculum. Answers are recomputed
 * from the data, unsound content is reported, and a complete fixture lesson validates and passes the publish gate. The
 * island opened with ML-1 (ML01–ML04), whose lessons are checked with every other one.
 */
const validate = (content: LessonContent, meta: LessonMeta = mlMeta()) => validateContent(meta, content, curriculum.visualizations);
describe('queries on the data', () => {
  const ask = (q: MlQuery) => { const v = mlQueryValue(q, mlContent()); return v.type === 'set' ? v.items : v.value; };
  it('answers each kind', () => {
    expect(ask({ of: 'rows', dataset: 'shop', where: [{ column: 'weather', op: '=', value: '雨' }] })).toBe(10);
    expect(ask({ of: 'stat', dataset: 'tiny', column: 'sold', stat: 'sum', where: [{ column: 'kind', op: '=', value: '茶' }] })).toBe(23);
    expect(ask({ of: 'bin', dataset: 'tiny', column: 'sold', bins: 4, bin: 4 })).toBe(2);
    expect(ask({ of: 'most-common', dataset: 'shop', column: 'weather' })).toBe('晴');
    expect(ask({ of: 'best-group', dataset: 'tiny', by: 'kind', column: 'price', stat: 'mean', order: 'lowest' })).toBe('茶');
    expect(ask({ of: 'outliers', dataset: 'shop', column: 'sales' })).toEqual(['12']);
    expect(ask({ of: 'duplicates', dataset: 'shop' })).toEqual(['31']);
    expect(ask({ of: 'duplicates', dataset: 'tiny' })).toEqual([]);
    expect(ask({ of: 'missing-rows', dataset: 'shop', column: 'weather' })).toEqual(['20']);
    expect(ask({ of: 'missing-columns', dataset: 'shop' })).toEqual(['天氣', '來客數']);
    expect(ask({ of: 'part-size', dataset: 'shop', prep: prep(), part: 'train' })).toBe(27);
    expect(ask({ of: 'fitted', dataset: 'shop', prep: prep(), column: 'visitors', value: 'fill' })).toBe(51.5);
    expect(ask({ of: 'prepared', dataset: 'shop', prep: prep(), row: 1, column: 'weather=晴' })).toBe(1);
    expect(ask({ of: 'score', dataset: 'shop', prep: prep({ model: { kind: 'baseline' } }), part: 'test' })).toBeCloseTo(8 / 12, 12);
  });
  it('refuses what the data cannot answer', () => {
    expect(() => ask({ of: 'rows', dataset: 'nope' })).toThrow(/no dataset nope/);
    expect(() => ask({ of: 'stat', dataset: 'tiny', column: 'kind', stat: 'mean' })).toThrow(/not a number column/);
    expect(() => ask({ of: 'stat', dataset: 'tiny', column: 'price', stat: 'mean', where: [{ column: 'price', op: '>', value: 999 }] })).toThrow(/no number/);
    expect(() => ask({ of: 'bin', dataset: 'tiny', column: 'sold', bins: 4, bin: 5 })).toThrow(/no bin 5/);
    expect(() => ask({ of: 'best-group', dataset: 'tiny', by: 'kind', column: 'price', stat: 'count', order: 'highest' })).toThrow(/tie/);
    expect(() => ask({ of: 'prepared', dataset: 'shop', prep: prep(), row: 31, column: 'temp' })).toThrow(/not among the prepared rows/);
    expect(() => ask({ of: 'fitted', dataset: 'shop', prep: prep(), column: 'weather', value: 'fill' })).toThrow(/not a number feature/);
    expect(() => ask({ of: 'score', dataset: 'shop', prep: prep({ model: { kind: 'knn', k: 99 } }), part: 'test' })).toThrow(/k must be/);
  });
});

describe('checking an answer', () => {
  const ex = (id: string) => mlContent().exercises.find(e => e.id === id)!;
  it('accepts numbers within the tolerance, and sets in any order and separator', () => {
    expect(checkMlAnswer(ex('x-median'), { value: ' ５０ ' })).toEqual({ ok: true, messages: [] });
    expect(checkMlAnswer(ex('x-median'), { value: '五十' }).messages[0]).toMatch(/要填一個數字/);
    expect(checkMlAnswer(ex('x-median'), {}).messages).toEqual(['還沒有填「價格的中位數」。']);
    expect(checkMlAnswer(ex('x-problems'), { gap: '5', twice: '31', columns: '天氣, 來客數', r: '-0.985' }).ok).toBe(true);
    expect(checkMlAnswer(ex('x-problems'), { gap: '5', twice: '31', columns: '天氣', r: '-0.9' }).messages).toHaveLength(2);
    expect(matchesValue({ type: 'set', items: [] }, '無')).toBe(true);
    expect(matchesValue({ type: 'set', items: [] }, '')).toBe(false);
    expect(matchesValue({ type: 'set', items: ['12', '3'] }, '3、12、3')).toBe(true);
  });
  it('explains a wrong category with the item\'s reason, and counts what is left', () => {
    expect(checkMlAnswer(ex('x-task'), { 'i-sales': '1' }).messages).toEqual(['還有 2 項沒有分類。', '「預測明天的營業額」不是「分類」：答案是一個數值。']);
    expect(checkMlAnswer(ex('x-best'), { choice: '0' }).messages[0]).toMatch(/「茶」不對/);
    expect(checkMlAnswer(ex('x-best'), {}).messages).toEqual(['還沒有選擇答案。']);
    for (const e of mlContent().exercises) expect(checkMlAnswer(e, referenceAnswer(e)), e.id).toEqual({ ok: true, messages: [] });
  });
});

describe('mlContentProblems', () => {
  const bad = (change: (c: MlLessonContent) => void) => { const c = mlContent(); change(c); return mlContentProblems(c).join('\n'); };
  const data = (c: MlLessonContent, i: number) => c.explorers[i] as DataExplorer;
  const on = (c: MlLessonContent, id: string) => c.exercises.find(e => e.id === id) as MlExercise & Record<string, never>;
  it('accepts the fixture', () => { expect(mlContentProblems(mlContent())).toEqual([]); });
  it('reports unsound datasets and explorers', () => {
    expect(bad(c => { c.explorers = []; })).toMatch(/at least one explorer/);
    expect(bad(c => { c.datasets.push({ ...c.datasets[1], id: 'spare' }); })).toMatch(/dataset spare: no explorer shows it/);
    expect(bad(c => { c.datasets[0].recipe!.count = 0; })).toMatch(/dataset shop: a recipe makes/);
    expect(bad(c => { c.explorers[0].dataset = 'tiny'; c.explorers[1].dataset = 'shop'; })).toMatch(/starts with sales/);
    expect(bad(c => { c.explorers[2].id = 'tiny-explorer'; })).toMatch(/duplicate id tiny-explorer/);
    expect(bad(c => { c.explorers[1].views = ['summary', 'summary']; })).toMatch(/distinct views/);
    expect(bad(c => { c.explorers[1].views = ['prep']; })).toMatch(/has a preparation exactly when/);
    expect(bad(c => { data(c, 0).prep!.model = { kind: 'knn', k: 0 }; })).toMatch(/k must be/);
    expect(bad(c => { data(c, 2).start = { x: 'price', y: 'price' }; })).toMatch(/same column on both axes/);
    expect(bad(c => { data(c, 0).start!.bins = 31; })).toMatch(/31 bins/);
    expect(bad(c => { c.datasets[1].columns[2].label = '價格'; })).toMatch(/dataset tiny: column ids and labels must be distinct/);
  });
  it('reports answers that do not follow from the data, and mistakes that pass', () => {
    expect(bad(c => { on(c, 'x-median').blank = { ...on(c, 'x-median').blank as object, answer: 51 } as never; })).toMatch(/the answer 51 does not follow/);
    expect(bad(c => { (on(c, 'x-problems').blanks as { answer: unknown }[])[1].answer = '30'; })).toMatch(/the answer "30" does not follow from the data \(31\)/);
    expect(bad(c => { delete (on(c, 'x-problems').blanks as { tolerance?: number }[])[3].tolerance; })).toMatch(/non-integer answer needs a tolerance/);
    expect(bad(c => { (on(c, 'x-best') as { answer: number }).answer = 1; })).toMatch(/not only "咖啡"/);
    expect(bad(c => { c.exercises[0].mistakes = []; })).toMatch(/at least one typical mistake/);
    expect(bad(c => { c.exercises[0].mistakes[0].answer = { value: '50' }; })).toMatch(/passes the check/);
    expect(bad(c => { c.exercises[0].mistakes[0].answer = { choice: '1' }; })).toMatch(/which the exercise does not ask/);
    expect(bad(c => { c.exercises[3].mistakes[0].answer = { 'i-sales': '1' }; })).toMatch(/leaves i-busy, i-group empty/);
    expect(bad(c => { c.exercises[0].hints = []; })).toMatch(/needs hints/);
    expect(bad(c => { (on(c, 'x-task').items as { answer: number }[])[0].answer = 3; })).toMatch(/not one of the categories/);
    expect(bad(c => { (on(c, 'x-task').items as { why: string }[])[0].why = ''; })).toMatch(/its text and its reason/);
  });
});

describe('the ml-explorer capability in the curriculum schema', () => {
  it('registers the capability and its activity; ML-1 opened the island after AI foundations, and DL-1 deep learning after it', () => {
    expect(LESSON_CAPABILITIES).toContain('ml-explorer');
    expect(ML_ACTIVITIES).toEqual(['data-explorer', 'regression-explorer', 'classification-explorer', 'decision-tree-explorer', 'clustering-explorer', 'metric-explorer', 'nn-forward', 'gradient-descent', 'backprop-graph', 'training-curves', 'conv-visualizer', 'inference-queue', 'scaling-budget', 'attention-explorer', 'latent-space', 'diffusion-steps', 'multimodal-pipeline', 'sequence-model']);
    for (const a of ML_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a);
    expect(ISLAND_IDS.indexOf('machine-learning')).toBe(ISLAND_IDS.indexOf('ai-foundations') + 1);
    expect(ISLAND_IDS.indexOf('deep-learning')).toBe(ISLAND_IDS.indexOf('machine-learning') + 1);
    expect(ISLAND_IDS.indexOf('large-language-models')).toBe(ISLAND_IDS.indexOf('deep-learning') + 1);
    expect([ISLAND_PREFIX['machine-learning'], ISLAND_PREFIX['deep-learning']]).toEqual(['ML', 'DL']);
    for (const id of ['machine-learning', 'deep-learning'] as const) expect(UNITS[id].flatMap(u => u.lessonIds)).toEqual(lessons.filter(l => l.islandId === id).map(l => l.lessonId));
  });
  it('validates the fixture lesson and passes the publish gate', () => {
    expect(validate(mlLesson())).toEqual([]);
    expect(publishProblems(mlMeta(), mlLesson())).toEqual([]);
  });
  it('ties the content to the capability, shows every explorer and checks the data', () => {
    const { ml: _ml, ...without } = mlLesson();
    void _ml;
    expect(validate(without)).toContain('ML04: the ml-explorer capability needs its content');
    const hidden = mlLesson(); hidden.sections[2].blocks.pop();
    expect(validate(hidden)).toContain('ML04: example tiny-relation is never shown');
    const wrong = mlLesson(); (wrong.ml!.exercises[0] as Extract<MlExercise, { kind: 'value' }>).blank.answer = 9;
    expect(validate(wrong).join('\n')).toMatch(/ML04: exercise x-median: blank m: the answer 9 does not follow/);
    const cn = lessons.find(l => l.lessonId === 'CN01')!;
    expect(validateContent(cn, { ...curriculum.contents.CN01!, ml: mlContent() }, curriculum.visualizations)).toContain('CN01: has ml-explorer content without the ml-explorer capability');
  });
  it('may stand beside python-code: Python examples and exercises too, with ids of their own', () => {
    const python = mlMeta({ capabilities: ['python-code', 'ml-explorer'], supportedLanguages: ['Python'] });
    const code = { Python: 'print(sum([30, 40, 50]) / 3)' };
    const content: LessonContent = { ...mlLesson(),
      sections: mlLesson().sections.map((s, i) => ({ ...s, blocks: [...s.blocks, { type: 'example' as const, id: `py${i}` }] })),
      examples: [0, 1, 2].map(i => ({ id: `py${i}`, title: `平均 ${i}`, description: '用標準函式庫算平均。', code, output: '40.0' })),
      exercises: [{ id: 'py-x', title: '算平均', statement: '讀入一行整數，印出平均數，取一位小數。', inputFormat: '一行整數', outputFormat: '一個數', constraints: ['1 到 100 個'],
        samples: [{ kind: 'normal', input: '1 2 3\n', output: '2.0\n', note: '三個數' }], tests: [{ kind: 'normal', input: '4 5\n', output: '4.5\n', note: '兩個數' }, { kind: 'edge', input: '7\n', output: '7.0\n', note: '一個數' }],
        errorPolicy: '輸入保證是整數。', hints: ['用 `sum` 與 `len`。'], solution: { Python: 'xs = list(map(int, input().split()))\nprint(f"{sum(xs) / len(xs):.1f}")' }, judge: 'none' }] };
    expect(validate(content, python)).toEqual([]);
    expect(validate({ ...content, ml: { ...mlContent(), exercises: [{ ...mlContent().exercises[0], id: 'py-x' }] } }, python)).toContain('ML04: duplicate id py-x');
    const hidden = { ...content, sections: content.sections.map(s => ({ ...s, blocks: s.blocks.filter(b => b.type !== 'example' || b.id !== 'shop-explorer') })) };
    expect(validate(hidden, python)).toContain('ML04: example shop-explorer is never shown');
  });
  it('a regression explorer and the regression-explorer activity go together (ENG-ML2a)', () => {
    const meta = mlMeta({ activity: 'regression-explorer' }), shown = regressionContent().explorers.map(x => x.id);
    const content: LessonContent = { ...mlLesson(), ml: regressionContent(), sections: mlLesson().sections.map((s, i) => ({ ...s, blocks: s.blocks.map(b => b.type === 'example' ? { ...b, id: shown[i] } : b) })) };
    expect(validate(content, meta)).toEqual([]);
    const apart = 'ML04: has a regression explorer exactly when its activity is regression-explorer';
    expect(validate(content)).toContain(apart);
    expect(validate(mlLesson(), meta)).toContain(apart);
    expect(validate(mlLesson())).not.toContain(apart);
  });
  it('classification and naive Bayes explorers go with the classification-explorer activity (ENG-ML3a)', () => {
    const meta = mlMeta({ activity: 'classification-explorer' }), shown = classificationContent().explorers.map(x => x.id), ml = { ...classificationContent(), exercises: mlContent().exercises.filter(e => e.kind === 'classify') };
    const content: LessonContent = { ...mlLesson(), ml, sections: mlLesson().sections.map((s, i) => ({ ...s, blocks: s.blocks.map(b => b.type === 'example' ? { ...b, id: shown[i] } : b) })) };
    expect(validate(content, meta)).toEqual([]);
    const apart = 'ML04: has a classification or naive Bayes explorer exactly when its activity is classification-explorer';
    expect(validate(content)).toContain(apart);
    expect(validate(mlLesson(), meta)).toContain(apart);
    const bayes = { ...content, ml: { ...ml, datasets: ml.datasets.slice(2), explorers: ml.explorers.slice(2) } };
    expect(validate(bayes, meta)).not.toContain(apart);
  });
  it('tree and ensemble explorers go with the decision-tree-explorer activity (ENG-ML4a)', () => {
    const meta = mlMeta({ activity: 'decision-tree-explorer' }), shown = treeContent().explorers.map(x => x.id), ml = { ...treeContent(), exercises: mlContent().exercises.filter(e => e.kind === 'classify') };
    const content: LessonContent = { ...mlLesson(), ml, sections: mlLesson().sections.map((s, i) => ({ ...s, blocks: s.blocks.map(b => b.type === 'example' ? { ...b, id: shown[i] } : b) })) };
    expect(validate(content, meta)).toEqual([]);
    const apart = 'ML04: has a tree or ensemble explorer exactly when its activity is decision-tree-explorer';
    expect(validate(content)).toContain(apart);
    expect(validate(mlLesson(), meta)).toContain(apart);
  });
  it('allows python-code one explorer capability, and nothing else', () => {
    // Without the contents, so only the lessons' declarations are checked (replaying every lesson's terminal takes seconds).
    const swap = (patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, contents: {}, lessons: lessons.map(l => l.lessonId === 'A14' ? { ...l, ...patch } : l) }).filter(p => p.startsWith('A14')).join('\n');
    const python = { supportedLanguages: ['Python'] as LessonMeta['supportedLanguages'], activity: 'data-explorer' as const };
    expect(swap({ ...python, capabilities: ['python-code', 'ml-explorer'] })).not.toMatch(/stands alone|ml-explorer lesson|combined/);
    expect(swap({ ...python, capabilities: ['python-code', 'ml-explorer', 'llm-explorer'] })).toMatch(/A14: python-code stands alone \(llm-explorer or ml-explorer or devops-explorer or agent-explorer is its only companion\)/);
    expect(swap({ ...python, capabilities: ['python-code', 'ml-explorer'], activity: undefined })).toMatch(/A14: an ml-explorer lesson names one of data-explorer, regression-explorer, classification-explorer, decision-tree-explorer, clustering-explorer, metric-explorer, nn-forward, gradient-descent, backprop-graph, training-curves, conv-visualizer, inference-queue, scaling-budget, attention-explorer, latent-space, diffusion-steps, multimodal-pipeline, sequence-model as its activity/);
    expect(swap({ supportedLanguages: [], activity: 'data-explorer', capabilities: ['ml-explorer', 'visualization'] })).toMatch(/A14: ml-explorer is combined with python-code only/);
    expect(swap({ supportedLanguages: [], activity: 'data-explorer', capabilities: ['terminal'] })).toMatch(/A14: activity data-explorer needs the ml-explorer capability/);
  });
  it('lets the capstone alone add its stages, and use any explorer (ML-7c)', () => {
    const swap = (patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, contents: {}, lessons: lessons.map(l => l.lessonId === 'A14' ? { ...l, ...patch } : l) }).filter(p => p.startsWith('A14')).join('\n');
    const python = { supportedLanguages: ['Python'] as LessonMeta['supportedLanguages'], visualizationType: 'challenge-stages' as const }, refused = /stands alone|ml-explorer lesson|combined/;
    expect(swap({ ...python, activity: 'challenge-stages', capabilities: ['python-code', 'ml-explorer', 'visualization'] })).not.toMatch(refused);
    // Stages beside an explorer's own activity, without the explorers, or with a fourth capability stay refused.
    expect(swap({ ...python, activity: 'data-explorer', capabilities: ['python-code', 'ml-explorer', 'visualization'] })).toMatch(/A14: python-code stands alone[\s\S]*A14: ml-explorer is combined with python-code only/);
    expect(swap({ ...python, activity: 'challenge-stages', capabilities: ['python-code', 'visualization'] })).toMatch(/A14: python-code stands alone/);
    expect(swap({ ...python, activity: 'challenge-stages', capabilities: ['python-code', 'ml-explorer', 'visualization', 'llm-explorer'] })).toMatch(/A14: python-code stands alone[\s\S]*A14: ml-explorer is combined with python-code only/);
    expect(swap({ ...python, activity: 'challenge-stages', capabilities: ['python-code', 'ml-explorer'] })).toMatch(/A14: an ml-explorer lesson names one of/);
    // The capstones' own content: their explorers of several kinds, and their stages, which they must have.
    for (const id of ['ML25', 'DL25'] as const) {
      const capstone = lessons.find(l => l.lessonId === id)!, content = curriculum.contents[id]!;
      expect(validateContent(capstone, content, curriculum.visualizations), id).toEqual([]);
      expect(validateContent(capstone, { ...content, visualization: undefined }, curriculum.visualizations).join('\n'), id).toMatch(/visualization/);
    }
  });
});

/* schema.ts remembers the checks of a machine-learning content object, and of a lesson with its content. Neither may hide an error. */
describe('what has been checked once', () => {
  const lesson = lessons.find(l => l.lessonId === 'GEN05')!, content = curriculum.contents.GEN05!, ml = content.ml!;
  // Only this lesson's content is given, so that the other lessons are not checked here; what is said of them is left out.
  const whole = (l: LessonMeta, c: LessonContent) => validateCurriculum({ ...curriculum, lessons: lessons.map(x => x === lesson ? l : x), contents: { GEN05: c } }).filter(p => p.startsWith('GEN05')).join('\n');
  it('a Transformer block belongs to an attention-explorer lesson, beside a self-attention explorer', () => {
    const at = (id: 'DL14' | 'DL16', explorers: unknown[]) => { const l = lessons.find(x => x.lessonId === id)!, c = curriculum.contents[id]!; return validate({ ...c, ml: { ...c.ml!, explorers: [...c.ml!.explorers, ...explorers] as typeof ml.explorers } }, l).join('\n'); };
    expect(at('DL14', [BLOCK])).toMatch(/DL14: has a transformer-block explorer only when its activity is attention-explorer/); expect(at('DL16', [BLOCK])).not.toMatch(/transformer-block explorer only/); expect(at('DL14', [SELF_ATTENTION])).toMatch(/DL14: has a self-attention explorer exactly when/);
    const l = lessons.find(x => x.lessonId === 'DL18')!, c = curriculum.contents.DL18!; expect(validate(c, l)).toEqual([]); expect(validate({ ...c, ml: { ...c.ml!, explorers: c.ml!.explorers.filter(x => x.type !== 'self-attention') } }, l).join('\n')).toMatch(/DL18: has a self-attention explorer exactly when/);
  });
  // Each lesson's checks work its answers out anew (DL19: four trainings a question), so each has a test, and its time, of its own.
  describe('a transfer explorer belongs to a training-curves lesson, a window explorer to a sequence-model lesson and alone there', () => {
    const at = (id: 'DL09' | 'DL15' | 'DL19' | 'DL20', explorers: unknown[], keep = true) => { const l = lessons.find(x => x.lessonId === id)!, c = curriculum.contents[id]!; return validate({ ...c, ml: { ...c.ml!, explorers: [...keep ? c.ml!.explorers : [], ...explorers] as typeof ml.explorers } }, l).join('\n'); };
    it('DL19 as it is', () => { expect(at('DL19', [])).toBe(''); });
    it('DL20 as it is', () => { expect(at('DL20', [])).toBe(''); });
    it('without its explorer', () => { expect(at('DL19', [], false)).toMatch(/DL19: has a training, duel, transfer, checkpoint or clinic explorer exactly when its activity is training-curves/); expect(at('DL20', [], false)).toMatch(/DL20: has a melody, a recurrent or a window explorer exactly when its activity is sequence-model/); });
    it('with one of another kind', () => { expect(at('DL20', [TRANSFER])).toMatch(/DL20: has a training, duel, transfer, checkpoint or clinic explorer exactly when/); for (const x of [CHECKPOINT, CLINIC]) expect(at('DL20', [x])).toMatch(/DL20: has a training, duel, transfer, checkpoint or clinic explorer exactly when/); expect(at('DL09', [WINDOW])).toMatch(/DL09: has a melody, a recurrent or a window explorer exactly when/); expect(at('DL15', [WINDOW])).toMatch(/DL15: has only one of a melody, a recurrent and a window explorer/); });
  });
  it('the same content under another activity or capability is refused: only the content is remembered', () => {
    expect(validate(content, lesson)).toEqual([]);
    expect(validate(content, { ...lesson, activity: 'latent-space' }).join('\n')).toMatch(/GEN05: has a latent explorer exactly when its activity is latent-space/);
    expect(validate(content, { ...lesson, activity: 'latent-space' }).join('\n')).toMatch(/GEN05: has a diffusion, flow, guide, edit or video explorer exactly when its activity is diffusion-steps/);
    expect(validate(content, { ...lesson, capabilities: ['python-code'] })).toContain('GEN05: has ml-explorer content without the ml-explorer capability');
    expect(validate(content, lesson)).toEqual([]);
  });
  it('another content is checked again: a wrong answer, then the right one', () => {
    const wrong: LessonContent = { ...content, ml: { ...ml, exercises: ml.exercises.map(e => e.kind === 'table' ? { ...e, blanks: e.blanks.map((b, i) => i ? b : { ...b, answer: 77, tolerance: 0.001 }) } : e) } };
    expect(validate(content, lesson)).toEqual([]);
    expect(validate(wrong, lesson).join('\n')).toMatch(/the answer 77 does not follow/);
    expect(validate(content, lesson)).toEqual([]);
  });
  it('the same in validateCurriculum, after it has been checked: another lesson object, another content', () => {
    expect(whole(lesson, content)).toBe('');
    expect(whole({ ...lesson, activity: 'latent-space' }, content)).toMatch(/has a latent explorer exactly when/);
    expect(whole({ ...lesson, supportedLanguages: ['Python'] }, content)).toMatch(/only a program-code or python-code lesson has program languages/);
    expect(whole(lesson, { ...content, ml: { ...ml, explorers: [] } })).toMatch(/at least one explorer/);
    expect(whole(lesson, content)).toBe('');
  });
});
