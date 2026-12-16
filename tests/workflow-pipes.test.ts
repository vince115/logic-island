import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { checkTerminalExercise, replay, type TerminalExercise, type TerminalLessonContent } from '@/lib/terminal/lesson';
import { shellOf } from '@/lib/terminal/runner';
import { parseProgram, type Command, type List, type Word } from '@/lib/terminal/script';
import { isWorkflowPath, parseWorkflow, workflowFiles } from '@/lib/terminal/workflow';

/**
 * GitHub runs a step that names no shell as `bash -e {0}`, without pipefail: a pipe ends with the status of its last command.
 * In `docker push … | tee push.log` a failed push is hidden by tee and the step passes. OPS11 teaches this trap, so no other
 * lesson's workflow may have it: write the file first, then show it (`docker push … > push.log`, `cat push.log`).
 *
 * The test reads the workflows a lesson starts with and those its examples and solutions push, and the scripts beside them.
 * A pipe is reported when a command before the last one can fail and nobody would see it; echo and printf cannot.
 */
const CANNOT_FAIL = ['echo', 'printf'];
const DIGEST = 'tail -n 1 push.log | cut -d   -f 3';
/** Pipes that were read and may stay, with the reason. A pipe that is gone must leave this list too. */
const REVIEWED: Record<string, Record<string, string>> = {
  CICD04: { 'grep "version" package.json | cut -d " -f 4': 'reads a file of the same commit; it stands in an argument of echo, where no shell option would show a failure' },
  CICD05: { 'grep -h <testsuites reports/*.xml | tee -a $GITHUB_STEP_SUMMARY': 'only shows the reports; if there is none, a test step before it has already failed the job' },
  ...Object.fromEntries(['CICD09', 'CICD13', 'CICD15'].map(id => [id, { [DIGEST]: 'reads the file the line before has just written' }])),
  OPS11: { 'python evaluate.py --min 90 | tee report.txt': 'the mistake the lesson is about: shown on purpose, and repaired in an exercise', [DIGEST]: 'as in CICD09' },
};

const wordText = (w: Word): string => w.parts.map(p => p.t === 'lit' ? p.s : p.t === 'param' ? `$${p.name}` : p.t === 'cmd' ? '$(…)' : '$((…))').join('');
const commandText = (c: Command) => c.t === 'simple' ? c.words.map(wordText).join(' ') : c.t;
/** The pipes of a script whose earlier commands can fail without a trace. */
export function hiddenFailures(source: string, pipefail: boolean): string[] {
  const found: string[] = [];
  // An expression is text by the time the shell runs.
  const program = parseProgram(source.replace(/\$\{\{.*?\}\}/g, 'x')); if (program.error) throw new Error(program.error.message);
  const word = (w: Word) => w.parts.forEach(p => { if (p.t === 'cmd') list(p.body); });
  const command = (c: Command): void => {
    if (c.t === 'simple') { c.words.forEach(word); c.assigns.forEach(a => word(a.value)); }
    else if (c.t === 'if') { c.arms.forEach(a => { list(a.cond); list(a.body); }); if (c.orelse) list(c.orelse); }
    else if (c.t === 'while') { list(c.cond); list(c.body); }
    else if (c.t === 'case') c.arms.forEach(a => list(a.body));
    else if (c.t === 'func') command(c.body);
    else if ('body' in c) list(c.body);
  };
  const list = (l: List) => l.forEach(({ ao }) => [ao.first, ...ao.rest.map(r => r.p)].forEach(p => {
    if (!pipefail && p.cmds.slice(0, -1).some(c => c.t !== 'simple' || !c.words[0] || !CANNOT_FAIL.includes(wordText(c.words[0])))) found.push(p.cmds.map(commandText).join(' | '));
    p.cmds.forEach(command);
  }));
  list(program.items);
  return found;
}
function inWorkflow(path: string, text: string): string[] {
  const p = parseWorkflow(path, text); if (!p.ok) return []; // a lesson may show an invalid file; it never runs
  return p.workflow.jobs.flatMap(j => j.steps.flatMap(s => s.run ? hiddenFailures(s.run, shellOf(s.shell ?? j.defaults.shell ?? p.workflow.defaults.shell)?.options.pipefail ?? false) : []));
}
const inScript = (text: string) => hiddenFailures(text, /^set -\S*o pipefail|^set .*-o pipefail/m.test(text));

const lessons = Object.entries(curriculum.contents).filter(([, c]) => c?.terminal?.machines.some(m => m.git?.commits?.some(x => Object.keys(x.files ?? {}).some(isWorkflowPath)))).map(([id, c]) => [id, c!.terminal!] as const);
/** Every workflow (and script beside one) of a lesson: as it starts, and as its examples and solutions leave it on the forge. */
function sources(t: TerminalLessonContent): string[] {
  const out: string[] = [];
  for (const m of t.machines) for (const c of m.git?.commits ?? []) for (const [path, text] of Object.entries(c.files ?? {})) if (text) out.push(...isWorkflowPath(path) ? inWorkflow(path, text) : path.endsWith('.sh') ? inScript(text) : []);
  const runs = [...t.examples.map(e => ({ machine: e.machine, commands: e.steps.map(s => s.command) })), ...t.exercises.map(e => ({ machine: e.machine, commands: e.solution }))];
  for (const r of runs) {
    const git = replay(t.machines.find(m => m.id === r.machine)!, r.commands).state.git; if (!git) continue;
    for (const sha of new Set(git.forge.flatMap(f => [...f.refs.values()]))) for (const f of workflowFiles(git.objects, sha)) out.push(...inWorkflow(f.path, f.text));
  }
  return [...new Set(out)].sort();
}

describe('a pipe in a lesson\'s workflow does not hide a failure', () => {
  it('finds the trap, and not the harmless pipes', () => {
    expect(hiddenFailures('docker push img | tee push.log', false)).toEqual(['docker push img | tee push.log']);
    expect(hiddenFailures('docker push img | tee push.log', true)).toEqual([]);
    expect(hiddenFailures('echo "$T" | docker login r -u x --password-stdin\ndocker push img > push.log\ncat push.log', false)).toEqual([]);
    expect(hiddenFailures('if true; then x=$(docker push img | tail -n 1); fi', false)).toEqual(['docker push img | tail -n 1']);
    const step = (shell: string) => `on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm test | tee log.txt\n${shell}`;
    expect(inWorkflow('.github/workflows/a.yml', step(''))).toEqual(['npm test | tee log.txt']); expect(inWorkflow('.github/workflows/a.yml', step('        shell: bash\n'))).toEqual([]);
  });
  it('reads the lessons that have workflows', () => { expect(lessons.map(([id]) => id)).toEqual(expect.arrayContaining(['CICD04', 'CICD05', 'CICD06', 'CICD08', 'CICD09', 'CICD13', 'CICD14', 'CICD15'])); });
  it.each(lessons)('%s', (id, t) => { expect(sources(t)).toEqual(Object.keys(REVIEWED[id] ?? {}).sort()); });
});

describe('CICD09, CICD13, CICD15: the Push step', () => {
  const of = (id: string) => curriculum.contents[id as keyof typeof curriculum.contents]!.terminal!, machine = (id: string, name: string) => of(id).machines.find(m => m.id === name)!;
  const watch = (file: string) => `gh run watch $(gh run list -w ${file} -L 1 --json databaseId | grep databaseId | tr -dc 0-9)`;
  const typo = (file: string) => `sed -i 's/docker push \\(.*\\):sha-/docker push \\1:typo-/' .github/workflows/${file}`;
  /** What the learner does, with one more step after the first `cd` and `git switch`. */
  const after = (solution: string[], ...more: string[]) => { const at = solution.findIndex(c => !/^(cd|git switch) /.test(c)); return [...solution.slice(0, at), ...more, ...solution.slice(at)]; };
  const direct = (dir: string) => [`cd ${dir}`, typo('pipeline.yml'), 'git diff --stat', "git commit -qam 'Push another tag'", 'git push -q', watch('pipeline.yml')];
  it.each([['CICD09', 'cicd09-lab', direct('loans-api')], ['CICD13', 'cicd13-lab', direct('courts-api')],
    ['CICD15', 'cicd15-deploy', after(of('CICD15').exercises.find(e => e.id === 'cicd15-x-deploy')!.solution, typo('release.yml'), 'git diff --stat')]])('%s: a push that fails stops the run there', (id, name, commands) => {
    const log = replay(machine(id, name), commands.map(c => c.replace(/ > \/dev\/null$/, ''))).steps.map(s => s.output);
    expect(log[commands.indexOf('git diff --stat')]).toContain('1 file changed'); const run = log.find(o => o.includes('X Push')) ?? log.at(-1); expect(run).toContain('X Push'); expect(run).toMatch(/- staging in 0s/);
  });
  /** The pipe as it was until this change: what a learner may have written down. */
  const OLD = (path: string) => `sed -i 's/ > push.log$/ | tee push.log/; /^ *cat push.log$/d' ${path}`;
  const withOld = (x: TerminalExercise, path: string) => after(x.solution, OLD(path), "git commit -qam 'Show the push'");
  it.each([['CICD09', 'cicd09-ex-promote', 'pipeline.yml'], ['CICD15', 'cicd15-x-deploy', 'release.yml']])('%s: an answer with the old pipe still passes %s', (id, exercise, file) => {
    const t = of(id), x = t.exercises.find(e => e.id === exercise)!, commands = withOld(x, `.github/workflows/${file}`);
    expect(replay(t.machines.find(m => m.id === x.machine)!, [...commands, `grep -c 'tee push.log' .github/workflows/${file}`]).steps.at(-1)!.output).toBe('1');
    expect(checkTerminalExercise(x, t.machines, commands).results.filter(r => !r.ok).map(r => r.message)).toEqual([]);
  });
});
