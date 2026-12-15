/** DL12's checks (tests/support/python-checks.ts says what they are). */
export const DL12: Record<string, string> = {
  'DL12 dl12-e-decay': `# A step shrinks a weight by rate * lambda of itself, whatever the pull of the data: for SGD the two ways are one.
layer = nn.Linear(3, 2)
before, pull = layer.weight.detach().clone(), torch.rand(2, 3)
layer.weight.grad, layer.bias.grad = pull.clone(), torch.zeros(2)
torch.optim.SGD(layer.parameters(), lr=0.5, weight_decay=0.1).step()
assert torch.allclose(layer.weight, before * (1 - 0.05) - 0.5 * pull, rtol=0, atol=1e-6)
# With a zero gradient AdamW shrinks the same way.
layer = nn.Linear(3, 2)
before = layer.weight.detach().clone()
layer.weight.grad, layer.bias.grad = torch.zeros(2, 3), torch.zeros(2)
torch.optim.AdamW(layer.parameters(), lr=0.5, weight_decay=0.1).step()
assert torch.allclose(layer.weight, before * (1 - 0.05), rtol=0, atol=1e-6)`,
  'DL12 dl12-e-drop': `# 0.02 and 0.03 are five and six standard deviations: other seeds stay inside too.
for seed in range(1, 6):
    torch.manual_seed(seed)
    layer.train()
    out = layer(x)
    assert abs((out == 0).float().mean().item() - 0.2) < 0.02 and abs(out.mean().item() - 1) < 0.03, seed
# no_grad does not switch it off, and eval does.
with torch.no_grad():
    assert not torch.equal(layer(x), x)
layer.eval()
assert layer(x).min() == 1 and nn.Dropout().p == 0.5`,
  'DL12 dl12-e-stop': `assert full[0] == 2000 and kept[0] < 400 and kept[1] > 10 * full[1] and kept[2] < 0.5 * full[2], (full, kept)
# state_dict gives the weights themselves: without a copy the best is lost, as the text says.
model = nn.Linear(2, 1)
here, copied = model.state_dict(), copy.deepcopy(model.state_dict())
with torch.no_grad():
    model.weight += 1
assert torch.equal(here["weight"], model.weight) and not torch.equal(copied["weight"], model.weight)`,
  'DL12 dl12-e-norm': `# The scale and the shift are learned, and start at 1 and 0: at first they change nothing.
for norm in (batch, layer):
    assert [tuple(p.shape) for p in norm.parameters()] == [(3,), (3,)]
    assert torch.equal(norm.weight, torch.ones(3)) and torch.equal(norm.bias, torch.zeros(3))
# The slope goes through the mean and the variance: every output moves with the sum, whose normalized value stays 0.
y = x.clone().requires_grad_()
nn.BatchNorm1d(3)(y).sum().backward()
assert y.grad.abs().max() < 1e-4
# Along the wrong axis, or divided by n - 1, it is not what PyTorch gives.
assert not torch.allclose(batch(x), by_hand(x, 1), atol=1e-2)
assert not torch.allclose(batch(x), (x - x.mean(0)) / x.std(0), atol=1e-2)
# Layer normalization is the same in both modes and takes a single row.
before = layer(x)
layer.eval()
assert torch.equal(layer(x), before) and torch.allclose(layer(x[:1]), before[:1], atol=1e-6)`,
  'DL12 dl12-e-modes': `# What is kept after k batches: 0.9 ** k of the start, the rest of the batch, whose variance is divided by n - 1.
left = 0.9 ** 50
mean, variance = x.mean(0) * (1 - left), x.var(0) * (1 - left) + left
assert torch.allclose(batch.running_mean, mean, rtol=1e-4) and torch.allclose(batch.running_var, variance, rtol=1e-4)
assert torch.allclose(batch(one), (one - mean) / (variance + 1e-5) ** 0.5, rtol=1e-3)
assert isinstance(batch, nn.Module) and batch.momentum == 0.1 and batch.eps == 1e-5`,
  'DL12 dl12-e-augment': `assert plain[0] == 1 and plain[1] < 0.6 and 0.7 < more[0] < 1 and more[1] > 0.72, (plain, more)
# A shift keeps every photo's own numbers and never touches its label; a shape one cell off the middle is not cut.
moved = shifted(x)
assert moved.shape == x.shape and torch.equal(moved.flatten(1).sort().values, x.flatten(1).sort().values) and not torch.equal(moved, x)
assert set(torch.randint(-1, 2, (1000,)).tolist()) == {-1, 0, 1}`,
};
