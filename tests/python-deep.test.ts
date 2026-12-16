import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { examplesOf, partsOf, shapeOfRows, type TrainingExplorer } from '@/lib/ml/learn';
import { drawStack, gradientSizes, layerRuns, type ArchitectureSpec } from '@/lib/ml/architecture';
import { attended, manyHeads, MASKS, type Mask } from '@/lib/ml/attend';
import { blockParameters, blockSteps, ORDERS, type BlockSpec } from '@/lib/ml/block';
import { featureMap, pooled, POOLS, stacked, type Grid } from '@/lib/ml/conv';
import { resumed } from '@/lib/ml/checkpoint';
import { CELL_KINDS, inputSlopes, unrolled, type CellSpec } from '@/lib/ml/recurrent';
import { drawPictureNet, drawPictures, heatOf, HEATS, learned, look, pictureGradient, type PictureNet } from '@/lib/ml/picture-net';
import { afterBatch, atStart, byKept, normalized, type NormWay } from '@/lib/ml/norm';
import { optimize, OPTIMIZERS, type OptimizerSpec } from '@/lib/ml/optimize';
import type { SurfaceSpec } from '@/lib/ml/surface';
import { drawKept, drawNet, droppedGradient, meanGradient, train } from '@/lib/ml/train';
import { mulberry32 } from '@/lib/llm/prng';
import { deep, deepForks, OTHER, python } from './support/deep-python';
import { environmentPrograms, lockedVersions, runPythonProgram } from './support/python-environment';
import { startFaults } from './support/python-fork';
import { runProcess } from './support/run-program';

/*
 * DL-0b (docs/curriculum/DL0B_PYTORCH_CI.md): the deep-learning environment, installed by CI's dl-python job alone, really
 * computes. These programs are this file's own (the lessons' programs are in python-deep-lessons-N.test.ts, in the opposite order in python-deep-order.test.ts): tensors, autograd against central differences,
 * a short training with its output checked word for word, and the mistakes a learner makes, each caught. With CI set and
 * no interpreter everything here fails; on a machine without the environment it is skipped (Not Executed).
 *
 * Numbers: exact where the arithmetic is exact (small integers in float64), a tolerance where it is not, set by what the
 * computation can err by, and invariants (a loss that falls, an accuracy) that hold for five seeds. Printed numbers are
 * rounded to digits far from a rounding boundary, worked out with NumPy (the same float64 arithmetic).
 */
const folder = join(__dirname, '../python/environments/deep');
/** A training of a hundred steps takes well under a second; the first run also waits for torch to be imported. */
const PROGRAM_MS = 30_000;
/** Every program: one thread, deterministic algorithms, as a lesson's program will be told. */
const PRELUDE = 'import torch\ntorch.set_num_threads(1)\ntorch.use_deterministic_algorithms(True)\n';
const { here, other } = deepForks();
const run = (code: string) => here().run(PRELUDE + code);

describe('the installed deep environment', () => {
  deep('is the locked one, and nothing else', async () => {
    expect(python, 'LOGIC_ISLAND_DEEP_PYTHON').toBeTruthy();
    const said = JSON.parse(runProcess(python!, ['-c', 'import importlib.metadata as m, json, platform; print(json.dumps({"python": platform.python_version(), "packages": {d.metadata["Name"].lower(): d.version for d in m.distributions()}}))']).stdout) as { python: string; packages: Record<string, string> };
    const locked = new Map([...lockedVersions(readFileSync(join(folder, 'torch.txt'), 'utf8')), ...lockedVersions(readFileSync(join(folder, 'requirements.txt'), 'utf8'))]);
    // A distribution may write its own name with _ or . where the lock has -; pip treats them as one.
    const named = (name: string) => name.replace(/[-_.]+/g, '-');
    // The venv's own pip is the only thing not in a lock.
    expect(Object.fromEntries(Object.entries(said.packages).map(([name, version]) => [named(name), version] as const).filter(([name]) => name !== 'pip')))
      .toEqual(Object.fromEntries([...locked].map(([name, version]) => [named(name), version])));
    expect(said.python).toBe(readFileSync(join(folder, '.python-version'), 'utf8').trim());
  }, PROGRAM_MS);
  deep('is PyTorch for the processor alone: no CUDA built in, none found', async () => {
    expect(await run('print(torch.__version__, torch.version.cuda, torch.cuda.is_available(), torch.backends.mps.is_available())')).toBe('2.15.0+cpu None False False\n');
  }, PROGRAM_MS);
});

describe('how far a choice a lesson prints is from another', () => {
  deep('DL25 dl25-e-choose: the cost of each of its nine settings, in the log, on both processors', async () => {
    const { code } = environmentPrograms('deep').find(p => p.at === 'DL25 dl25-e-choose')!;
    for (const [where, fork] of [['this processor', here()], ['the other', other()]] as const) {
      const costs = JSON.parse((await fork.run(`${code}\nimport json\nprint(json.dumps({" ".join(map(str, k)): v for k, v in tried.items()}))`)).trimEnd().split('\n').at(-1)!) as Record<string, number>;
      console.log(`dl25-e-choose, ${where}: ${JSON.stringify(costs)}`);
      expect(Object.keys(costs)).toHaveLength(9);
    }
  }, 60_000);
});

describe('tensors', () => {
  deep('broadcast, multiply and reduce exactly as by hand and as NumPy does', async () => {
    expect(await run(`import numpy as np
a = torch.tensor([[1., 2., 3.], [4., 5., 6.]], dtype=torch.float64)
b = torch.tensor([10., 20., 30.], dtype=torch.float64)
s = a + b
assert s.shape == (2, 3) and s.tolist() == [[11., 22., 33.], [14., 25., 36.]]
assert (a @ a.T).tolist() == [[14., 32.], [32., 77.]]
assert a.sum(dim=0).tolist() == [5., 7., 9.] and a.sum(dim=1).tolist() == [6., 15.] and a.mean().item() == 3.5
assert a.reshape(3, 2).tolist() == [[1., 2.], [3., 4.], [5., 6.]] and a.T.shape == (3, 2)
# Small integers in float64: NumPy and PyTorch must agree to the last bit.
x = np.arange(12, dtype=np.float64).reshape(3, 4); y = np.arange(8, dtype=np.float64).reshape(4, 2)
assert np.array_equal((torch.from_numpy(x) @ torch.from_numpy(y)).numpy(), x @ y)
assert np.array_equal((torch.from_numpy(x) * torch.from_numpy(x[0])).numpy(), x * x[0])
try:
    a @ a
except RuntimeError:
    print("shape error caught")
`)).toBe('shape error caught\n');
  }, PROGRAM_MS);
});

/** A small network and its loss; GRADIENT_CHECK compares every parameter's gradient with a central difference. */
const NETWORK = `torch.manual_seed(1)
net = torch.nn.Sequential(torch.nn.Linear(3, 4), torch.nn.Tanh(), torch.nn.Linear(4, 1)).double()
x = torch.randn(5, 3, dtype=torch.float64); y = torch.randn(5, 1, dtype=torch.float64)
loss_of = lambda: ((net(x) - y) ** 2).mean()
`;
/**
 * The central difference errs by about h²·f'''/6 (here below 1e-11) plus the rounding of two losses over 2h (about
 * 1e-16 / 1e-6 = 1e-10): a gradient right to 1e-7 is right, and a wrong one misses by far more.
 */
const GRADIENT_CHECK = `def worst_error():
    h, worst = 1e-6, 0.0
    with torch.no_grad():
        for p in net.parameters():
            assert p.grad is not None, "no gradient: backward() was not called"
            flat, grad = p.view(-1), p.grad.view(-1)
            for i in range(flat.numel()):
                old = flat[i].item()
                flat[i] = old + h; up = loss_of().item()
                flat[i] = old - h; down = loss_of().item()
                flat[i] = old
                worst = max(worst, abs((up - down) / (2 * h) - grad[i].item()))
    return worst
`;

describe('autograd', () => {
  deep('every parameter\'s gradient agrees with a central difference, and a second backward() adds the same again', async () => {
    expect(await run(`${NETWORK}${GRADIENT_CHECK}
net.zero_grad(); loss_of().backward()
assert worst_error() < 1e-7, worst_error()
first = [p.grad.clone() for p in net.parameters()]
loss_of().backward()
# g + g is exact in floating point.
assert all(torch.equal(p.grad, 2 * g) for p, g in zip(net.parameters(), first))
print("gradients agree")
`)).toBe('gradients agree\n');
  }, PROGRAM_MS);
  deep('the check catches a missing zero_grad() and a missing backward()', async () => {
    expect(await run(`${NETWORK}${GRADIENT_CHECK}
net.zero_grad(); loss_of().backward(); loss_of().backward()
print("without zero_grad", "caught" if worst_error() > 1e-3 else "missed")
net.zero_grad(set_to_none=True)
try:
    worst_error()
    print("without backward missed")
except AssertionError:
    print("without backward caught")
`)).toBe('without zero_grad caught\nwithout backward caught\n');
  }, PROGRAM_MS);
});

/**
 * Logistic regression by gradient descent, as a lesson would write it. The data comes from NumPy's seeded Generator and
 * the weights start at zero, so the same float64 arithmetic in NumPy alone gave the expected numbers: each printed digit
 * is at least 0.06 of a unit away from where rounding would change it. A step of 0.5 is under 2/L for these data (L, the
 * largest curvature, is at most 2.5 for seeds 0–4), so the loss falls at every step, by at least 4e-5.
 */
const TRAINING = (seed: number, { shuffle = false, sign = 1 } = {}) => `import numpy as np
torch.manual_seed(${seed})
rng = np.random.default_rng(${seed})
n = 50
a = rng.normal(loc=(-2.0, -2.0), scale=1.0, size=(n, 2)); b = rng.normal(loc=(2.0, 2.0), scale=1.0, size=(n, 2))
x = torch.from_numpy(np.vstack([a, b])); y = torch.cat([torch.zeros(n, dtype=torch.float64), torch.ones(n, dtype=torch.float64)])
${shuffle ? 'y = torch.from_numpy(rng.permutation(y.numpy()))\n' : ''}w = torch.zeros(2, dtype=torch.float64, requires_grad=True)
c = torch.zeros((), dtype=torch.float64, requires_grad=True)
losses = []
for step in range(101):
    loss = torch.nn.functional.binary_cross_entropy_with_logits(x @ w + c, y)
    losses.append(loss.item())
    if step == 100:
        break
    loss.backward()
    with torch.no_grad():
        w -= ${sign} * 0.5 * w.grad; c -= ${sign} * 0.5 * c.grad
        w.grad.zero_(); c.grad.zero_()
right = int(((x @ w + c > 0) == (y == 1)).sum())
`;

describe('a short training', () => {
  deep('prints what the lesson would say, word for word', async () => {
    expect(await run(`${TRAINING(7)}
for step in (0, 10, 100):
    print(f"step {step:3d} loss {losses[step]:.3f}")
print(f"accuracy {right}/100")
print(f"w = [{w[0].item():.2f}, {w[1].item():.2f}], c = {c.item():.2f}")
`)).toBe('step   0 loss 0.693\nstep  10 loss 0.034\nstep 100 loss 0.005\naccuracy 100/100\nw = [1.69, 1.61], c = 0.11\n');
  }, PROGRAM_MS);
  deep.each([0, 1, 2, 3, 4])('from seed %i: the loss falls, every point is classed right, and the same seed gives the same weights', async seed => {
    expect(await run(`${TRAINING(seed)}
assert abs(losses[0] - np.log(2)) < 1e-12, losses[0]
assert all(later <= earlier for earlier, later in zip(losses, losses[1:])), "the loss went up"
assert losses[100] < 0.05 * losses[0], losses[100]
assert right == 100, right
first = (w.detach().clone(), c.detach().clone())
${TRAINING(seed).replace('import numpy as np\n', '')}
assert torch.equal(w, first[0]) and torch.equal(c, first[1])
print("ok")
`)).toBe('ok\n');
  }, PROGRAM_MS);
  deep('catches the mistakes: labels that mean nothing are not learned, and a step the wrong way makes the loss climb', async () => {
    expect(await run(`${TRAINING(0, { shuffle: true })}
print("shuffled", "caught" if right < 75 else f"missed {right}")
${TRAINING(0, { sign: -1 }).replace('import numpy as np\n', '')}
print("wrong sign", "caught" if losses[100] > losses[0] else "missed")
`)).toBe('shuffled caught\nwrong sign caught\n');
  }, PROGRAM_MS);
});

// DL-3: what support/science-programs.ts does for the science lessons. The program runs as the page shows it, without PRELUDE.
/**
 * DL4A section 3: the training the page does, done again by torch from the same first weights, every row at once. The
 * numbers come from the engine as the test runs. A step errs by some 1e-16 and the trial of sixty steps ended 5e-15 off.
 */
describe('the page\'s training', () => {
  const x = curriculum.contents.DL09!.ml!.explorers.find(e => e.id === 'dl09-x-held') as TrainingExplorer, all = examplesOf(curriculum.contents.DL09!.ml!.datasets[0], x), parts = partsOf(all.length, x.held);
  const rows = parts.learned.map(i => all[i]), held = parts.held.map(i => all[i]), start = drawNet(shapeOfRows(['a', 'b'], [8], 'tanh'), 'xavier', 1);
  const t = train(start, rows, 'entropy', { rate: 0.3, batch: rows.length, epochs: 60, seed: 1 }, held);
  const compared = (slip: string) => run(`import json
page = json.loads(${JSON.stringify(JSON.stringify({ start: start.layers.map(l => [l.weights, l.bias]), rows, held, losses: t.losses, heldLosses: t.held }))})
table = lambda part: (torch.tensor([r["x"] for r in part], dtype=torch.float64), torch.tensor([r["t"] for r in part], dtype=torch.float64))
X, y = table(page["rows"]); Xv, yv = table(page["held"])
net = torch.nn.Sequential(torch.nn.Linear(2, 8), torch.nn.Tanh(), torch.nn.Linear(8, 1)).double()
with torch.no_grad():
    for layer, (weights, bias) in zip([net[0], net[2]], page["start"]):
        layer.weight.copy_(torch.tensor(weights, dtype=torch.float64)); layer.bias.copy_(torch.tensor(bias, dtype=torch.float64))
loss_of, sgd = torch.nn.BCEWithLogitsLoss(), torch.optim.SGD(net.parameters(), lr=0.3)
same = lambda a, b: abs(a - b) <= 1e-12 + 1e-12 * max(abs(a), abs(b))
agree = True
for k in range(61):
    loss = loss_of(net(X), y)
    with torch.no_grad():
        agree = agree and same(loss.item(), page["losses"][k]) and same(loss_of(net(Xv), yv).item(), page["heldLosses"][k])
    ${slip}
    loss.backward(); sgd.step()
print("agree" if agree else "differ")
`);
  deep('has the losses torch finds, pass by pass, for the rows it learns from and those kept back', async () => { expect(await compared('sgd.zero_grad()')).toBe('agree\n'); }, PROGRAM_MS);
  deep('is told from a training that forgets to clear its gradients', async () => { expect(await compared('pass')).toBe('differ\n'); }, PROGRAM_MS);
});

/**
 * DL6B section 3, for DL21: momentum and a rate that halves, pass by pass, and going on from a file with all of it or
 * without a part, each against torch doing the same. The rate is worked out from the pass (LambdaLR), as on the page. The
 * file goes through torch.save and torch.load(weights_only=True). StepLR is another matter: the rate it has come to is in
 * the optimizer's state too, so without the schedule's own state it stays low and halves later; DL21 must not say otherwise.
 */
describe('going on from a checkpoint', () => {
  const next = mulberry32(21), table = Array.from({ length: 72 }, () => { const x = [2 * next() - 1, 2 * next() - 1]; return { x, t: [x[0] * x[0] + x[1] * x[1] < 0.5 ? 1 : 0] }; }), learned = table.slice(0, 48), held = table.slice(48);
  const start = drawNet(shapeOfRows(['a', 'b'], [8], 'tanh'), 'xavier', 1), spec = { rate: 0.2, half: 10, momentum: 0.9, batch: 48, epochs: 40, seed: 1 };
  const page = Object.fromEntries(([['all', true, true], ['no optim', false, true], ['no sched', true, false], ['neither', false, false]] as const).map(([name, optim, sched]) => [name, resumed(start, { learned, held }, spec, 15, { optim, sched, rng: true }).again]));
  deep('is torch\'s with everything in the file, and without the optimizer, the schedule or both; and StepLR keeps its rate in the optimizer', async () => {
    expect(new Set(Object.values(page).map(c => JSON.stringify(c))).size).toBe(4);
    expect(await run(`import io, json
page = json.loads(${JSON.stringify(JSON.stringify({ start: start.layers.map(l => [l.weights, l.bias]), learned, held, page }))})
f64 = lambda v: torch.tensor(v, dtype=torch.float64)
table = lambda part: (f64([r["x"] for r in part]), f64([r["t"] for r in part]))
(X, y), (Xv, yv), loss_of = table(page["learned"]), table(page["held"]), torch.nn.BCEWithLogitsLoss()
from torch.optim.lr_scheduler import LambdaLR, StepLR
halving = lambda sgd: LambdaLR(sgd, lambda k: 0.5 ** (k // 10))
def network():
    net = torch.nn.Sequential(torch.nn.Linear(2, 8), torch.nn.Tanh(), torch.nn.Linear(8, 1)).double()
    with torch.no_grad():
        for layer, (weights, bias) in zip([net[0], net[2]], page["start"]):
            layer.weight.copy_(f64(weights)); layer.bias.copy_(f64(bias))
    return net, torch.optim.SGD(net.parameters(), lr=0.2, momentum=0.9)
def held(net):
    with torch.no_grad():
        return loss_of(net(Xv), yv).item()
def go(net, sgd, sched, passes):
    losses, rates = [], []
    for _ in range(passes):
        rates.append(sgd.param_groups[0]["lr"])
        sgd.zero_grad(); loss_of(net(X), y).backward(); sgd.step(); sched.step()
        losses.append(held(net))
    return losses, rates
def resumed(kind, optim, sched):
    net, sgd = network(); plan = kind(sgd); losses = [held(net)]
    losses += go(net, sgd, plan, 15)[0]
    file = io.BytesIO(); torch.save({"model": net.state_dict(), "optim": sgd.state_dict(), "sched": plan.state_dict()}, file); file.seek(0)
    saved = torch.load(file, weights_only=True)
    net, sgd = network(); net.load_state_dict(saved["model"])
    # A schedule writes its first rate into the optimizer when it is made: make both, then load both.
    plan = kind(sgd) if sched else None
    if optim:
        sgd.load_state_dict(saved["optim"])
    if plan is None:
        plan = kind(sgd)
    else:
        plan.load_state_dict(saved["sched"])
        if not optim:
            sgd.param_groups[0]["lr"] = plan.get_last_lr()[0]
    more, rates = go(net, sgd, plan, 25)
    return losses + more, rates
same = lambda a, b: len(a) == len(b) and all(abs(p - q) <= 1e-12 + 1e-12 * max(abs(p), abs(q)) for p, q in zip(a, b))
for name, optim, sched in [("all", True, True), ("no optim", False, True), ("no sched", True, False), ("neither", False, False)]:
    losses, rates = resumed(halving, optim, sched)
    print(name, [k for k in page["page"] if same(losses, page["page"][k])], rates[0], rates[5])
net, sgd = network(); plan = halving(sgd); whole = [held(net)] + go(net, sgd, plan, 40)[0]
print("to the last bit:", resumed(halving, True, True)[0] == whole)
step = lambda sgd: StepLR(sgd, step_size=10, gamma=0.5)
for sched in (True, False):
    rates = resumed(step, True, sched)[1]
    print("StepLR", sched, rates[0], rates[5], rates[10])
net, sgd = network(); plan = halving(sgd); go(net, sgd, plan, 15); file = sgd.state_dict(), plan.state_dict()
net, sgd = network(); sgd.load_state_dict(file[0]); plan = halving(sgd); plan.load_state_dict(file[1])
print("schedule made after the optimizer was loaded:", sgd.param_groups[0]["lr"])
`)).toBe(`all ['all'] 0.1 0.05
no optim ['no optim'] 0.1 0.05
no sched ['no sched'] 0.2 0.2
neither ['neither'] 0.2 0.2
to the last bit: True
StepLR True 0.1 0.05 0.05
StepLR False 0.1 0.1 0.05
schedule made after the optimizer was loaded: 0.2
`);
  }, PROGRAM_MS);
});

/**
 * DL4A section 3, for DL12: a weight decay as torch.optim.SGD adds it, the gradient with given neurons switched off (the
 * masks are the page's: torch draws its own from another generator), and the two normalizations, what batch
 * normalization keeps included. One program for all of it; every line that has a slip must differ.
 */
describe('the page\'s regularization', () => {
  const x = curriculum.contents.DL09!.ml!.explorers.find(e => e.id === 'dl09-x-few') as TrainingExplorer, rows = examplesOf(curriculum.contents.DL09!.ml!.datasets.find(d => d.id === x.dataset)!, x).slice(0, 30), start = drawNet(shapeOfRows(['a', 'b'], [8], 'tanh'), 'xavier', 1);
  const spec = { rate: 0.3, batch: rows.length, epochs: 60, seed: 1 }, next = mulberry32(5), kept = rows.map(() => drawKept(start, 0.4, next)), flat = (g: ReturnType<typeof meanGradient>) => g.weights.flatMap((l, k) => [...l.flat(), ...g.bias[k]]);
  const tables = [0, 1, 2].map(() => Array.from({ length: 5 }, () => Array.from({ length: 3 }, (_, j) => (next() - 0.4) * 10 ** j)));
  const told = { start: start.layers.map(l => [l.weights, l.bias]), data: rows, kept: kept.map(k => k[0]), decayed: train(start, rows, 'entropy', { ...spec, decay: 0.02 }).losses, plain: train(start, rows, 'entropy', spec).losses, frozen: train(start, rows, 'entropy', { ...spec, frozen: 1, decay: 0.02, clip: 0.05 }).losses, dropped: flat(droppedGradient(start, rows, 'entropy', 0.4, kept)), whole: flat(meanGradient(start, rows, 'entropy')),
    tables, ...Object.fromEntries((['columns', 'rows'] as NormWay[]).map(way => [way, normalized(tables[0], way, 1.5, -0.5).out])), keeps: tables.reduce(afterBatch, atStart(3)).flatMap(s => [s.mean, s.variance]), later: byKept(tables[0][0], tables.reduce(afterBatch, atStart(3))) };
  deep('is torch\'s: weight decay, dropout by the same masks, batch norm and layer norm; and each slip is told', async () => {
    expect(await run(`import json
page = json.loads(${JSON.stringify(JSON.stringify(told))})
same = lambda a, b: len(a) == len(b) and all(abs(p - q) <= 1e-12 + 1e-12 * max(abs(p), abs(q)) for p, q in zip(a, b))
f64 = lambda v: torch.tensor(v, dtype=torch.float64)
X, y, loss_of = f64([r["x"] for r in page["data"]]), f64([r["t"] for r in page["data"]]), torch.nn.BCEWithLogitsLoss()
def network():
    net = torch.nn.Sequential(torch.nn.Linear(2, 8), torch.nn.Tanh(), torch.nn.Linear(8, 1)).double()
    with torch.no_grad():
        for layer, (weights, bias) in zip([net[0], net[2]], page["start"]):
            layer.weight.copy_(f64(weights)); layer.bias.copy_(f64(bias))
    return net
net = network()
sgd, losses = torch.optim.SGD(net.parameters(), lr=0.3, weight_decay=0.02), []
for k in range(61):
    loss = loss_of(net(X), y)
    losses.append(loss.item())
    sgd.zero_grad(); loss.backward(); sgd.step()
print("decay", same(losses, page["decayed"]), same(losses, page["plain"]))
# A frozen first layer is neither counted in the length the gradient is cut to nor decayed; each slip does one of the two.
# The cut is written out: clip_grad_norm_ adds 1e-6 to the length, the page does not.
for slip in (None, "counted", "decayed"):
    net, losses = network(), []
    if slip is None:
        net[0].requires_grad_(False)
    sgd = torch.optim.SGD(net.parameters(), lr=0.3, weight_decay=0.02)
    for k in range(61):
        loss = loss_of(net(X), y)
        losses.append(loss.item())
        sgd.zero_grad(); loss.backward()
        if slip == "decayed":
            for p in net[0].parameters():
                p.grad = torch.zeros_like(p)
        learns = [p for p in net.parameters() if p.grad is not None]
        length = sum((p.grad ** 2).sum().item() for p in learns) ** 0.5
        for p in learns:
            p.grad = p.grad * min(1.0, 0.05 / length)
        if slip == "counted":
            for p in net[0].parameters():
                p.grad = None
        sgd.step()
    print("frozen", same(losses, page["frozen"]))
net = network()
mask = f64([[1.0 if k else 0.0 for k in row] for row in page["kept"]])
loss_of(net[2](net[1](net[0](X)) * mask / (1 - 0.4)), y).backward()
gradient = [v for p in net.parameters() for v in p.grad.reshape(-1).tolist()]
print("dropout", same(gradient, page["dropped"]), same(gradient, page["whole"]))
def scaled(layer):
    with torch.no_grad():
        layer.weight.copy_(f64([1.5] * 3)); layer.bias.copy_(f64([-0.5] * 3))
    return layer
rows = f64(page["tables"][0])
for name, layer, other in [("columns", torch.nn.BatchNorm1d(3), "rows"), ("rows", torch.nn.LayerNorm(3), "columns")]:
    out = [v for row in scaled(layer.double())(rows).tolist() for v in row]
    print(name, same(out, sum(page[name], [])), same(out, sum(page[other], [])))
layer = torch.nn.BatchNorm1d(3).double()
for batch in page["tables"]:
    layer(f64(batch))
keeps = [v for pair in zip(layer.running_mean.tolist(), layer.running_var.tolist()) for v in pair]
layer.eval()
print("kept", same(keeps, page["keeps"]), same(layer(rows[:1]).tolist()[0], page["later"]))
`)).toBe('decay True False\nfrozen True\nfrozen False\nfrozen False\ndropout True False\ncolumns True False\nrows True False\nkept True True\n');
  }, PROGRAM_MS);
});

/**
 * DL4A section 3: the page's optimizers and schedules over a long valley, step by step, against torch.optim and
 * torch.optim.lr_scheduler in float64. Near the bottom the numbers go to 0, so the tolerance has an absolute part; the
 * trial's largest difference was 5e-15 in 60 steps. A slip is a wrong formula the comparison has to tell.
 */
describe('the page\'s optimizers', () => {
  const valley: SurfaceSpec = { terms: [{ c: 0.2, i: 2 }, { c: 5, i: 0, j: 2 }], axes: [{ name: 'a', min: -10, max: 10 }, { name: 'b', min: -3, max: 3 }] }, start = [-8, 2], STEPS = 60;
  // One program for every case: to import torch takes longer than all the steps.
  const compared = async (cases: { torch: OptimizerSpec; page: OptimizerSpec }[]) => (await run(`import json
from torch.optim.lr_scheduler import CosineAnnealingLR, LinearLR
cases = json.loads(${JSON.stringify(JSON.stringify(cases.map(c => ({ ...c.torch, path: optimize(valley, start, c.page, STEPS).map(p => p.at) }))))})
make = {"sgd": torch.optim.SGD, "momentum": lambda w, **k: torch.optim.SGD(w, momentum=0.9, **k), "rmsprop": torch.optim.RMSprop, "adam": torch.optim.Adam, "adamw": torch.optim.AdamW}
same = lambda a, b: abs(a - b) <= 1e-12 + 1e-12 * max(abs(a), abs(b))
for o in cases:
    w = torch.tensor(${JSON.stringify(start)}, dtype=torch.float64, requires_grad=True)
    optimizer, plan = make[o["kind"]]([w], lr=o["rate"], weight_decay=o.get("decay", 0)), o.get("schedule", {})
    up, rise, fall = plan.get("warmup", 0), None, None
    if up:
        rise = LinearLR(optimizer, start_factor=1 / up, total_iters=up - 1)
    agree = len(o["path"]) == ${STEPS + 1}
    for t, at in enumerate(o["path"][1:], start=1):
        if plan.get("kind") == "cosine" and t == up + 1:
            fall = CosineAnnealingLR(optimizer, T_max=plan["total"] - up)
        loss = 0.2 * w[0] ** 2 + 5 * w[1] ** 2
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        if fall:
            fall.step()
        elif rise and t < up:
            rise.step()
        agree = agree and all(same(a, b) for a, b in zip(w.tolist(), at))
    print("agree" if agree else "differ")
`)).trimEnd().split('\n');
  const alike = (specs: OptimizerSpec[]) => specs.map(o => ({ torch: o, page: o }));
  deep('are at every step where torch goes: five optimizers, with and without a weight decay, and three schedules', async () => {
    const cases = alike([...OPTIMIZERS.map(kind => ({ kind, rate: 0.1 })), ...OPTIMIZERS.map(kind => ({ kind, rate: 0.05, decay: 0.1 })),
      { kind: 'sgd', rate: 0.1, schedule: { kind: 'warmup', warmup: 10 } }, { kind: 'adam', rate: 0.3, schedule: { kind: 'cosine', warmup: 0, total: STEPS } }, { kind: 'adamw', rate: 0.3, decay: 0.05, schedule: { kind: 'cosine', warmup: 10, total: STEPS } }]);
    expect(await compared(cases)).toEqual(cases.map(() => 'agree'));
  }, PROGRAM_MS);
  deep('are told apart when a formula is another one: L2 for a decoupled decay, a schedule for none, RMSProp for Adam', async () => {
    expect(await compared([{ torch: { kind: 'adamw', rate: 0.05, decay: 0.1 }, page: { kind: 'adam', rate: 0.05, decay: 0.1 } }, { torch: { kind: 'sgd', rate: 0.1 }, page: { kind: 'sgd', rate: 0.1, schedule: { kind: 'warmup', warmup: 2 } } },
      { torch: { kind: 'adam', rate: 0.1 }, page: { kind: 'rmsprop', rate: 0.1 } }])).toEqual(['differ', 'differ', 'differ']);
  }, PROGRAM_MS);
});

describe('the page\'s convolution', () => {
  const next = mulberry32(21), drawn = (rows: number, columns = rows) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => (next() - 0.5) * 6));
  const cases = [1, 2, 3].flatMap(size => [1, 2, 3].flatMap(stride => [0, 1, 2].map(padding => ({ stride, padding, bias: next() - 0.5, g: drawn(7, 5), kernel: drawn(size) }))));
  const SAME = `import torch
import torch.nn.functional as F
def same(page, theirs):
    page = torch.tensor(page, dtype=torch.float64)
    return page.shape == theirs.shape and torch.all((page - theirs).abs() <= 1e-12 + 1e-12 * torch.maximum(page.abs(), theirs.abs())).item()
`;
  const agree = (kernelOf: (k: Grid) => Grid) => run(`${SAME}cases = ${JSON.stringify(cases.map(c => ({ ...c, page: featureMap(c.g, kernelOf(c.kernel), c, c.bias) })))}
one = lambda g: torch.tensor(g, dtype=torch.float64)[None, None]
print(*(same(c["page"], F.conv2d(one(c["g"]), one(c["kernel"]), torch.tensor([c["bias"]], dtype=torch.float64), c["stride"], c["padding"])[0, 0]) for c in cases))
`).then(out => out.trim().split(' '));
  deep('is torch\'s for every size, stride and padding, and a flipped kernel is told', async () => {
    expect(await agree(k => k)).toEqual(cases.map(() => 'True'));
    const flipped = await agree(k => k.map(r => [...r].reverse()).reverse());
    expect(flipped).toEqual(cases.map(c => c.kernel.length === 1 ? 'True' : 'False'));
  }, PROGRAM_MS);
  deep('pools as torch does, and sees as far as torch\'s gradient reaches', async () => {
    const pools = [[2, 2], [2, 1], [3, 2], [3, 3]].flatMap(([size, stride]) => POOLS.map(kind => { const g = drawn(7, 6); return { g, size, stride, kind, page: pooled(g, kind, { size, stride }) }; }));
    const three = { size: 3, stride: 1, padding: 1 }, two = { size: 2, stride: 2, padding: 0 }, stacks = [[three], [three, three], [three, two, three, two], [{ size: 5, stride: 2, padding: 2 }, three, two]].map(layers => ({ layers, page: stacked(48, layers).map(l => [l.side, l.sees]) }));
    expect((await run(`${SAME}for c in ${JSON.stringify(pools)}:
    g = torch.tensor(c["g"], dtype=torch.float64)[None, None]
    print(same(c["page"], (F.max_pool2d if c["kind"] == "max" else F.avg_pool2d)(g, c["size"], c["stride"])[0, 0]))
for c in ${JSON.stringify(stacks)}:
    got = []
    for n in range(1, len(c["layers"]) + 1):
        x = torch.ones(1, 1, 48, 48, dtype=torch.float64, requires_grad=True)
        y = x
        for l in c["layers"][:n]:
            y = F.conv2d(y, torch.ones(1, 1, l["size"], l["size"], dtype=torch.float64), None, l["stride"], l["padding"])
        middle = y.shape[-1] // 2
        y[0, 0, middle, middle].backward()
        got.append([y.shape[-1], int((x.grad[0, 0] != 0).any(0).sum())])
    print(got == c["page"])
`)).trim().split('\n')).toEqual([...pools, ...stacks].map(() => 'True'));
  }, PROGRAM_MS);
  deep('counts the shapes and parameters of torch\'s own layers', async () => {
    const slide = (size: number, stride = 1, padding = 0) => ({ size, stride, padding });
    const spec: ArchitectureSpec = { label: '各種層', input: { channels: 3, side: 32 }, layers: [{ kind: 'conv', name: 'a', out: 8, slide: slide(5, 2, 2) }, { kind: 'conv', name: 'b', out: 6, slide: slide(3, 1, 1), norm: true }, { kind: 'pool', name: 'c', slide: slide(3, 2, 1) },
      { kind: 'residual', name: 'd', out: 6, stride: 1 }, { kind: 'residual', name: 'e', out: 12, stride: 2 }, { kind: 'conv', name: 'f', out: 5, slide: slide(1) }, { kind: 'dense', name: 'g', out: 7 }] };
    const expected = layerRuns(spec).map(r => `${r.to.channels} ${r.to.side} ${r.parameters}`);
    expect((await run(`from torch import nn
class Block(nn.Module):
    def __init__(self, a, b, stride):
        super().__init__()
        self.body = nn.Sequential(nn.Conv2d(a, b, 3, stride, 1, bias=False), nn.BatchNorm2d(b), nn.ReLU(), nn.Conv2d(b, b, 3, 1, 1, bias=False), nn.BatchNorm2d(b))
        self.short = nn.Sequential(nn.Conv2d(a, b, 1, stride, bias=False), nn.BatchNorm2d(b)) if a != b or stride != 1 else nn.Identity()
    def forward(self, x):
        return torch.relu(self.body(x) + self.short(x))
layers = [nn.Conv2d(3, 8, 5, 2, 2), nn.Sequential(nn.Conv2d(8, 6, 3, 1, 1, bias=False), nn.BatchNorm2d(6)), nn.MaxPool2d(3, 2, 1), Block(6, 6, 1), Block(6, 12, 2), nn.Conv2d(12, 5, 1), nn.Sequential(nn.Flatten(), nn.Linear(80, 7))]
x = torch.ones(2, 3, 32, 32)
for layer in layers:
    x = layer(x)
    print(x.shape[1], x.shape[2] if x.dim() == 4 else 1, sum(p.numel() for p in layer.parameters()))
`)).trim().split('\n')).toEqual(expected);
  }, PROGRAM_MS);
  deep('has torch\'s gradient through a deep stack, with shortcuts and without, and a shortcut left out is told', async () => {
    const stacks = [2, 12, 30].flatMap(depth => [false, true].map(shortcut => { const d = drawStack({ depth, width: 8, spread: 0.3, seed: 7 }); return { ...d, shortcut: Number(shortcut), page: gradientSizes(d, shortcut), wrong: gradientSizes(d, !shortcut) }; }));
    expect((await run(`for c in ${JSON.stringify(stacks)}:
    weights = [torch.tensor(w, dtype=torch.float64, requires_grad=True) for w in c["weights"]]
    x = torch.tensor(c["input"], dtype=torch.float64)
    for w in weights:
        x = torch.tanh(w @ x) + (x if c["shortcut"] else 0)
    x.sum().backward()
    sizes = [w.grad.norm().item() for w in weights]
    agree = lambda page: all(abs(a - b) <= 1e-11 * max(a, b) for a, b in zip(page, sizes))
    print(agree(c["page"]), agree(c["wrong"]))
`)).trim().split('\n')).toEqual(stacks.map(() => 'True False'));
  }, PROGRAM_MS);
});

describe('the page\'s picture network', () => {
  // ENG-DL10 (DL6C_INTERPRET_SERVING_ENGINE.md §2.1): the same weights and pictures in float64. The sums are added in another order, so a tolerance; a pass is one batch, so that no order of pictures is asked of torch.
  const pictures = drawPictures({ side: 8, count: 12, noise: 0.1, ink: [0.5, 1], mark: 2, marking: 'plus', seed: 41 }), spec = { passes: 25, batch: 12, rate: 0.05, momentum: 0.9, seed: 1 };
  // Trained a little first: at its start every bias is 0, and a wrong one would not be told.
  const net = learned(drawPictureNet(8, 6, 3), pictures, { ...spec, passes: 8 });
  const page = (n: PictureNet) => ({ scores: pictures.map(p => look(n, p.cells).score), maps: pictures.map(p => look(n, p.cells).maps), heats: HEATS.map(h => pictures.map(p => heatOf(n, p.cells, h))), gradient: pictureGradient(n, pictures), after: learned(n, pictures, spec) });
  const agree = (said: ReturnType<typeof page>) => run(`import torch.nn.functional as F
torch.set_default_dtype(torch.float64)
net, page = ${JSON.stringify(net)}, ${JSON.stringify(said)}
of = lambda v: torch.tensor(v, dtype=torch.float64)
def same(a, b, by=1e-11):
    a = of(a).reshape(b.shape)
    return torch.all((a - b.detach()).abs() <= by + by * b.detach().abs()).item()
x, y = of(${JSON.stringify(pictures.map(p => p.cells))}).reshape(-1, 1, 8, 8), of(${JSON.stringify(pictures.map(p => Number(p.plus)))})
conv, head = torch.nn.Conv2d(1, 6, 3, padding=1), torch.nn.Linear(6, 1)
with torch.no_grad():
    conv.weight[:], conv.bias[:] = of(net["kernels"]).reshape(6, 1, 3, 3), of(net["biases"])
    head.weight[:], head.bias[:] = of(net["weights"])[None], of([net["offset"]])
read = lambda maps: head(maps.mean((2, 3)))[:, 0]
score = lambda x: read(torch.relu(conv(x)))
def slope(x):
    x = x.clone().requires_grad_()
    return torch.autograd.grad(score(x).sum(), x)[0]
maps = torch.relu(conv(x)).detach().requires_grad_()
pull = torch.autograd.grad(read(maps).sum(), maps)[0].mean((2, 3), keepdim=True)
signed = (pull * maps).sum(1)
path = sum(slope(x * (s + 0.5) / 64) for s in range(64)) / 64 * x
def covered(i):
    z, r, c = x.clone(), i // 8, i % 8
    z[:, :, max(r - 1, 0):r + 2, max(c - 1, 0):c + 2] = 0
    return (score(x) - score(z)).detach()
cover = torch.stack([covered(i) for i in range(64)], 1)
print("scores", same(page["scores"], score(x)), same(page["maps"], maps))
print("heats", *(same(a, b) for a, b in zip(page["heats"], [slope(x).abs(), torch.relu(signed), signed, path, cover])))
sgd = torch.optim.SGD([*conv.parameters(), *head.parameters()], lr=0.05, momentum=0.9)
parts = lambda n: [n["kernels"], n["biases"], n["weights"], [n["offset"]]]
for step in range(${spec.passes}):
    sgd.zero_grad()
    F.binary_cross_entropy_with_logits(score(x), y).backward()
    if not step:
        print("gradient", *(same(a, p.grad) for a, p in zip(parts(page["gradient"]), [*conv.parameters(), *head.parameters()])))
    sgd.step()
print("after", *(same(a, p, 1e-9) for a, p in zip(parts(page["after"]), [*conv.parameters(), *head.parameters()])))
`).then(out => out.trim().split('\n'));
  const all = (yes: string) => [`scores ${yes} ${yes}`, `heats ${[1, 2, 3, 4, 5].map(() => yes).join(' ')}`, `gradient ${[1, 2, 3, 4].map(() => yes).join(' ')}`, `after ${[1, 2, 3, 4].map(() => yes).join(' ')}`];
  deep('gives torch\'s scores, maps, gradients and training', async () => { expect(await agree(page(net))).toEqual(all('True')); }, PROGRAM_MS);
  deep('a mirrored kernel and a training without momentum are told', async () => {
    expect(await agree(page({ ...net, kernels: net.kernels.map(k => [...k].reverse()) }))).toEqual(all('False'));
    expect((await agree({ ...page(net), after: learned(net, pictures, { ...spec, momentum: 0 }) })).at(-1)).toBe('after False False False False');
  }, PROGRAM_MS);
});

describe('the page\'s recurrent cells', () => {
  const cases = CELL_KINDS.flatMap(kind => [1, 2, 3].map(seed => {
    const next = mulberry32(60 + seed), mix = () => ({ x: 3 * next() - 1.5, h: 3 * next() - 1.5, b: 2 * next() - 1 });
    const cell: CellSpec = kind === 'rnn' ? { kind, state: mix() } : kind === 'lstm' ? { kind, forget: mix(), input: mix(), candidate: mix(), output: mix() } : { kind, update: mix(), reset: mix(), candidate: mix() };
    return { cell, inputs: Array.from({ length: 12 }, () => 4 * next() - 2) };
  }));
  /** Each with the order torch keeps its parts in: LSTM input, forget, candidate, output; GRU reset, update, candidate. */
  const parts = (c: CellSpec) => c.kind === 'rnn' ? [c.state] : c.kind === 'lstm' ? [c.input, c.forget, c.candidate, c.output] : [c.reset, c.update, c.candidate];
  const agree = (told: (c: CellSpec) => CellSpec) => run(`import torch
from torch import nn
for c in ${JSON.stringify(cases.map(({ cell, inputs }) => ({ kind: cell.kind, parts: parts(told(cell)).map(p => [p.x, p.h, p.b]), inputs, page: unrolled(cell, inputs).map(r => r.h), slopes: inputSlopes(cell, inputs) })))}:
    layer = {"rnn": nn.RNN, "lstm": nn.LSTM, "gru": nn.GRU}[c["kind"]](1, 1, dtype=torch.float64)
    w = torch.tensor(c["parts"], dtype=torch.float64)
    with torch.no_grad():
        layer.weight_ih_l0.copy_(w[:, 0:1]); layer.weight_hh_l0.copy_(w[:, 1:2]); layer.bias_ih_l0.copy_(w[:, 2]); layer.bias_hh_l0.fill_(0)
    x = torch.tensor(c["inputs"], dtype=torch.float64).reshape(-1, 1).requires_grad_()
    out, _ = layer(x)
    out[-1].sum().backward()
    near = lambda page, theirs: all(abs(a - b) <= 1e-12 for a, b in zip(page, theirs.reshape(-1).tolist()))
    print(near(c["page"], out.detach()), near(c["slopes"], x.grad))
`).then(out => out.trim().split('\n'));
  deep('are torch\'s, and so are the slopes through time; a GRU with its update and reset gates exchanged is told', async () => {
    expect(await agree(c => c)).toEqual(cases.map(() => 'True True'));
    expect(await agree(c => c.kind === 'gru' ? { ...c, update: c.reset, reset: c.update } : c)).toEqual(cases.map(c => c.cell.kind === 'gru' ? 'False False' : 'True True'));
  }, PROGRAM_MS);
});

describe('the page\'s attention', () => {
  deep('is torch\'s under every mask, with one head and with two; a forgotten ÷ √d is told', async () => {
    const next = mulberry32(77), drawn = (rows: number, columns: number) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => 3 * next() - 1.5));
    const cases = MASKS.flatMap(mask => [1, 2, 3].map(() => {
      const tokens = drawn(5, 4), heads = [0, 1].map(() => ({ query: drawn(4, 2), key: drawn(4, 2), value: drawn(4, 2) })), out = drawn(4, 4), [first] = heads, one = attended(tokens, first, mask, 3);
      return { mask, tokens, heads, out, seen: one.looks.map(l => l.seen.map(Number)), one: one.looks.map(l => l.output), two: manyHeads(tokens, heads, mask, 3, out).output, shares: one.looks.map(l => l.weights) };
    }));
    expect((await run(`import math
import torch
from torch import nn
import torch.nn.functional as F
t = lambda v: torch.tensor(v, dtype=torch.float64)
near = lambda page, theirs: bool((t(page) - theirs.detach()).abs().max() <= 1e-12)
for c in ${JSON.stringify(cases)}:
    x, h, seen = t(c["tokens"]), c["heads"], torch.tensor(c["seen"]) == 1
    q, k, v = (x @ t(h[0][n]) for n in ("query", "key", "value"))
    many = nn.MultiheadAttention(4, 2, bias=False, batch_first=True, dtype=torch.float64)
    with torch.no_grad():
        many.in_proj_weight.copy_(torch.cat([torch.cat([t(one[n]) for one in h], 1).T for n in ("query", "key", "value")]))
        many.out_proj.weight.copy_(t(c["out"]).T)
    # Here True is where a token may look; in nn.MultiheadAttention it is where it may not.
    y, shares = many(x[None], x[None], x[None], attn_mask=~seen, average_attn_weights=False)
    print(near(c["one"], F.scaled_dot_product_attention(q, k, v, attn_mask=seen)), near(c["two"], y[0]), near(c["shares"], shares[0, 0]), near(c["one"], F.scaled_dot_product_attention(q * math.sqrt(2), k, v, attn_mask=seen)))
`)).trim().split('\n')).toEqual(cases.map(() => 'True True True False'));
  }, PROGRAM_MS);
});

describe('the page\'s Transformer block', () => {
  deep('is torch\'s encoder layer and decoder layer, the norm first or last, under every mask, with as many parameters; the orders exchanged and a shortcut left out are told', async () => {
    const next = mulberry32(88), drawn = (rows: number, columns: number) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => 3 * next() - 1.5)), heads = () => ({ heads: [0, 1].map(() => ({ query: drawn(4, 2), key: drawn(4, 2), value: drawn(4, 2) })), out: drawn(4, 4) });
    const cases = [false, true].flatMap(decoder => ORDERS.flatMap(order => (decoder ? ['none', 'causal'] : MASKS).map(mask => {
      const tokens = drawn(5, 4), spec: BlockSpec = { self: heads(), up: drawn(4, 6), down: drawn(6, 4), ...decoder ? { cross: { ...heads(), memory: drawn(3, 4) } } : {} };
      const out = (by: typeof order, shortcut = true) => blockSteps(tokens, spec, { order: by, mask: mask as Mask, real: 3, shortcut }).at(-1)!.output;
      return { decoder: Number(decoder), pre: Number(order === 'pre'), mask, tokens, ...spec, page: out(order), wrong: out(order === 'pre' ? 'post' : 'pre'), cut: out(order, false), count: blockParameters(4, 6, decoder) };
    })));
    expect((await run(`import torch
from torch import nn
t = lambda v: torch.tensor(v, dtype=torch.float64)
near = lambda page, theirs: bool((t(page) - theirs.detach()).abs().max() <= 1e-11)
def fill(layer, spec):
    layer.in_proj_weight.copy_(torch.cat([torch.cat([t(one[n]) for one in spec["heads"]], 1).T for n in ("query", "key", "value")]))
    layer.out_proj.weight.copy_(t(spec["out"]).T)
for c in ${JSON.stringify(cases)}:
    # Both settings are written out, though they are torch's own when nothing is said.
    kind = nn.TransformerDecoderLayer if c["decoder"] else nn.TransformerEncoderLayer
    block = kind(4, 2, 6, dropout=0.0, activation="relu", layer_norm_eps=1e-5, batch_first=True, norm_first=c["pre"] == 1, dtype=torch.float64)
    with torch.no_grad():
        for name, p in block.named_parameters():
            if name.endswith("bias"):
                p.zero_()
        fill(block.self_attn, c["self"])
        if c["decoder"]:
            fill(block.multihead_attn, c["cross"])
        block.linear1.weight.copy_(t(c["up"]).T)
        block.linear2.weight.copy_(t(c["down"]).T)
    x = t(c["tokens"])[None]
    # Here True is where a token may not look.
    later = torch.ones(5, 5, dtype=torch.bool).triu(1) if c["mask"] == "causal" else None
    padding = torch.tensor([[False] * 3 + [True] * 2]) if c["mask"] == "padding" else None
    y = block(x, t(c["cross"]["memory"])[None], tgt_mask=later) if c["decoder"] else block(x, src_mask=later, src_key_padding_mask=padding)
    print(near(c["page"], y[0]), near(c["wrong"], y[0]), near(c["cut"], y[0]), sum(p.numel() for p in block.parameters()) == c["count"])
`)).trim().split('\n')).toEqual(cases.map(() => 'True False False True'));
  }, PROGRAM_MS);
});

describe('the forks the lessons\' programs run in', () => {
  const programs = environmentPrograms('deep');
  // The interpreter they are forked from has imported torch and done nothing with it: no number drawn, no thread started, no mode set.
  deep('start from the state torch has when it has just been imported', async () => {
    const state = 'import torch\nprint(torch.get_num_threads(), torch.are_deterministic_algorithms_enabled(), torch.is_grad_enabled(), torch.get_default_dtype())\ntorch.manual_seed(0)\nprint(torch.initial_seed(), torch.get_rng_state().sum().item(), torch.rand(3).tolist())';
    expect(await here().run(state)).toBe(runPythonProgram(state, { python: python! }));
    expect(await other().run(state)).toBe(runPythonProgram(state, { python: python!, ...OTHER }));
  }, 60_000);
  // Without a seed torch and NumPy start from another one in every Python, and so must every fork: a program that forgot its seed may not look repeatable.
  deep.each([['torch', 'import torch\nprint(torch.rand(3).tolist())'], ['NumPy', 'import numpy as np\nprint(np.random.rand(3).tolist())']])('draw other numbers every time when they set no seed: %s', async (_, unseeded) => {
    const alone = () => runPythonProgram(unseeded, { python: python! }), ran = [alone(), alone()];
    for (const fork of [here, other]) for (let i = 0; i < 2; i++) ran.push(await fork().run(unseeded));
    expect(new Set(ran).size).toBe(ran.length);
  }, 60_000);
  // Not by what they print: the states themselves, read before the program's first line, and again by the program.
  deep('take a new start for all three generators before the program runs: not the interpreter\'s, not an earlier program\'s', async () => {
    const look = `import hashlib, random, numpy as np, torch
name, keys, *rest = np.random.get_state()
for state in (random.getstate(), (name, keys.tolist(), rest), (torch.initial_seed(), torch.get_rng_state().tolist())):
    print(hashlib.sha256(repr(state).encode()).hexdigest())
`, use = 'import random, numpy as np, torch\nrandom.seed(5); np.random.seed(5); torch.manual_seed(5)\nrandom.random(); np.random.rand(9); torch.rand(9)\n';
    for (const fork of [here, other]) {
      const { starts } = fork(), from = starts.length, seen = [await fork().run(look), (await fork().run(use), await fork().run(look))];
      const [first, seeded, next] = starts.slice(from);
      for (const [i, s] of [first, next].entries()) {
        const [python_, numpy, torch] = seen[i].trimEnd().split('\n');
        // NumPy's generator may not be imported yet: then it takes its start inside the program.
        expect([s.program.random, s.program['numpy.random'] ?? numpy, s.program.torch]).toEqual([python_, numpy, torch]);
      }
      expect(new Set([first, seeded, next].flatMap(s => [s.program.torch, s.program.random])).size).toBe(6);
      // The interpreter itself never moves, whatever its programs draw.
      expect(new Set(starts.map(s => JSON.stringify(s.parent))).size).toBe(1);
      for (const [k, s] of starts.entries()) expect(startFaults(s, starts.slice(0, k))).toEqual([]);
    }
  }, 60_000);
  // At the very start of a seed of its own. The positions are those of a Python that has just started (measured: NumPy's is
  // 624 only after a seed that was given, 623 after one it took itself); one number drawn moves either of them.
  deep('start where nothing has been drawn, as a Python that has just started, after a program that set seeds and drew', async () => {
    const digests = 'print(*(hashlib.sha256(repr(s).encode()).hexdigest() for s in (random.getstate(), [np.random.get_state()[1].tolist(), np.random.get_state()[2]], torch.get_rng_state().tolist())))\n', imports = 'import hashlib, random, numpy as np, torch\n';
    const look = `${imports}print(torch.equal(torch.get_rng_state(), torch.Generator().manual_seed(torch.initial_seed()).get_state()), np.random.get_state()[2], random.getstate()[1][-1])
print(torch.initial_seed())\n${digests}`;
    const use = (seed: number) => `${imports}random.seed(${seed}); np.random.seed(${seed}); torch.manual_seed(${seed})\n${digests}random.random(); np.random.rand(); torch.rand(1)\n${look.slice(imports.length)}`;
    expect(runPythonProgram(look, { python: python! }).split('\n')[0]).toBe('True 623 624');
    for (const fork of [here, other]) {
      const before = [await fork().run(use(5)), await fork().run(use(6))].map(o => o.trimEnd().split('\n'));
      // The same look tells a generator that has drawn.
      for (const [, drawn] of before) expect(drawn).toBe('False 2 2');
      const [fresh, seed, digest] = (await fork().run(look)).split('\n');
      expect(fresh).toBe('True 623 624'); expect(['5', '6']).not.toContain(seed);
      const left = before.flatMap(([start, , , end]) => [...start.split(' '), ...end.split(' ')]);
      for (const d of digest.split(' ')) expect(left).not.toContain(d);
    }
  }, 60_000);
  const SETTINGS = `import decimal, random, numpy as np, torch
print(torch.get_default_dtype(), torch.get_num_threads(), torch.are_deterministic_algorithms_enabled(), torch.is_grad_enabled(), torch.is_inference_mode_enabled(), torch.is_anomaly_enabled(), hasattr(torch, "left"))
print(np.geterr(), np.get_printoptions()["precision"], decimal.getcontext().prec, torch.nn.Linear(1, 1).training)
`;
  deep('read the settings a program started by itself reads, whatever the one before changed or drew', async () => {
    const alone = runPythonProgram(SETTINGS, { python: python! });
    expect(await here().run(SETTINGS)).toBe(alone);
    const changed = await here().run(`import decimal, random, numpy as np, torch
random.seed(5); np.random.seed(5); torch.manual_seed(5)
random.random(); np.random.rand(9); torch.rand(9)
torch.set_default_dtype(torch.float64); torch.set_num_threads(2); torch.use_deterministic_algorithms(True); torch.set_grad_enabled(False); torch.set_anomaly_enabled(True)
np.seterr(all="raise"); np.set_printoptions(precision=2); decimal.getcontext().prec = 5; torch.left = 1
${SETTINGS}`);
    for (const [i, line] of changed.trimEnd().split('\n').entries()) expect(line).not.toBe(alone.split('\n')[i]);
    expect(await here().run(SETTINGS)).toBe(alone);
    expect(await other().run(SETTINGS)).toBe(runPythonProgram(SETTINGS, { python: python!, ...OTHER }));
  }, 60_000);
  deep('print the same from the same seeds: in this order, in the opposite one, after one that sets none, and started by themselves', async () => {
    const seeded = [1, 2, 3].map(seed => `import random, numpy as np, torch
random.seed(${seed}); np.random.seed(${seed}); torch.manual_seed(${seed})
print([random.random() for _ in range(3)], random.sample(range(9), 9))
print(np.random.rand(3).tolist(), np.random.permutation(9).tolist())
print(torch.rand(3).tolist(), torch.randperm(9).tolist(), torch.initial_seed())
`), none = 'import random, numpy as np, torch\nrandom.random(); np.random.rand(9); torch.rand(9)\n';
    const alone = seeded.map(code => runPythonProgram(code, { python: python! }));
    expect(new Set(alone).size).toBe(3);
    const inOrder = [], opposite = [];
    for (const code of seeded) inOrder.push(await here().run(code));
    for (const code of [...seeded].reverse()) { await here().run(none); opposite.unshift(await here().run(code)); }
    expect(inOrder).toEqual(alone); expect(opposite).toEqual(alone);
  }, 60_000);
  deep('leave no model, optimizer or name of theirs for the next', async () => {
    const look = `import gc, sys, torch
count = lambda kind: sum(issubclass(type(o), kind) for o in gc.get_objects())
print([n for n in ("model", "optimizer", "best", "evaluate") if n in globals()], count(torch.nn.Module), count(torch.optim.Optimizer), count(torch.Tensor), len(sys.modules))
`, before = await here().run(look), { code } = programs.find(p => p.at === 'DL09 dl09-e-full')!;
    const during = await here().run(`${code}\n${look}`.replace('print([n for', 'print("seen", [n for'));
    const [, names, ...counts] = /seen (\[.*\]) (\d+) (\d+)/.exec(during)!, [, none, ...fresh] = /^(\[.*\]) (\d+) (\d+)/.exec(before)!;
    expect([names, none]).toEqual(["['model', 'optimizer', 'best', 'evaluate']", '[]']);
    for (const [i, n] of counts.entries()) expect(Number(n)).toBeGreaterThan(Number(fresh[i]));
    expect(await here().run(look)).toBe(before);
  }, 60_000);
  // The fork may save time and nothing else. This one trains, draws its batches at random and prints three decimals.
  deep('print the same when they are started by themselves, as a learner starts them', async () => {
    const { code } = programs.find(p => p.at === 'DL09 dl09-e-full')!;
    expect(await here().run(code)).toBe(runPythonProgram(code, { python: python! }));
    expect(await other().run(code)).toBe(runPythonProgram(code, { python: python!, ...OTHER }));
  }, 60_000);
});
