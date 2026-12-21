import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { AGENT_ACTIVITIES, LESSON_ACTIVITIES, LESSON_CAPABILITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import type { AgentLessonContent } from '@/lib/agent/lesson';
import { CHAIN, LIBRARY, VOTE } from './support/agent-fixture';
import { mlLesson, mlMeta } from './support/ml-fixture';

/* AG-1 (docs/curriculum/AG0_AGENT_CAPABILITY.md §9.1): the agent-explorer capability in the curriculum schema: what it may be combined with, and that its content is checked. */
const words = { title: 't', statement: 's', hints: ['h'], explanation: 'e' };
const agents: AgentLessonContent = { runs: [LIBRARY], repeats: [VOTE, { ...CHAIN, id: 'chain' }], exercises: [{ ...words, id: 'ag-x', kind: 'choice', query: { of: 'run-done', explorer: 'c', way: 'flow', case: 'east' }, options: ['有做到', '沒有做到'], answer: 1, mistakes: [{ answer: { choice: '0' }, why: 'w' }] }] };
const meta = (patch: Partial<LessonMeta> = {}) => mlMeta({ capabilities: ['agent-explorer'], activity: 'agent-workflow', ...patch });
/** The machine-learning fixture's prose, with the agent explorers in its sections. */
const lesson = (a: AgentLessonContent = agents, shown = ['c', 'v', 'chain']): LessonContent => {
  const { ml: _ml, ...rest } = mlLesson(); void _ml;
  return { ...rest, agents: a, sections: rest.sections.map((s, i) => ({ ...s, blocks: [...s.blocks.filter(b => b.type !== 'example'), ...shown[i] ? [{ type: 'example' as const, id: shown[i] }] : []] })) };
};
const validate = (content: LessonContent, m = meta()) => validateContent(m, content, curriculum.visualizations);

describe('the content of an agent-explorer lesson', () => {
  it('a whole one is accepted', () => { expect(LESSON_CAPABILITIES).toContain('agent-explorer'); for (const a of AGENT_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a); expect(validate(lesson())).toEqual([]); });
  it('comes with the capability and the other way round', () => {
    const { agents: _agents, ...without } = lesson(); void _agents; expect(validate(without)).toContain('ML04: the agent-explorer capability needs its content');
    expect(validateContent(lessons.find(l => l.lessonId === 'CN01')!, { ...curriculum.contents.CN01!, agents }, curriculum.visualizations)).toContain('CN01: has agent-explorer content without the agent-explorer capability');
  });
  it('has the explorer its activity names, shows each one, and answers that follow from the data', () => {
    expect(validate(lesson({ ...agents, runs: [], exercises: [] }, ['v', 'chain']))).toContain('ML04: the agent-workflow activity needs at least one of content.agents.runs or flows'); expect(validate(lesson({ ...agents, repeats: [] }, ['c']), meta({ activity: 'prompt-lab' }))).toContain('ML04: the prompt-lab activity needs at least one of content.agents.repeats');
    expect(validate(lesson(agents, ['c', 'v']))).toContain('ML04: example chain is never shown'); expect(validate(lesson({ ...agents, exercises: [{ ...agents.exercises[0], answer: 0 } as typeof agents.exercises[0]] })).join()).toContain('ML04: exercise ag-x: the data makes "沒有做到" right');
  });
});
it('may be combined with python-code, llm-explorer and visualization, and nothing else', () => {
  const swap = (patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, contents: {}, lessons: lessons.map(l => l.lessonId === 'A14' ? { ...l, supportedLanguages: [], activity: 'agent-workflow', ...patch } : l) }).filter(p => p.startsWith('A14')).join('\n'), no = /stands alone|agent-explorer lesson|combined|needs the/;
  expect(swap({ capabilities: ['agent-explorer'] })).not.toMatch(no); expect(swap({ capabilities: ['python-code', 'agent-explorer'], supportedLanguages: ['Python'] })).not.toMatch(no); expect(swap({ capabilities: ['agent-explorer', 'visualization'], activity: 'challenge-stages' })).not.toMatch(no);
  expect(swap({ capabilities: ['agent-explorer', 'llm-explorer'], activity: 'prompt-lab' })).not.toMatch(no); expect(swap({ capabilities: ['agent-explorer'], activity: 'prompt-lab' })).not.toMatch(no); expect(swap({ capabilities: ['llm-explorer'], activity: 'prompt-lab' })).not.toMatch(no);
  expect(swap({ capabilities: ['agent-explorer', 'terminal'] })).toContain('agent-explorer is combined with python-code, llm-explorer, visualization only'); expect(swap({ capabilities: ['agent-explorer'], activity: 'challenge-stages' })).toContain('names one of agent-workflow, prompt-lab'); expect(swap({ capabilities: ['terminal'], activity: 'prompt-lab' })).toContain('activity prompt-lab needs the llm-explorer or agent-explorer capability');
  expect(swap({ capabilities: ['python-code', 'agent-explorer', 'ml-explorer'], supportedLanguages: ['Python'] })).toContain('python-code stands alone');
});
/* AG-25: the stages (the visualization capability) beside the agent explorers belong to the capstone alone. */
it('lets the capstone alone add its stages, beside any agent explorers', () => {
  const swap = (patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, contents: {}, lessons: lessons.map(l => l.lessonId === 'A14' ? { ...l, supportedLanguages: [], ...patch } : l) }).filter(p => p.startsWith('A14')).join('\n'), stages = /the capstone's: its activity is challenge-stages/;
  expect(swap({ capabilities: ['agent-explorer', 'visualization'], activity: 'challenge-stages', visualizationType: 'challenge-stages' })).not.toMatch(stages);
  expect(swap({ capabilities: ['agent-explorer', 'visualization'], activity: 'challenge-stages', visualizationType: 'challenge-stages' })).not.toMatch(/agent-explorer|combined|needs the/);
  // An ordinary lesson of the island (an activity of its own, with or without python-code or llm-explorer) may not have them.
  for (const activity of AGENT_ACTIVITIES) expect(swap({ capabilities: ['agent-explorer', 'visualization'], activity, visualizationType: 'challenge-stages' }), activity).toMatch(stages);
  expect(swap({ capabilities: ['python-code', 'agent-explorer', 'visualization'], activity: 'tool-call-trace', supportedLanguages: ['Python'], visualizationType: 'challenge-stages' })).toMatch(stages);
  // Without the visualization capability the stages stay refused, as before.
  expect(swap({ capabilities: ['agent-explorer'], activity: 'challenge-stages' })).toContain('names one of agent-workflow, prompt-lab'); expect(swap({ capabilities: ['agent-explorer'], activity: 'agent-workflow' })).not.toMatch(stages);
});
