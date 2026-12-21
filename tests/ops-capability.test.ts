import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { kubeFromBlueprint, llmFromBlueprint, OPS_SHAPES, opsFromBlueprint } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, PREPARED_ISLAND_IDS } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';

/*
 * OPS-0 (docs/curriculum/OPS0_AI_ENGINEERING_CAPABILITY.md): the ai-engineering island's per-lesson mapping
 * (opsFromBlueprint, OPS_SHAPES) for the lessons that need no ML or DL island, OPS01–OPS04, on capabilities that already
 * exist: OPS01 a network-protocol scene, OPS02 and OPS03 standard-library Python, OPS04 the terminal's simulated Docker.
 * OPS-1 publishes them in one batch with the mapping; the island joins ISLAND_IDS after generative-ai. OPS-2 adds OPS05
 * (standard-library Python), which needed DL08 (docs/curriculum/AI_ENGINEERING_ISLAND.md); OPS-3 OPS06, on the
 * devops-explorer's rollouts with a shadow before them (D2a); OPS-4 OPS07, GPU inference in standard-library Python; OPS-5
 * OPS08, on the devops-explorer's load, queue and scaling rule (D8); OPS-6 OPS09, on its pipelines (D7); OPS-7
 * OPS10, data and feature pipelines in standard-library Python; OPS-8 OPS11, CI/CD for AI systems on the terminal's GitHub
 * Actions with the same delivery on D7 (its numbers: tests/ops11-numbers.test.ts); OPS-9 OPS12, continuous training: D7 over
 * the days of two terms beside standard-library Python (its numbers: tests/ops12-numbers.test.ts);
 * OPS-10 OPS13, observability on the dashboards, logs and traces (D3–D5; its numbers: tests/ops13-numbers.test.ts);
 * OPS-11 OPS14, drift and quality on stage D9 (its numbers: tests/ops14-numbers.test.ts);
 * OPS-12 OPS15 (its numbers: tests/ops15-numbers.test.ts);
 * OPS-13 OPS16 (its numbers: tests/ops16-numbers.test.ts);
 * OPS-14 OPS17 (its numbers: tests/ops17-numbers.test.ts);
 * OPS-15 OPS18 (its numbers: tests/ops18-numbers.test.ts);
 * OPS-16 OPS19 (its numbers: tests/ops19-numbers.test.ts);
 * OPS-17 OPS20 (its numbers: tests/ops20-numbers.test.ts).
 */
const outline = (id: string) => opsFromBlueprint(id, 's', 45);

describe('opsFromBlueprint (OPS_SHAPES)', () => {
  it('maps OPS01–OPS20, each row matching the blueprint activity', () => {
    expect(Object.keys(OPS_SHAPES)).toEqual(['OPS01', 'OPS02', 'OPS03', 'OPS04', 'OPS05', 'OPS06', 'OPS07', 'OPS08', 'OPS09', 'OPS10', 'OPS11', 'OPS12', 'OPS13', 'OPS14', 'OPS15', 'OPS16', 'OPS17', 'OPS18', 'OPS19', 'OPS20']);
    for (const id of Object.keys(OPS_SHAPES)) expect(OPS_SHAPES[id].blueprint, id).toBe(planning.plannedLessons.find(l => l.lessonId === id)!.activity);
    const row = (id: string) => { const s = OPS_SHAPES[id]; return [s.blueprint, s.activity ?? null, s.capabilities, s.visualization]; };
    expect(row('OPS01')).toEqual(['pipeline-diagram', 'network-sequence', ['network-protocol'], 'none']);
    expect(row('OPS02')).toEqual(['protocol-sequence', null, ['python-code'], 'none']);
    expect(row('OPS03')).toEqual(['deployment-simulator', null, ['python-code'], 'none']);
    expect(row('OPS04')).toEqual(['pipeline-diagram', 'terminal-sim', ['terminal'], 'none']);
    expect(row('OPS05')).toEqual(['pipeline-diagram', null, ['python-code'], 'none']);
    expect(row('OPS06')).toEqual(['deployment-simulator', 'deployment-simulator', ['devops-explorer'], 'none']);
    expect(row('OPS07')).toEqual(['deployment-simulator', null, ['python-code'], 'none']);
    expect(row('OPS08')).toEqual(['deployment-simulator', 'deployment-simulator', ['devops-explorer'], 'none']);
    expect(row('OPS09')).toEqual(['pipeline-diagram', 'pipeline-diagram', ['devops-explorer'], 'none']);
    expect(row('OPS10')).toEqual(['pipeline-diagram', null, ['python-code'], 'none']);
    expect(row('OPS11')).toEqual(['pipeline-diagram', 'pipeline-diagram', ['terminal', 'devops-explorer'], 'none']);
    expect(row('OPS12')).toEqual(['pipeline-diagram', 'pipeline-diagram', ['python-code', 'devops-explorer'], 'none']);
    expect(row('OPS13')).toEqual(['monitoring-dashboard', 'monitoring-dashboard', ['devops-explorer'], 'none']);
    expect(row('OPS14')).toEqual(['monitoring-dashboard', 'monitoring-dashboard', ['devops-explorer'], 'none']);
    expect(row('OPS15')).toEqual(['eval-dashboard', null, ['python-code'], 'none']);
    expect(row('OPS16')).toEqual(['cost-calculator', null, ['python-code'], 'none']);
    expect(row('OPS17')).toEqual(['case-study-board', null, ['python-code'], 'none']);
    expect(row('OPS18')).toEqual(['decision-simulation', 'monitoring-dashboard', ['python-code', 'devops-explorer'], 'none']);
    expect(row('OPS19')).toEqual(['monitoring-dashboard', 'monitoring-dashboard', ['python-code', 'devops-explorer'], 'none']);
    expect(row('OPS20')).toEqual(['challenge-stages', 'challenge-stages', ['python-code', 'terminal', 'devops-explorer', 'visualization'], 'challenge-stages']);
  });
  it('builds the blueprint outline: slug, title, objectives, concepts and prerequisites are the blueprint\'s', () => {
    for (const id of ['OPS01', 'OPS02', 'OPS03', 'OPS04', 'OPS05', 'OPS06', 'OPS07', 'OPS08', 'OPS09', 'OPS10', 'OPS11', 'OPS12', 'OPS13', 'OPS14', 'OPS15', 'OPS16', 'OPS17', 'OPS18', 'OPS19', 'OPS20']) {
      const b = planning.plannedLessons.find(l => l.lessonId === id)!;
      expect(outline(id)).toMatchObject({ slug: b.slug, title: b.title, objectives: b.learningObjectives, concepts: b.concepts, prerequisites: b.prerequisites, blueprintId: id });
    }
    expect(outline('OPS02')).not.toHaveProperty('activity');
    expect(outline('OPS01').prerequisites).toEqual(['SA01', 'LLM01']);
    expect(outline('OPS05').prerequisites).toEqual(['OPS04', 'DL08']);
    expect(outline('OPS06')).toMatchObject({ prerequisites: ['OPS04'], recommended: ['SA12'] });
    expect(outline('OPS07')).toMatchObject({ prerequisites: ['OPS02'], recommended: ['LLM02', 'PL13', 'DL18', 'LLM22'] });
    expect(outline('OPS08')).toMatchObject({ prerequisites: ['OPS06'], recommended: ['D06', 'OPS07'] });
    expect(outline('OPS09')).toMatchObject({ prerequisites: ['OPS05', 'ML20'], recommended: ['ML19', 'DL21'] });
    expect(outline('OPS10')).toMatchObject({ prerequisites: ['OPS01', 'ML02'], recommended: ['DB03', 'MIS12'] });
    expect(outline('OPS11')).toMatchObject({ prerequisites: ['OPS06', 'SA16'], recommended: ['LLM20', 'AG20'] });
    expect(outline('OPS12')).toMatchObject({ prerequisites: ['OPS09', 'OPS10', 'OPS11'], recommended: ['ML20'] });
    expect(outline('OPS13')).toMatchObject({ prerequisites: ['OPS02'], recommended: ['AG24', 'MIS12'] });
    expect(outline('OPS14')).toMatchObject({ prerequisites: ['OPS13'], recommended: ['ML19', 'AIF13'] });
    expect(outline('OPS15')).toMatchObject({ prerequisites: ['OPS13', 'LLM20'], recommended: ['AG20', 'OPS11', 'LLM24'] });
    expect(outline('OPS16')).toMatchObject({ prerequisites: ['OPS03'], recommended: ['OPS07', 'AG23'] });
    expect(outline('OPS17')).toMatchObject({ prerequisites: ['OPS11', 'CN18'], recommended: ['AIF19', 'AG18'] });
    expect(outline('OPS18')).toMatchObject({ prerequisites: ['OPS06', 'OPS13'], recommended: ['OPS14', 'OPS17'] });
    expect(outline('OPS19')).toMatchObject({ prerequisites: ['OPS08', 'OPS13'], recommended: ['OPS07', 'OPS16'] });
    expect(outline('OPS20')).toMatchObject({ prerequisites: ['OPS15', 'OPS17', 'OPS18'], recommended: ['OPS11', 'OPS16', 'OPS19', 'AG25'] });
  });
  it('refuses lessons of other islands', () => {
    expect(() => outline('KUB12')).toThrow(/not an AI engineering lesson/);
    expect(() => outline('AG01')).toThrow(/not an AI engineering lesson/);
    expect(() => kubeFromBlueprint('OPS04', 's', 40)).toThrow(/not a Kubernetes and reliability lesson/);
    expect(() => llmFromBlueprint('OPS01', 's', 40)).toThrow(/not a large-language-models or generative-ai lesson/);
  });
  it('pipeline-diagram is the devops-explorer\'s since OPS09\'s D7: OPS01, OPS04 and OPS05 were written before it and keep their own, and OPS10 is programs; OPS11 has it beside the terminal and OPS12 beside Python; of the four deployment-simulator lessons OPS03 and OPS07 are Python, OPS06 and OPS08 the devops-explorer\'s', () => {
    expect(LESSON_ACTIVITIES).toContain('pipeline-diagram');
    for (const id of ['OPS01', 'OPS04', 'OPS05', 'OPS10']) expect([OPS_SHAPES[id].blueprint, OPS_SHAPES[id].activity === 'pipeline-diagram'], id).toEqual(['pipeline-diagram', false]);
    expect(outline('OPS03').capabilities).toEqual(['python-code']);
  });
});

describe('the ai-engineering island: published from OPS-1', () => {
  it('is a curriculum island after generative-ai with OPS01–OPS20 written in id order and in its units', () => {
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.indexOf('ai-engineering')).toBe(ISLAND_IDS.indexOf('ai-agents') + 1); // AG-1: the agents island, after generative-ai
    expect(ISLAND_PREFIX['ai-engineering']).toBe('OPS');
    const written = lessons.filter(l => l.islandId === 'ai-engineering');
    expect(written.map(l => l.lessonId)).toEqual(['OPS01', 'OPS02', 'OPS03', 'OPS04', 'OPS05', 'OPS06', 'OPS07', 'OPS08', 'OPS09', 'OPS10', 'OPS11', 'OPS12', 'OPS13', 'OPS14', 'OPS15', 'OPS16', 'OPS17', 'OPS18', 'OPS19', 'OPS20']);
    expect(UNITS['ai-engineering']).toMatchObject([{ title: '從原型到上線', lessonIds: ['OPS01'] }, { title: '服務、閘道與容器', lessonIds: ['OPS02', 'OPS03', 'OPS04'] }, { title: '模型的打包與交付', lessonIds: ['OPS05'] }, { title: '發布與回滾', lessonIds: ['OPS06'] }, { title: '推論的容量與速度', lessonIds: ['OPS07'] }, { title: '流量與自動擴展', lessonIds: ['OPS08'] }, { title: '模型的版本與晉升', lessonIds: ['OPS09'] }, { title: '資料與特徵', lessonIds: ['OPS10'] }, { title: '檢查與交付', lessonIds: ['OPS11'] }, { title: '持續訓練', lessonIds: ['OPS12'] }, { title: '觀測與品質', lessonIds: ['OPS13', 'OPS14'] }, { title: '上線後評估', lessonIds: ['OPS15'] }, { title: '成本', lessonIds: ['OPS16'] }, { title: '安全與法規遵循', lessonIds: ['OPS17'] }, { title: '事故應變', lessonIds: ['OPS18'] }, { title: '目標與容量', lessonIds: ['OPS19'] }, { title: '綜合專題', lessonIds: ['OPS20'] }]);
    expect(UNITS['ai-engineering'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    for (const l of written) expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    expect(written.map(l => [l.lessonId, l.capabilities, l.activity ?? null, l.supportedLanguages, !!curriculum.contents[l.lessonId]?.terminal, !!curriculum.contents[l.lessonId]?.network])).toEqual([
      ['OPS01', ['network-protocol'], 'network-sequence', [], false, true],
      ['OPS02', ['python-code'], null, ['Python'], false, false],
      ['OPS03', ['python-code'], null, ['Python'], false, false],
      ['OPS04', ['terminal'], 'terminal-sim', [], true, false],
      ['OPS05', ['python-code'], null, ['Python'], false, false],
      ['OPS06', ['devops-explorer'], 'deployment-simulator', [], false, false],
      ['OPS07', ['python-code'], null, ['Python'], false, false],
      ['OPS08', ['devops-explorer'], 'deployment-simulator', [], false, false],
      ['OPS09', ['devops-explorer'], 'pipeline-diagram', [], false, false],
      ['OPS10', ['python-code'], null, ['Python'], false, false],
      ['OPS11', ['terminal', 'devops-explorer'], 'pipeline-diagram', [], true, false],
      ['OPS12', ['python-code', 'devops-explorer'], 'pipeline-diagram', ['Python'], false, false],
      ['OPS13', ['devops-explorer'], 'monitoring-dashboard', [], false, false],
      ['OPS14', ['devops-explorer'], 'monitoring-dashboard', [], false, false],
      ['OPS15', ['python-code'], null, ['Python'], false, false],
      ['OPS16', ['python-code'], null, ['Python'], false, false],
      ['OPS17', ['python-code'], null, ['Python'], false, false],
      ['OPS18', ['python-code', 'devops-explorer'], 'monitoring-dashboard', ['Python'], false, false],
      ['OPS19', ['python-code', 'devops-explorer'], 'monitoring-dashboard', ['Python'], false, false],
      ['OPS20', ['python-code', 'terminal', 'devops-explorer', 'visualization'], 'challenge-stages', ['Python'], true, false],
    ]);
    const planned = lessonsOfIsland('ai-engineering');
    expect(planned.map(l => l.lessonId)).toEqual(Array.from({ length: 20 }, (_, i) => `OPS${String(i + 1).padStart(2, '0')}`));
    expect(planned.slice(0, 20).every(l => l.lessonStatus === 'complete' && l.href === `/curriculum/${l.slug}`)).toBe(true);
    for (const l of planned.slice(20)) {
      expect(l.lessonStatus, l.lessonId).toBe('planned');
      expect(l.href, l.lessonId).toBeUndefined();
      expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    // Its lessons open on their own; its 3D landscape stays the planned one (IslandConfig.mapState, set by hand).
    expect(getIsland('ai-engineering')).toMatchObject({ status: 'complete', mapState: 'planned' });
  });
});

describe('OPS10: which days to run again', () => {
  const lesson = curriculum.contents.OPS10!, DAY = 86_400_000, iso = (d: number) => new Date(d).toISOString().slice(0, 10);
  // The lesson's rule, worked out here apart from its programs: a day's value uses the 90 days before it, not the day itself.
  const using = (fixed: string, window: number) => Array.from({ length: 400 }, (_, i) => Date.UTC(2026, 0, 1) + i * DAY).filter(d => { const ago = (d - Date.parse(fixed)) / DAY; return ago >= 1 && ago <= window; }).map(iso);

  it('a record corrected on 2 March changes 90 days, 3 March to 31 May, in the text as in the program\'s output', () => {
    const days = using('2026-03-02', 90);
    expect([days.length, days[0], days.at(-1)]).toEqual([90, '2026-03-03', '2026-05-31']);
    expect(lesson.examples.find(e => e.id === 'ops10-e-window')?.output).toBe(`per_day: 1 to run\n  2026-03-02 to 2026-03-02\nlast_90d: ${days.length} to run\n  ${days[0]} to ${days.at(-1)}`);
    expect(JSON.stringify(lesson.sections.find(x => x.id === 'ops10-schedule'))).toContain('3 月 3 日起的 90 天，到 5 月 31 日為止');
  });

  it('exercise 4 asks for no gap, one, several in a row, a correction in and out of the window, and the same day run twice', () => {
    const e = lesson.exercises!.find(x => x.id === 'ops10-x-schedule')!, cases = [...e.samples, ...e.tests].map(c => {
      const [head, ...log] = c.input.trim().split('\n').map(l => l.split(' ')), days = c.output.split('\n').slice(0, -1).map(l => l.split(' '));
      return { window: Number(head[2]), ran: log.filter(l => l[0] === 'ran').map(l => l[1]), fixed: log.filter(l => l[0] === 'fixed').map(l => l[1]), missing: days.filter(d => d[1] === 'missing').length, corrected: days.filter(d => d[1] === 'corrected').map(d => d[0]), fresh: c.output === 'fresh' };
    });
    const some = (what: string, f: (c: typeof cases[number]) => boolean) => expect(cases.some(f), what).toBe(true);
    some('nothing missing, nothing corrected', c => c.fresh && !c.fixed.length && new Set(c.ran).size === c.ran.length);
    some('one day missing', c => c.missing === 1 && c.ran.length > 1);
    some('several days in a row missing', c => c.missing > 2);
    some('late data for an old day, every day that uses it', c => c.fixed.length === 1 && c.corrected.join() === using(c.fixed[0], c.window).join());
    some('a correction outside the window', c => c.fresh && c.fixed.length === 1 && using(c.fixed[0], c.window).every(d => !c.ran.includes(d)));
    some('the same day run twice', c => c.fresh && !c.fixed.length && new Set(c.ran).size < c.ran.length);
  });
});
