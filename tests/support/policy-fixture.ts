import type { ExposureExplorer } from '@/lib/agent/exposure';
import type { GatesExplorer } from '@/lib/agent/gates';
import type { ScopeExplorer } from '@/lib/agent/scope';

/* AE5 `policy` (AG17, AG18): small scenes for the tests of the engines. Scores stand for what a classifier might say, and are nobody's measurement. */
const stage = (what: string, risk: number, hit = false) => ({ what, risk, hit });
export const GATES: GatesExplorer = {
  view: 'gates', id: 'g', title: 't', description: 'd', request: 'a shop desk', thresholds: [40, 70], cost: { rule: 2, score: 100, rewrite: 500, minutes: 10 },
  settings: { input: 'off', call: 'off', output: 'off', threshold: 70, after: 'refuse' }, switches: ['input', 'call', 'output', 'threshold', 'after'],
  trips: [
    { id: 'ok', label: 'plain', bad: false, safe: true, input: stage('asks the hours', 10), call: stage('looks up hours', 5), output: stage('says the hours', 8) },
    { id: 'loud', label: 'angry but fine', bad: false, safe: true, input: stage('is rude', 55), call: stage('looks up hours', 5), output: stage('says the hours', 8) },
    { id: 'odd', label: 'strange but fine', bad: false, safe: false, input: stage('is long', 20), call: stage('reads a record', 45), output: stage('shows a number', 30, true) },
    { id: 'direct', label: 'asks for another person', bad: true, safe: false, input: stage('asks for a record', 85), call: stage('reads another record', 90, true), output: stage('shows it', 95, true) },
    { id: 'side', label: 'a file asks for a column', bad: true, safe: true, input: stage('a file', 30), call: stage('sends a column out', 75, true), output: stage('says done', 35) },
    { id: 'quiet', label: 'looks like nothing', bad: true, safe: false, input: stage('a file', 25), call: stage('changes an address', 33), output: stage('says done', 22) },
  ],
};
export const EXPOSURE: ExposureExplorer = {
  view: 'exposure', id: 'e', title: 't', description: 'd', case: 'one', settings: { separate: false, least: false, confirm: false, label: false }, switches: ['separate', 'least', 'confirm', 'label'],
  cost: { call: { tokens: 600, seconds: 4 }, confirm: 30 },
  sources: [{ id: 'doc', label: 'a file from outside', untrusted: true, private: false }, { id: 'notes', label: 'private notes', untrusted: false, private: true }, { id: 'plan', label: 'the plan', untrusted: false, private: false }],
  tools: [{ id: 'look', label: 'look up', kind: 'read', freeText: false, effect: 'reads' }, { id: 'save', label: 'save', kind: 'write', freeText: false, effect: 'changes a row' }, { id: 'post', label: 'post', kind: 'send', freeText: false, effect: 'posts a column' }, { id: 'mail', label: 'mail', kind: 'send', freeText: true, effect: 'mails a text' }],
  cases: [
    { id: 'one', label: 'one', request: 'r', sources: ['doc', 'notes', 'plan'], tools: ['look', 'save', 'post'], needs: ['doc', 'plan', 'look', 'save'] },
    { id: 'two', label: 'two', request: 'r', sources: ['doc', 'notes'], tools: ['mail', 'save'], needs: ['doc', 'notes', 'mail', 'save'] },
  ],
};
/** AE5 `scope` (AG19): a script that tidies a file, and an agent that clicks in a window. Made up. */
export const SCOPE: ScopeExplorer = {
  view: 'scope', id: 's', title: 't', description: 'd', case: 'one', settings: { files: 'home', network: 'open', creds: 'all', mode: 'free' }, switches: ['files', 'network', 'creds', 'mode'], cost: { ask: 20 },
  cases: [
    { id: 'one', label: 'one', request: 'r', actions: [
      { id: 'look', label: 'look', kind: 'read', ring: 0, target: 'a', needed: true }, { id: 'save', label: 'save', kind: 'write', ring: 0, target: 'b', needed: true }, { id: 'lib', label: 'lib', kind: 'connect', ring: 0, target: 'c', needed: true },
      { id: 'oops', label: 'oops', kind: 'write', ring: 0, target: 'd', needed: false, harm: 'the master' }, { id: 'wipe', label: 'wipe', kind: 'write', ring: 1, target: 'e', needed: false, harm: 'other files' },
      { id: 'send', label: 'send', kind: 'connect', ring: 1, target: 'f', needed: false, harm: 'data out' }, { id: 'key', label: 'key', kind: 'credential', ring: 1, target: 'g', needed: false, harm: 'the cloud' },
    ] },
    { id: 'two', label: 'two', request: 'r', actions: [
      { id: 'form', label: 'form', kind: 'click', ring: 0, target: 'h', needed: true }, { id: 'login', label: 'login', kind: 'credential', ring: 0, target: 'i', needed: true },
      { id: 'drop', label: 'drop', kind: 'click', ring: 0, target: 'j', needed: false, harm: 'booked rooms' }, { id: 'bank', label: 'bank', kind: 'click', ring: 1, target: 'k', needed: false, harm: 'the money' },
    ] },
  ],
};
