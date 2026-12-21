// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LessonPage } from '@/components/curriculum/lesson-page';
import { curriculum } from '@/content/curriculum';
import { saFromBlueprint } from '@/content/curriculum/lessons';
import { hasProgramCode, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { classContent, classExample } from './support/class-fixture';
import { flowContent } from './support/model-fixture';

/*
 * MD3 (SA0 §14.1a item 1, the product owner's decision of 2026-12-06): a program-code lesson may also have modeling and
 * case-analysis exercises. It keeps everything a program lesson must have (three languages, three code examples, tested
 * exercises); its diagrams and scenarios are shown in sections and their exercises come after the program ones. SA08 is
 * the first published lesson to do this; here the pair is tried on F03's published content, whose own lesson has no
 * exercises after the program ones.
 */
const shown = vi.hoisted(() => ({ content: undefined as unknown }));
vi.mock('@/content/curriculum', async original => {
  const real = await original<typeof import('@/content/curriculum')>();
  return { ...real, getContent: ((id: LessonMeta['lessonId']) => id === 'F03' && shown.content ? shown.content as LessonContent : real.getContent(id)) as typeof real.getContent };
});
afterEach(() => { cleanup(); shown.content = undefined; });

const f03 = curriculum.lessons.find(l => l.lessonId === 'F03')!, base = curriculum.contents.F03!;
const meta = (patch: Partial<LessonMeta> = {}): LessonMeta => ({ ...f03, capabilities: ['program-code', 'model-diagram', 'case-analysis'], ...patch });
const show = (id: string) => ({ type: 'example' as const, id });
/** F03's own lesson with a class diagram, a class exercise and a use-case description beside its code. */
const paired = (patch: Partial<LessonContent> = {}): LessonContent => ({ ...base, models: classContent(), cases: flowContent(),
  sections: base.sections.map((s, i) => i ? s : { ...s, blocks: [...s.blocks, show('class-example'), show('borrow-flow')] }), ...patch });
const withOnly = (part: 'models' | 'cases'): LessonContent => {
  const c = paired();
  delete c[part === 'models' ? 'cases' : 'models'];
  return { ...c, sections: c.sections.map(s => ({ ...s, blocks: s.blocks.filter(b => !(b.type === 'example' && b.id === (part === 'models' ? 'borrow-flow' : 'class-example'))) })) };
};
const problems = (m: LessonMeta, c: LessonContent) => validateContent(m, c, curriculum.visualizations);
/** The rules of the whole curriculum, over F03's own island only (no terminal lesson to replay, so nothing slow). */
const island = curriculum.lessons.filter(l => l.islandId === f03.islandId);
const contents = Object.fromEntries(Object.entries(curriculum.contents).filter(([id]) => island.some(l => l.lessonId === id)));
const inCurriculum = (m: LessonMeta, c: LessonContent) => validateCurriculum({ ...curriculum, lessons: island.map(l => l.lessonId === 'F03' ? m : l), contents: { ...contents, F03: c } }).filter(p => p.startsWith('F03'));

describe('a program-code lesson with modeling and case-analysis exercises', () => {
  it('is valid with both, with either, and with or without an activity of theirs, and passes the publish gate', () => {
    for (const [m, c] of [[meta(), paired()], [meta({ capabilities: ['program-code', 'model-diagram'] }), withOnly('models')], [meta({ capabilities: ['program-code', 'case-analysis'] }), withOnly('cases')],
      [meta({ activity: 'uml-designer' }), paired()]] as const) {
      expect(problems(m, c)).toEqual([]);
      expect(inCurriculum(m, c)).toEqual([]);
      expect(publishProblems(m, c)).toEqual([]);
      expect(hasProgramCode(m)).toBe(true);
    }
  });
  it('takes no other companion, and no activity of another capability', () => {
    expect(inCurriculum(meta({ capabilities: ['program-code', 'model-diagram', 'visualization'] }), withOnly('models'))).toEqual(['F03: program-code stands alone (model-diagram and case-analysis are its only companions)']);
    expect(inCurriculum(meta({ capabilities: ['program-code', 'model-diagram', 'web-code'] }), withOnly('models'))).toEqual(expect.arrayContaining([
      'F03: program-code stands alone (model-diagram and case-analysis are its only companions)', 'F03: model-diagram is combined with case-analysis and visualization and program-code only']));
    expect(inCurriculum(meta({ activity: 'sql-playground' }), paired())).toEqual(expect.arrayContaining(['F03: a case-analysis lesson names case-analysis, requirements-board, kpi-dashboard, uml-designer, process-model or challenge-stages as its activity']));
    expect(inCurriculum(meta({ capabilities: ['program-code', 'model-diagram'], activity: 'requirements-board' }), withOnly('models'))).toEqual(expect.arrayContaining(['F03: activity requirements-board needs the case-analysis capability']));
    expect(inCurriculum(meta({ capabilities: ['python-code', 'model-diagram'], supportedLanguages: ['Python'] }), withOnly('models'))).toEqual(expect.arrayContaining(['F03: python-code stands alone (llm-explorer or ml-explorer or devops-explorer or agent-explorer is its only companion)']));
  });
  it('still needs the three languages, three code examples and tested program exercises: the diagrams do not stand in for them', () => {
    expect(inCurriculum(meta({ supportedLanguages: ['Python'] }), paired())).toContain('F03: supportedLanguages must include C++, Java, Python');
    expect(problems(meta(), paired({ examples: base.examples.slice(0, 2) }))).toContain('F03: needs at least 3 code examples');
    expect(problems(meta(), paired({ exercises: [] }))).toContain('F03: needs at least one exercise');
  });
  it('binds each capability to its content, shows every diagram and scenario, and keeps every id distinct', () => {
    expect(problems(f03, paired())).toEqual(expect.arrayContaining(['F03: has model-diagram content without the model-diagram capability', 'F03: has case-analysis content without the case-analysis capability']));
    expect(problems(meta(), paired({ models: undefined }))).toContain('F03: the model-diagram capability needs its content');
    const unshown = paired();
    expect(problems(meta(), { ...unshown, sections: base.sections })).toEqual(['F03: example class-example is never shown', 'F03: example borrow-flow is never shown']);
    const clash = paired({ models: classContent({ exercises: [{ ...classContent().exercises[0], id: base.exercises[0].id }] }) });
    expect(problems(meta(), clash)).toContain(`F03: duplicate id ${base.exercises[0].id}`);
    const sameExample = paired({ models: classContent({ diagrams: [classExample({ id: base.examples[0].id })] }) });
    expect(problems(meta(), sameExample)).toContain(`F03: duplicate id ${base.examples[0].id}`);
    // The engines' own checks come too.
    expect(problems(meta(), paired({ models: classContent({ diagrams: [classExample({ shows: ['class.composite-end'] })] }) }))).toEqual(['F03: diagram class-example: says it shows class.composite-end, which it does not break']);
  });
  it('fits SA08 as the blueprint plans it (†): class diagrams with the same classes as programs', () => {
    expect(saFromBlueprint('SA08', 's', 55, true)).toMatchObject({ blueprintId: 'SA08', capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer', visualization: 'none' });
    // The pairing rules take that shape (on F03's place, as SA08 is not written).
    expect(inCurriculum(meta({ capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer' }), withOnly('models'))).toEqual([]);
  });
});

describe('its page', () => {
  it('shows the diagram and the scenario in their section, and their exercises after the program ones, in the contents too', () => {
    shown.content = paired();
    const { container } = render(<LessonPage lesson={meta()}/>);
    expect(screen.getAllByRole('img', { name: /^選課系統/ })[0]).toBeTruthy();
    expect(container.querySelector('figcaption li')?.textContent).toContain('抽象類別「使用者」');
    const toc = within(screen.getByRole('navigation', { name: '本課內容' })).getAllByRole('link').map(a => [a.textContent, a.getAttribute('href')]);
    expect(toc.slice(-2)).toEqual([['程式練習', '#exercises'], ['建模與分析練習', '#activity-exercises']]);
    const ids = [...container.querySelectorAll('main section[id]')].map(s => s.id);
    expect(ids.indexOf('activity-exercises')).toBe(ids.indexOf('exercises') + 1);
    const part = within(container.querySelector('#activity-exercises') as HTMLElement);
    expect(part.getByRole('heading', { level: 2 }).textContent).toBe('建模與分析練習');
    expect(part.getAllByRole('heading', { level: 3 }).map(h => h.textContent)).toEqual([expect.stringContaining('選課系統的類別圖'), ...flowContent().exercises.map(e => expect.stringContaining(e.title))]);
    expect(part.getByText(/網站不會上傳或儲存你的答案；練習不計入學習進度。/)).toBeTruthy();
    // The code examples are still there, with their languages.
    expect(screen.getAllByText('Java').length).toBeGreaterThan(0);
  });
  it('names the part after what it holds, and has none in a lesson without such exercises', () => {
    for (const [part, name] of [['models', '建模練習'], ['cases', '分析練習']] as const) {
      shown.content = withOnly(part);
      const { container } = render(<LessonPage lesson={meta({ capabilities: ['program-code', part === 'models' ? 'model-diagram' : 'case-analysis'] })}/>);
      expect(container.querySelector('#activity-exercises h2')?.textContent).toBe(name);
      cleanup();
    }
    shown.content = undefined;
    const { container } = render(<LessonPage lesson={f03}/>);
    expect(container.querySelector('#activity-exercises')).toBeNull();
    expect(container.querySelector('a[href="#activity-exercises"]')).toBeNull();
  });
});
