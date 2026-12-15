"""
Runs many programs without importing the same packages for each of them (tests/support/python-fork.ts;
docs/curriculum/DL0B_PYTORCH_CI.md). Importing PyTorch takes over a second, which is most of what a lesson's program takes.

    python -W error python-fork.py torch[,module...]

It imports the modules and nothing more, then waits. For every line of JSON on its standard input it forks, and the child
runs the script named there as `python script arguments` would: a process of its own, so nothing a program defines, seeds,
opens or changes reaches the next one, with its own standard input, output and error (files) and its own time limit.
What holds for the whole process (the hash seed, the variables PyTorch reads once) is set when this one starts: programs
that need other values need another of these.
"""
import hashlib
import importlib
import json
import os
import runpy
import signal
import sys


def streams(request):
    for fd, (name, flags) in enumerate([("stdin", os.O_RDONLY), ("stdout", os.O_WRONLY | os.O_CREAT | os.O_TRUNC), ("stderr", os.O_WRONLY | os.O_CREAT | os.O_TRUNC)]):
        opened = os.open(request[name], flags, 0o600)
        os.dup2(opened, fd)
        os.close(opened)
    # New objects too: the old ones remember the pipes they were made for. The same settings as PYTHONUTF8 gives.
    sys.stdin = sys.__stdin__ = open(0, encoding="utf-8", errors="surrogateescape", closefd=False)
    sys.stdout = sys.__stdout__ = open(1, "w", encoding="utf-8", errors="surrogateescape", closefd=False)
    sys.stderr = sys.__stderr__ = open(2, "w", encoding="utf-8", errors="backslashreplace", buffering=1, closefd=False)


def other_numbers():
    """
    A Python started by itself draws other random numbers every time, until a program sets a seed. The children of one
    process would all draw the same ones, and a program that forgot its seed would look repeatable: each takes a new
    start from the system, never a fixed one.
    """
    if "random" in sys.modules:
        sys.modules["random"].seed()
    if "torch" in sys.modules:
        sys.modules["torch"].default_generator.seed()
    if "numpy.random" in sys.modules:
        sys.modules["numpy.random"].seed()


def generators():
    """Where each global generator stands, as a digest. One that is not imported yet takes its own start when it is."""
    states = {}
    if "random" in sys.modules:
        states["random"] = sys.modules["random"].getstate()
    if "numpy.random" in sys.modules:
        name, keys, *rest = sys.modules["numpy.random"].get_state()
        states["numpy.random"] = name, keys.tolist(), rest
    if "torch" in sys.modules:
        torch = sys.modules["torch"]
        states["torch"] = torch.initial_seed(), torch.get_rng_state().tolist()
    return {name: hashlib.sha256(repr(state).encode()).hexdigest() for name, state in states.items()}


for module in sys.argv[1].split(","):
    importlib.import_module(module)
# A fork copies only the thread that calls it: what another thread held would stay locked for ever.
if os.path.isdir("/proc/self/task") and len(os.listdir("/proc/self/task")) != 1:
    sys.exit(f"importing {sys.argv[1]} started threads: programs cannot be forked from here")

requests, replies = os.fdopen(os.dup(0), "rb", buffering=0), os.fdopen(os.dup(1), "w", encoding="utf-8")
print(json.dumps({"ready": os.getpid()}), file=replies, flush=True)
while line := requests.readline():
    request = json.loads(line)
    parent = generators()
    child = os.fork()
    if child == 0:
        requests.close()
        replies.close()
        # The default action of SIGALRM ends the process whatever it is doing, inside PyTorch too.
        signal.signal(signal.SIGALRM, signal.SIG_DFL)
        signal.setitimer(signal.ITIMER_REAL, request["timeout"] / 1000)
        streams(request)
        other_numbers()
        # Read again, not assumed: python-fork.ts refuses a run that starts where this process or an earlier program stood.
        with open(request["start"], "w", encoding="utf-8") as start:
            json.dump({"parent": parent, "program": generators()}, start)
        sys.argv = request["arguments"]
        sys.path[0] = os.path.dirname(sys.argv[0])
        break
    _, status = os.waitpid(child, 0)
    code = os.waitstatus_to_exitcode(status)
    print(json.dumps({"pid": child, "status": code, "timedOut": code == -signal.SIGALRM}), file=replies, flush=True)
else:
    sys.exit()
# Only a child comes here. It ends as any Python program does: exit codes, tracebacks and all.
runpy.run_path(sys.argv[0], run_name="__main__")
