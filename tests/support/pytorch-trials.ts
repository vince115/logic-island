/** DL4A §4: what only CI can tell. Each program says what it found; none fails the job. Never merged. */
const HEAD = `import torch, warnings, sys, time, platform
import numpy as np
def attempt(name, f):
    start = time.perf_counter()
    try:
        said = f()
    except BaseException as e:
        said = f"RAISED {type(e).__name__}: {str(e)[:300]}"
    print(f"  {name}: {said}")
    print(f"{name} {time.perf_counter() - start:.2f} s", file=sys.stderr)
`;
const LOADER = (method: string) => `from torch.utils.data import DataLoader, Dataset
import multiprocessing, time, sys, torch

class Readings(Dataset):
    def __init__(self, n):
        self.x = torch.arange(n, dtype=torch.float32)
    def __len__(self):
        return len(self.x)
    def __getitem__(self, i):
        return self.x[i], i

if __name__ == "__main__":
    print("  start method", multiprocessing.get_start_method())
    for workers in [0, 2]:
        start = time.perf_counter()
        loader = DataLoader(Readings(10), batch_size=4, shuffle=True, num_workers=workers, generator=torch.Generator().manual_seed(3)${method ? `, multiprocessing_context=${method === 'guard' ? 'None' : `None if workers == 0 else "${method}"`}` : ''})
        print("  workers", workers, [i.tolist() for x, i in loader])
        print("  again  ", workers, [i.tolist() for x, i in loader])
        print(f"workers {workers} {time.perf_counter() - start:.2f} s", file=sys.stderr)
`;
export const TRIALS: Record<string, string> = {
  'workers, the default way': LOADER(''),
  'workers, fork': LOADER('fork'),
  'workers, spawn': LOADER('spawn'),
  'the data': `${HEAD}from torch.utils.data import DataLoader, TensorDataset, Subset, random_split
data = TensorDataset(torch.arange(10.).reshape(10, 1), torch.arange(10))
attempt("two loaders, one seed", lambda: [[b[1].tolist() for b in DataLoader(data, batch_size=4, shuffle=True, generator=torch.Generator().manual_seed(0))] for _ in range(2)])
attempt("one generator, two passes", lambda: (lambda d: [[b[1].tolist() for b in d] for _ in range(2)])(DataLoader(data, batch_size=4, shuffle=True, generator=torch.Generator().manual_seed(0))))
attempt("global seed only", lambda: (torch.manual_seed(0), [b[1].tolist() for b in DataLoader(data, batch_size=4, shuffle=True)])[1])
attempt("drop_last", lambda: len(DataLoader(data, batch_size=4, drop_last=True)))
parts = random_split(data, [0.8, 0.2], generator=torch.Generator().manual_seed(0))
attempt("random_split", lambda: [list(p.indices) for p in parts])
attempt("overlap", lambda: set(parts[0].indices) & set(parts[1].indices))
def ragged():
    from torch.nn.utils.rnn import pad_sequence
    rows = [torch.tensor([1., 2.]), torch.tensor([3.]), torch.tensor([4., 5., 6.])]
    return [b.tolist() for b in DataLoader(rows, batch_size=2, collate_fn=lambda r: pad_sequence(r, batch_first=True))]
attempt("collate_fn", ragged)
attempt("ragged without it", lambda: next(iter(DataLoader([torch.zeros(2), torch.zeros(1)], batch_size=2))))
attempt("normalise", lambda: torch.std_mean(torch.tensor([1., 2., 3., 4.])))
`,
  'a model': `${HEAD}import io
from torch import nn
class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.hidden = nn.Linear(2, 8)
        self.out = nn.Linear(8, 2)
    def forward(self, x):
        return self.out(torch.relu(self.hidden(x)))
torch.manual_seed(0)
net = Net()
attempt("first weights", lambda: [v.hex() for v in net.hidden.weight.detach().double().ravel().tolist()][:4])
attempt("printed", lambda: str(net).replace(chr(10), " | "))
attempt("parameters", lambda: (sum(p.numel() for p in net.parameters()), [(n, tuple(p.shape)) for n, p in net.named_parameters()]))
g = np.random.default_rng(0)
x = torch.from_numpy(g.normal(size=(60, 2))).float(); t = (x[:, 0] * x[:, 1] > 0).long()
loss_of = nn.CrossEntropyLoss(); opt = torch.optim.SGD(net.parameters(), lr=0.5)
losses = []
for step in range(200):
    loss = loss_of(net(x), t); opt.zero_grad(); loss.backward(); opt.step(); losses.append(loss.item())
attempt("losses", lambda: [losses[k].hex() for k in (0, 1, 10, 199)])
attempt("losses, read", lambda: [f"{losses[k]:.4f}" for k in (0, 1, 10, 199)])
attempt("right", lambda: (net(x).argmax(1) == t).sum().item())
def saved():
    kept = io.BytesIO(); torch.save(net.state_dict(), kept); size = kept.tell(); kept.seek(0)
    other = Net(); said = other.load_state_dict(torch.load(kept))
    return size, str(said), torch.equal(other(x), net(x)), list(net.state_dict())
attempt("state_dict", saved)
def whole():
    kept = io.BytesIO(); torch.save(net, kept); kept.seek(0); return type(torch.load(kept)).__name__
attempt("a whole model", whole)
attempt("wrong shape", lambda: nn.Linear(3, 3).load_state_dict(nn.Linear(2, 3).state_dict()))
attempt("modes", lambda: (net.training, net.eval().training, net.train().training))
attempt("optimizer state", lambda: list(torch.optim.Adam(net.parameters()).state_dict()))
attempt("inference_mode", lambda: torch.inference_mode()(lambda: net(x[:1]).requires_grad)())
`,
  'optimizers': `${HEAD}import math
def slopes(w): return [0.1 * w[0] + 0.02 * w[1], 0.02 * w[0] + 4 * w[1]]
def by_torch(make, n=60, schedule=None):
    w = torch.tensor([8.0, 1.5], dtype=torch.float64, requires_grad=True); opt = make([w]); s = schedule(opt) if schedule else None; path = [w.tolist()]; rates = []
    for _ in range(n):
        opt.zero_grad(); (0.05 * w[0] ** 2 + 0.02 * w[0] * w[1] + 2 * w[1] ** 2).backward(); rates.append(opt.param_groups[0]["lr"]); opt.step(); path.append(w.tolist())
        if s: s.step()
    return path, rates
def by_hand(kind, lr, n=60, decay=0.0, rate=lambda t: 1.0):
    w = [8.0, 1.5]; m = [0.0, 0.0]; v = [0.0, 0.0]; b1 = b2 = 1.0; path = [w[:]]
    for t in range(n):
        g = slopes(w); r = lr * rate(t); b1 *= 0.9; b2 *= 0.999
        for i in range(2):
            if kind == "adamw": w[i] *= 1 - r * decay
            elif decay: g[i] += decay * w[i]
            if kind == "sgd": w[i] -= r * g[i]
            elif kind == "momentum": m[i] = 0.9 * m[i] + g[i]; w[i] -= r * m[i]
            elif kind == "rmsprop": v[i] = 0.99 * v[i] + 0.01 * g[i] ** 2; w[i] -= r * g[i] / (math.sqrt(v[i]) + 1e-8)
            else: m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] ** 2; w[i] -= r * (m[i] / (1 - b1)) / (math.sqrt(v[i] / (1 - b2)) + 1e-8)
        path.append(w[:])
    return path
def apart(a, b): return max(abs(p - q) for x, y in zip(a, b) for p, q in zip(x, y))
O = torch.optim
for kind, make, lr, decay in [("sgd", lambda p: O.SGD(p, lr=0.2), 0.2, 0), ("momentum", lambda p: O.SGD(p, lr=0.1, momentum=0.9), 0.1, 0), ("rmsprop", lambda p: O.RMSprop(p, lr=0.1), 0.1, 0), ("adam", lambda p: O.Adam(p, lr=0.3), 0.3, 0),
                              ("adam", lambda p: O.Adam(p, lr=0.3, weight_decay=0.1), 0.3, 0.1), ("adamw", lambda p: O.AdamW(p, lr=0.3, weight_decay=0.1), 0.3, 0.1), ("sgd", lambda p: O.SGD(p, lr=0.2, weight_decay=0.1), 0.2, 0.1)]:
    attempt(f"{kind} decay {decay}: apart", lambda: f"{apart(by_torch(make)[0], by_hand(kind, lr, decay=decay)):.1e}; end {by_torch(make)[0][-1]}")
L = O.lr_scheduler
attempt("cosine", lambda: [round(r, 12) for r in by_torch(lambda p: O.SGD(p, lr=0.2), 11, lambda o: L.CosineAnnealingLR(o, T_max=10))[1]])
attempt("cosine by hand", lambda: [round(0.2 * (1 + math.cos(math.pi * t / 10)) / 2, 12) for t in range(11)])
attempt("warmup LinearLR", lambda: [round(r, 12) for r in by_torch(lambda p: O.SGD(p, lr=0.2), 8, lambda o: L.LinearLR(o, start_factor=0.2, total_iters=4))[1]])
attempt("SequentialLR", lambda: [round(r, 12) for r in by_torch(lambda p: O.SGD(p, lr=0.2), 12, lambda o: L.SequentialLR(o, [L.LinearLR(o, start_factor=0.25, total_iters=3), L.CosineAnnealingLR(o, T_max=8)], milestones=[3]))[1]])
attempt("LambdaLR", lambda: [round(r, 12) for r in by_torch(lambda p: O.SGD(p, lr=0.2), 8, lambda o: L.LambdaLR(o, lambda t: min(1, (t + 1) / 4)))[1]])
`,
  'norms and dropout': `${HEAD}from torch import nn
x = torch.tensor([[1., 10., 3.], [2., 30., 5.], [4., 20., 4.], [5., 60., 8.]], dtype=torch.float64)
n = x.numpy()
bn = nn.BatchNorm1d(3, dtype=torch.float64); ln = nn.LayerNorm(3, dtype=torch.float64)
attempt("batch norm: apart", lambda: float(np.abs(bn(x).detach().numpy() - (n - n.mean(0)) / np.sqrt(n.var(0) + 1e-5)).max()))
attempt("running mean and variance", lambda: (bn.running_mean.tolist(), (0.1 * n.mean(0)).tolist(), bn.running_var.tolist(), (0.9 + 0.1 * n.var(0, ddof=1)).tolist()))
attempt("layer norm: apart", lambda: float(np.abs(ln(x).detach().numpy() - (n - n.mean(1, keepdims=True)) / np.sqrt(n.var(1, keepdims=True) + 1e-5)).max()))
attempt("eval", lambda: bn.eval()(x)[0].tolist())
attempt("one row in training", lambda: nn.BatchNorm1d(3)(torch.zeros(1, 3)))
torch.manual_seed(0); drop = nn.Dropout(0.5)
attempt("dropout", lambda: (drop(torch.ones(12)).tolist(), drop.eval()(torch.ones(3)).tolist()))
attempt("dropout 0.2", lambda: nn.Dropout(0.2)(torch.ones(10)).tolist())
`,
  'autocast and accumulation': `${HEAD}from torch import nn
torch.manual_seed(0); net = nn.Sequential(nn.Linear(4, 8), nn.ReLU(), nn.Linear(8, 1)); x = torch.ones(2, 4)
def auto():
    with torch.autocast("cpu", dtype=torch.bfloat16):
        y = net(x); loss = nn.functional.mse_loss(y, torch.zeros(2, 1))
    loss.backward()
    return str(y.dtype), str(loss.dtype), str(net[0].weight.grad.dtype), y.float().ravel().tolist()
attempt("bfloat16", auto)
attempt("without", lambda: net(x).ravel().tolist())
attempt("sizes", lambda: (torch.finfo(torch.bfloat16).eps, torch.zeros(1, dtype=torch.bfloat16).element_size()))
`,
  'later lessons': `${HEAD}from torch import nn
torch.manual_seed(0)
image = torch.arange(36.).reshape(1, 1, 6, 6) / 36
conv = nn.Conv2d(1, 2, 3, padding=1); lstm = nn.LSTM(3, 4, batch_first=True); many = nn.MultiheadAttention(8, 2, batch_first=True); block = nn.TransformerEncoderLayer(8, 2, 16, dropout=0.0, batch_first=True)
bits = lambda t: [v.hex() for v in t.detach().double().ravel().tolist()[:3]]
attempt("conv", lambda: (bits(conv(image)), tuple(conv(image).shape)))
attempt("conv backward", lambda: (conv(image).square().sum().backward(), bits(conv.weight.grad))[1])
attempt("lstm", lambda: bits(lstm(torch.ones(1, 5, 3))[0]))
attempt("attention", lambda: (bits(many(torch.ones(1, 3, 8), torch.ones(1, 3, 8), torch.ones(1, 3, 8))[0])))
attempt("encoder layer", lambda: bits(block(torch.ones(1, 3, 8))))
attempt("encoder layer, eval", lambda: bits(block.eval()(torch.ones(1, 3, 8))))
attempt("export", lambda: (lambda p: (type(p).__name__, bits(p.module()(torch.ones(2, 4)))))(torch.export.export(nn.Linear(4, 2), (torch.ones(2, 4),))))
attempt("onnx", lambda: torch.onnx.export(nn.Linear(4, 2), (torch.ones(2, 4),)))
attempt("threads", lambda: (torch.get_num_threads(), platform.machine(), torch.backends.cpu.get_cpu_capability()))
`,
};
