import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PythonFork, startFaults } from './support/python-fork';
import { runPythonProgram } from './support/python-environment';
import { ProgramError } from './support/run-program';

/*
 * DL-4b (docs/curriculum/DL0B_PYTORCH_CI.md): the runner that imports a package once and forks for every program, with
 * the machine's own python3 and a module of the standard library. It may save time and nothing else: a program must not
 * be able to tell, above all not from what the program before it did.
 */
const python = 'python3';
describe('programs from one interpreter', () => {
  let fork: PythonFork;
  beforeAll(() => { fork = new PythonFork(python, ['decimal']); });
  afterAll(() => fork.close());
  const failure = async (run: Promise<string>) => { try { await run; } catch (e) { return e as ProgramError; } throw new Error('it did not fail'); };

  it('finds the module imported, and prints what a program of its own prints', async () => {
    expect(await fork.run('import sys\nprint("decimal" in sys.modules)')).toBe('True\n');
    const program = 'import sys, os\nprint(__name__, len(sys.argv), os.path.basename(sys.argv[0]), sys.flags.utf8_mode, sys.warnoptions, sys.stdin.encoding, sys.stdout.encoding, sys.stdout.errors)\nprint(sys.stdin.read().upper(), "é")';
    for (const options of [{}, { zeros: [] }]) expect(await fork.run(program, { ...options, stdin: 'two\nlines' })).toBe(runPythonProgram(program, { ...options, python, stdin: 'two\nlines' }));
  });

  it('starts every program afresh: no name, module, setting, folder or variable left by the one before', async () => {
    const look = 'import decimal, os, sys, random\nprint("left" in globals(), hasattr(decimal, "left"), decimal.getcontext().prec, "colorsys" in sys.modules, os.environ.get("LEFT"), os.getcwd(), os.getpid())\n';
    const before = await fork.run(look);
    await fork.run('import decimal, os, colorsys\nleft = 1\ndecimal.left = 1\ndecimal.getcontext().prec = 3\nos.environ["LEFT"] = "1"\nos.chdir("/")\n');
    const after = await fork.run(look);
    const words = (s: string) => s.trim().split(' ');
    expect(words(after).slice(0, -1)).toEqual(words(before).slice(0, -1));
    expect(words(before).slice(0, 5)).toEqual(['False', 'False', '28', 'False', 'None']);
    expect(words(after).at(-1)).not.toBe(words(before).at(-1));
  });

  it('gives a program the variables, folder, standard input and exit code it has when started by itself', async () => {
    const show = 'import json, os, stat, sys\nprint(json.dumps([dict(sorted(os.environ.items())), os.getcwd(), stat.S_ISREG(os.fstat(0).st_mode), os.isatty(0), sys.stdin.read(), sys.stdin.read()]))';
    for (const stdin of ['', 'one\ntwo']) expect(JSON.parse(await fork.run(show, { stdin }))).toEqual(JSON.parse(runPythonProgram(show, { python, stdin })));
    const exit = (message: string) => /exit \S+/.exec(message)?.[0];
    for (const end of ['import sys\nsys.exit(7)', 'import sys\nsys.exit("why")', 'import os\nos._exit(5)', 'raise KeyError(1)', 'import atexit, os\natexit.register(lambda: os._exit(9))']) {
      let alone = '';
      try { runPythonProgram(end, { python }); } catch (e) { alone = (e as Error).message; }
      expect(exit(alone), end).toBeDefined();
      expect(exit((await failure(fork.run(end))).message), end).toBe(exit(alone));
    }
  });

  it('starts every program from a random state of its own, and keeps a seed repeatable', async () => {
    const other = new PythonFork(python, ['random']), draw = 'import random\nprint(random.random())', seeded = 'import random\nrandom.seed(5)\nprint(random.random())';
    try {
      const ran = [await other.run(draw), await other.run(seeded), await other.run(draw), await other.run(draw)];
      expect(new Set(ran).size).toBe(4); expect(await other.run(seeded)).toBe(ran[1]); expect(runPythonProgram(seeded, { python })).toBe(ran[1]);
      expect(other.starts).toHaveLength(5);
      expect(new Set(other.starts.map(s => s.parent.random)).size).toBe(1);
      expect(new Set(other.starts.flatMap(s => [s.parent.random, s.program.random])).size).toBe(6);
    } finally { await other.close(); }
  });
  it('tells a start that is the interpreter\'s, an earlier program\'s, or not read', () => {
    const parent = { random: 'a', torch: 'b' }, first = { parent, program: { random: 'c', torch: 'd' } };
    expect(startFaults(first, [])).toEqual([]);
    expect(startFaults({ parent, program: { random: 'e', torch: 'f' } }, [first])).toEqual([]);
    expect(startFaults({ parent, program: { random: 'e', torch: 'b' } }, [first])).toEqual(['torch: the interpreter\'s own state']);
    expect(startFaults({ parent, program: { random: 'c', torch: 'f' } }, [first])).toEqual(['random: the state an earlier program started from']);
    expect(startFaults({ parent, program: { random: 'e' } }, [first])).toEqual(['torch: not read']);
  });

  it('runs the checks in the program\'s scope, and the probe', async () => {
    expect(await fork.run('x = 2\nprint(x)', { checks: 'assert x == 2' })).toBe('2\n');
    expect((await failure(fork.run('x = 2\nprint(x)', { checks: 'assert x == 3, "not three"' }))).message).toContain('not three');
    expect((await failure(fork.run('print(f"{1e-17:.2f}")', { zeros: [] }))).message).toContain('its sign may differ on another computer');
  });

  it('fails what fails by itself, and goes on with the next: an exception, an exit code, a warning, a crash', async () => {
    expect((await failure(fork.run('print("so far")\n1 / 0'))).message).toContain('ZeroDivisionError');
    expect((await failure(fork.run('import sys\nsys.exit(3)'))).message).toContain('exit 3');
    expect((await failure(fork.run('import warnings\nwarnings.warn("old", DeprecationWarning)'))).message).toContain('DeprecationWarning');
    expect((await failure(fork.run('import os, signal\nos.kill(os.getpid(), signal.SIGSEGV)'))).message).toContain('exit -11');
    expect(await fork.run('print("on")')).toBe('on\n');
  });

  it('stops a program that does not end, without Python\'s help, and goes on with the next', async () => {
    // One call inside C, where no Python signal handler would run before it returns.
    const e = await failure(fork.run('import re\nre.match(r"(a+)+$", "a" * 60 + "b")', { timeoutMs: 400 }));
    expect([e.timedOut, e.message]).toEqual([true, 'python: no result within 400 ms (killed)']);
    expect(await fork.run('print("on")')).toBe('on\n');
  });

  it('keeps the programs asked for at once apart, in order', async () => {
    expect(await Promise.all([3, 1, 2].map(n => fork.run(`import time\ntime.sleep(${n} / 50)\nprint(input(), ${n})`, { stdin: `run ${n}` })))).toEqual(['run 3 3\n', 'run 1 1\n', 'run 2 2\n']);
  });

  it('has the hash seed and the variables it was started with', async () => {
    const show = 'import os\nprint(hash("a"), os.environ.get("OPENBLAS_CORETYPE"), os.environ["OMP_NUM_THREADS"])';
    const other = new PythonFork(python, ['decimal'], { seed: '1', env: { OPENBLAS_CORETYPE: 'Nehalem' } });
    try {
      expect(await fork.run(show)).toBe(runPythonProgram(show, { python }));
      expect(await other.run(show)).toBe(runPythonProgram(show, { python, seed: '1', env: { OPENBLAS_CORETYPE: 'Nehalem' } }));
      expect(await other.run(show)).not.toBe(await fork.run(show));
    } finally { await other.close(); }
  });

  it('leaves nothing behind: its process ends, and so do the folders', async () => {
    const other = new PythonFork(python, ['decimal']);
    const [pid, folder] = (await other.run('import os, sys\nprint(os.getppid(), os.path.dirname(sys.argv[0]))')).trim().split(' ');
    expect(existsSync(folder)).toBe(false);
    await other.close();
    expect(() => process.kill(Number(pid), 0)).toThrow();
  });

  it('says why when it cannot start: no such module, no such interpreter', async () => {
    const without = new PythonFork(python, ['no_such_module']), none = new PythonFork(join(tmpdir(), 'no-such-python'), ['json']);
    expect((await failure(without.run('print(1)'))).message).toContain('no_such_module');
    expect((await failure(none.run('print(1)'))).message).toContain('ENOENT');
    await without.close(); await none.close();
  });
});
