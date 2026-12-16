/*
 * ENG-LLM-D (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 D), LLM10: several versions of a prompt, answered on the same cases, and each
 * answer checked by rules. The answers are the lesson's own (示意資料); whether one passes is always worked out here, never written down.
 */
/** What an answer must be. `name` is what the page calls it (格式, 內容): a reader sees which of them failed. */
export type Rule = { name: string } & (
  | { kind: 'equals' | 'contains' | 'lacks'; text: string }
  /** At most so many characters, spaces and marks too. */
  | { kind: 'at-most'; count: number }
  | { kind: 'one-of'; options: string[] }
  | { kind: 'json' });
export interface EvalCase { id: string; /** What the prompt is run on. */ input: string; /** The right answer, as a person would say it. */ expected: string; rules: Rule[] }
export interface PromptVersion { id: string; label: string; /** What is new in it, against the one before. */ changed: string; prompt: string; /** Its answer to each case, by the case's id. */ answers: Readonly<Record<string, string>> }
export interface VersionsExplorer {
  view: 'versions'; id: string; title: string; description: string;
  cases: EvalCase[]; versions: PromptVersion[];
  /** The version shown first, and the one it is compared with. */ version: string; against: string;
}
export type EvalExplorer = VersionsExplorer;

export const lengthOf = (text: string) => [...text.trim()].length;
export function meets(rule: Rule, answer: string): boolean {
  const text = answer.trim();
  switch (rule.kind) {
    case 'equals': return text === rule.text;
    case 'contains': return text.includes(rule.text);
    case 'lacks': return !text.includes(rule.text);
    case 'at-most': return lengthOf(text) <= rule.count;
    case 'one-of': return rule.options.includes(text);
    case 'json': try { JSON.parse(text); return true; } catch { return false; }
  }
}
/** A rule in words. */
export function ruleText(rule: Rule): string {
  switch (rule.kind) {
    case 'equals': return `只能是「${rule.text}」`;
    case 'contains': return `要有「${rule.text}」`;
    case 'lacks': return `不能有「${rule.text}」`;
    case 'at-most': return `最多 ${rule.count} 個字`;
    case 'one-of': return `只能是${rule.options.map(o => `「${o}」`).join('、')}其中一個`;
    case 'json': return '要是合法的 JSON';
  }
}
export interface Checked { case: EvalCase; answer: string; passed: boolean; /** The rules it breaks. */ broken: Rule[] }
export const checkVersion = (x: VersionsExplorer, id: string): Checked[] => {
  const version = x.versions.find(v => v.id === id); if (!version) throw new Error(`no version ${id}`);
  return x.cases.map(c => { const answer = version.answers[c.id], broken = c.rules.filter(r => !meets(r, answer)); return { case: c, answer, passed: !broken.length, broken }; });
};
/** How many cases pass: every rule, or only those of this name. */
export const passedCount = (checked: readonly Checked[], name?: string) => checked.filter(c => !c.broken.some(r => name === undefined || r.name === name)).length;
export type Change = 'better' | 'worse' | 'same';
/** What became of each case, from one version to the other. */
export const changes = (x: VersionsExplorer, from: string, to: string): { case: EvalCase; change: Change }[] => {
  const before = checkVersion(x, from);
  return checkVersion(x, to).map((c, i) => ({ case: c.case, change: c.passed === before[i].passed ? 'same' : c.passed ? 'better' : 'worse' }));
};
export const ruleNames = (x: VersionsExplorer) => [...new Set(x.cases.flatMap(c => c.rules.map(r => r.name)))];

export const MAX_CASES = 12, MAX_VERSIONS = 5;
export function evalProblems(x: EvalExplorer): string[] {
  const problems: string[] = [], ids = new Set(x.cases.map(c => c.id));
  if (x.cases.length < 3 || x.cases.length > MAX_CASES) problems.push(`there are 3 to ${MAX_CASES} cases`);
  if (ids.size !== x.cases.length) problems.push('two cases have the same id');
  if (x.versions.length < 2 || x.versions.length > MAX_VERSIONS) problems.push(`there are 2 to ${MAX_VERSIONS} versions`);
  if (new Set(x.versions.map(v => v.id)).size !== x.versions.length) problems.push('two versions have the same id');
  for (const id of [x.version, x.against]) if (!x.versions.some(v => v.id === id)) problems.push(`no version ${id}`);
  for (const c of x.cases) {
    if (!c.input.trim() || !c.expected.trim()) problems.push(`case ${c.id} has an empty text`);
    if (!c.rules.length) problems.push(`case ${c.id} has no rule`);
    for (const r of c.rules) {
      if (!r.name.trim()) problems.push(`case ${c.id}: a rule has no name`);
      if ('text' in r && (!r.text || r.text !== r.text.trim()) || r.kind === 'at-most' && !(Number.isInteger(r.count) && r.count > 0) || r.kind === 'one-of' && r.options.length < 2) problems.push(`case ${c.id}: the rule ${r.name} checks nothing`);
    }
  }
  for (const v of x.versions) {
    if (![v.label, v.changed, v.prompt].every(t => t.trim())) problems.push(`version ${v.id} has an empty text`);
    for (const c of x.cases) if (!v.answers[c.id]?.trim()) problems.push(`version ${v.id} has no answer to case ${c.id}`);
    for (const id of Object.keys(v.answers)) if (!ids.has(id)) problems.push(`version ${v.id} answers a case ${id} that is not there`);
  }
  if (problems.length) return problems;
  const checked = x.versions.map(v => checkVersion(x, v.id));
  if (checked.every(list => list.every(c => c.passed))) problems.push('no answer fails, so there is nothing to compare');
  for (const [i, c] of x.cases.entries()) if (checked.every(list => !list[i].passed)) problems.push(`case ${c.id} passes in no version: nothing shows that its rules can be met`);
  return problems;
}
