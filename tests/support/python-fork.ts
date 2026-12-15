import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { PROGRAM_TIMEOUT_MS, ProgramError } from './run-program';
import { PROGRAM_ENVIRONMENT, programArguments, type PythonRun } from './python-environment';

/** Where the global random generators stood (digests, by module): in the interpreter that forks, and in the fork just before its program ran. */
export interface ForkStart { parent: Record<string, string>; program: Record<string, string> }

/** What is wrong with a start: a generator that nobody reads, one that stands where the interpreter's does, or where an earlier program's did. */
export function startFaults({ parent, program }: ForkStart, earlier: readonly ForkStart[]): string[] {
  const names = new Set([...Object.keys(parent), ...Object.keys(program)]);
  return [...names].flatMap(name => !program[name] || !parent[name] ? [`${name}: not read`] : program[name] === parent[name] ? [`${name}: the interpreter's own state`]
    : earlier.some(e => e.program[name] === program[name]) ? [`${name}: the state an earlier program started from`] : []);
}

/**
 * Python programs, each in a process of its own, from one interpreter that has already imported the packages
 * (support/python-fork.py says how). The same as runPythonProgram otherwise: the same driver and probe, every warning an
 * error, one thread, the input from a file, a time limit for each run. `seed` and `env` hold for all its programs.
 * Every run is checked to start from random states of its own (`starts`), whatever it prints.
 */
export class PythonFork {
  private readonly server: ChildProcessWithoutNullStreams;
  private readonly said: AsyncIterator<string>;
  private readonly ready: Promise<string>;
  private last: Promise<unknown> = Promise.resolve();
  private stderr = '';
  readonly starts: ForkStart[] = [];

  constructor(python: string, modules: readonly string[], { seed = '0', env }: Pick<PythonRun, 'seed' | 'env'> = {}) {
    this.server = spawn(python, ['-W', 'error', join(__dirname, 'python-fork.py'), modules.join(',')], { stdio: 'pipe', env: { ...process.env, ...PROGRAM_ENVIRONMENT, PYTHONHASHSEED: seed, ...env } });
    this.server.stderr.setEncoding('utf8').on('data', (text: string) => { this.stderr += text; });
    // Without a listener, an interpreter that is not there would end the test run; the missing reply says it instead.
    this.server.on('error', e => { this.stderr += e.message; });
    this.server.stdin.on('error', () => {});
    this.said = createInterface({ input: this.server.stdout })[Symbol.asyncIterator]();
    this.ready = this.reply(PROGRAM_TIMEOUT_MS * 2);
    this.ready.catch(() => {});
  }

  /** The program's output. One at a time, in the order asked. */
  run(code: string, options: Pick<PythonRun, 'stdin' | 'checks' | 'zeros'> & { timeoutMs?: number } = {}): Promise<string> {
    const turn = this.last.then(() => this.one(code, options));
    this.last = turn.catch(() => {});
    return turn;
  }

  async close(): Promise<void> {
    if (this.server.exitCode !== null || this.server.signalCode !== null || this.server.pid === undefined) return;
    const closed = new Promise(resolve => this.server.once('close', resolve));
    this.server.stdin.end();
    await closed;
  }

  private async one(code: string, { stdin = '', checks, zeros, timeoutMs = PROGRAM_TIMEOUT_MS }: Parameters<PythonFork['run']>[1] & object): Promise<string> {
    await this.ready;
    const dir = mkdtempSync(join(tmpdir(), 'logic-island-py-fork-')), file = (name: string) => join(dir, name);
    try {
      if (stdin) writeFileSync(file('input.txt'), stdin);
      this.server.stdin.write(`${JSON.stringify({ arguments: programArguments(dir, code, { checks, zeros }), stdin: stdin ? file('input.txt') : '/dev/null', stdout: file('stdout.txt'), stderr: file('stderr.txt'), start: file('start.json'), timeout: timeoutMs })}\n`);
      const { pid, status, timedOut } = JSON.parse(await this.reply(timeoutMs + PROGRAM_TIMEOUT_MS)) as { pid: number; status: number; timedOut: boolean };
      if (timedOut) throw new ProgramError(`python: no result within ${timeoutMs} ms (killed)`, pid, true);
      if (status !== 0) throw new ProgramError(`python: exit ${status}\n${readFileSync(file('stderr.txt'), 'utf8')}`, pid, false);
      const start = JSON.parse(readFileSync(file('start.json'), 'utf8')) as ForkStart, faults = startFaults(start, this.starts);
      if (faults.length) throw new ProgramError(`python-fork: the program did not start afresh\n${faults.join('\n')}`, pid, false);
      this.starts.push(start);
      return readFileSync(file('stdout.txt'), 'utf8');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }

  /** The next line it says. One that says nothing for this long is killed, and every later run fails. */
  private async reply(timeoutMs: number): Promise<string> {
    const timer = setTimeout(() => this.server.kill('SIGKILL'), timeoutMs);
    try {
      const { value, done } = await this.said.next();
      if (done) throw new ProgramError(`python-fork: ended without a reply\n${this.stderr}`, this.server.pid, false);
      return value;
    } finally { clearTimeout(timer); }
  }
}
