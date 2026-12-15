/** DL08's checks (tests/support/python-checks.ts says what they are). Small whole numbers and halves are exact, so they are compared exactly. */
export const DL08: Record<string, string> = {
  'DL08 dl08-e-tensor': `assert fixed.shape == raw.shape == (3, 4) and fixed.dtype == torch.float32
# One number for each buoy, whatever the reading.
assert (fixed - raw).tolist() == [[0.5] * 4, [-0.5] * 4, [1.0] * 4]
# The trap the text warns of: with as many readings as buoys, (3,) is taken without a word, along the other axis.
square = raw[:, :3]
wrong, right = square + torch.tensor([0.5, -0.5, 1.0]), square + offset
assert wrong.shape == right.shape == (3, 3) and not torch.equal(wrong, right)
assert (wrong - square).tolist() == [[0.5, -0.5, 1.0]] * 3`,
  'DL08 dl08-e-numpy': `assert shared[0].item() == 99.0 and copied[0].item() == 18.0
assert np.shares_memory(shared.numpy(), readings) and not np.shares_memory(copied.numpy(), readings)
shared[1] = 7.0
assert readings[1] == 7.0
assert torch.tensor([1.0]).dtype == torch.float32 and torch.tensor(np.array([1.0])).dtype == torch.float64
# float32 is right to about 7 digits, float64 to about 16.
assert 1e-9 < abs(torch.tensor(0.1).item() - 0.1) < 1e-8`,
  'DL08 dl08-e-autograd': `assert (w.grad.item(), b.grad.item(), z.grad.item()) == (16.0, 4.0, 4.0)
assert x.grad is None and t.grad is None and not x.requires_grad and loss.requires_grad
# Autograd against a central difference, which is exact for a square up to rounding.
def at(w, b):
    return (w * 4.0 + b - 3.0) ** 2
assert abs((at(1.5 + 1e-4, -1) - at(1.5 - 1e-4, -1)) / 2e-4 - w.grad.item()) < 1e-6
assert abs((at(1.5, -1 + 1e-4) - at(1.5, -1 - 1e-4)) / 2e-4 - b.grad.item()) < 1e-6`,
  'DL08 dl08-e-accumulate': `# The second walk over one graph failed before it added anything new to the first one's.
w.grad = None
loss().backward()
assert w.grad.item() == 16.0
# The two paths of a number that is used twice are added the same way.
a, b = torch.tensor(3.0, requires_grad=True), torch.tensor(2.0, requires_grad=True)
(a * b + a).backward()
assert (a.grad.item(), b.grad.item()) == (3.0, 3.0)`,
  'DL08 dl08-e-robot': `assert all(torch.equal(weight.grad, by_hand[name]) for name, weight in [("W1", W1), ("b1", b1), ("W2", W2), ("b2", b2)])
assert sum(len(weight.ravel()) for weight in [W1, b1, W2, b2]) == 9
# The comparison tells a wrong rule from a right one: no slope of ReLU, the sum for the mean.
with torch.no_grad():
    assert not torch.equal(X.T @ (d2 @ W2.T), W1.grad)
    assert not torch.equal(X.T @ (d1 * len(X)), W1.grad)
# Exercise 2: the third trip.
X3, t3 = torch.tensor([[1.0, 2.0], [3.0, 1.0], [2.0, 1.0]]), torch.tensor([[4.0], [13.0], [8.0]])
for weight in [W1, b1, W2, b2]:
    weight.grad = None
((torch.relu(X3 @ W1 + b1) @ W2 + b2 - t3) ** 2).mean().backward()
found = [W1.grad[0, 0].item(), W1.grad[1, 0].item(), W2.grad[1, 0].item()]
assert all(abs(a - b) < 1e-5 for a, b in zip(found, [-28 / 3, -4 / 3, -20 / 3]))`,
  'DL08 dl08-e-xor': `assert all(weight.dtype == torch.float64 and weight.requires_grad for weight in [W1, b1, W2, b2])
# DL06's own backward, from the same first weights: the same network after the same thousand and one steps.
def by_hand(steps):
    rng = np.random.default_rng(1)
    V1, V2, c1, c2 = rng.uniform(-1, 1, (2, 4)), rng.uniform(-1, 1, (4, 1)), np.zeros((1, 4)), np.zeros((1, 1))
    x, y = X.numpy(), t.numpy()
    for _ in range(steps):
        h = np.tanh(x @ V1 + c1)
        d2 = 1 / (1 + np.exp(-(h @ V2 + c2))) - y
        d1 = (d2 @ V2.T) * (1 - h ** 2)
        V2, c2 = V2 - 0.5 * h.T @ d2 / 4, c2 - 0.5 * d2.mean(axis=0, keepdims=True)
        V1, c1 = V1 - 0.5 * x.T @ d1 / 4, c1 - 0.5 * d1.mean(axis=0, keepdims=True)
    return [V1, c1, V2, c2]
assert all(np.allclose(a.detach().numpy(), b, rtol=0, atol=1e-9) for a, b in zip([W1, b1, W2, b2], by_hand(1001)))
# An update outside no_grad is refused, as the text says, and the weight keeps its value.
kept = W1.detach().numpy().copy()
try:
    W1 -= 0.5 * W1.detach()
    raise SystemExit("an update outside no_grad was let through")
except RuntimeError:
    assert (W1.detach().numpy() == kept).all()`,
};
