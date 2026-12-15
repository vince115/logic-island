/** DL15's checks (tests/support/python-checks.ts says what they are). */
export const DL15: Record<string, string> = {
  'DL15 dl15-e-rnn': `# The loop and nn.RNN agree at any length, and the state stays within tanh's reach.
with torch.no_grad():
    for length in (1, 2, 7, 40):
        x = 4 * torch.rand(length, 2) - 2
        mine, (theirs, last) = read(x), rnn(x[None])
        assert torch.allclose(mine, theirs[0], atol=1e-5) and torch.equal(last[0, 0], theirs[0, -1]) and mine.abs().max() < 1, length`,
  'DL15 dl15-e-fade': `# The page's numbers, and a finite difference of the same thing; every step back takes the plain network's down.
def moved(layer, length, by):
    x = torch.zeros(1, length, 1, dtype=torch.float64)
    x[0, 0, 0] = 1 + by
    with torch.no_grad():
        return layer(x)[0][0, -1, 0].item()
for layer in (rnn, lstm):
    for length in (2, 5, 12):
        by = 1e-5
        assert abs((moved(layer, length, by) - moved(layer, length, -by)) / (2 * by) - slope(layer, length)) < 1e-8, length
assert all(slope(rnn, n + 1) < 0.85 * slope(rnn, n) for n in range(5, 40))
assert all(slope(lstm, n) > 0.1 for n in range(1, 41))`,
  'DL15 dl15-e-gates': `# Other inputs and states; a gate is between 0 and 1; three and four times the plain layer, whatever the sizes.
for _ in range(20):
    x, h, c = 4 * torch.rand(2) - 2, 2 * torch.rand(3) - 1, 4 * torch.rand(3) - 2
    a, b = parts(lstm, 4, x, h)
    i, f, o = torch.sigmoid(a[0] + b[0]), torch.sigmoid(a[1] + b[1]), torch.sigmoid(a[3] + b[3])
    assert 0 < min(i.min(), f.min(), o.min()) and max(i.max(), f.max(), o.max()) < 1
    new_c = f * c + i * torch.tanh(a[2] + b[2])
    _, (their_h, their_c) = lstm(x[None], (h[None], c[None]))
    assert torch.allclose(new_c, their_c[0], atol=1e-5) and torch.allclose(o * torch.tanh(new_c), their_h[0], atol=1e-5)
    a, b = parts(gru, 3, x, h)
    r, z = torch.sigmoid(a[0] + b[0]), torch.sigmoid(a[1] + b[1])
    _, their_h = gru(x[None], h[None])
    assert torch.allclose(z * h + (1 - z) * torch.tanh(a[2] + r * b[2]), their_h[0], atol=1e-5)
count = lambda layer: sum(p.numel() for p in layer.parameters())
for size in [(1, 1), (8, 16), (5, 7)]:
    assert count(nn.GRU(*size)) == 3 * count(nn.RNN(*size)) and count(nn.LSTM(*size)) == 4 * count(nn.RNN(*size))`,
  'DL15 dl15-e-shapes': `# The quiz's case: the sequences taken for steps give a state for every one of the 50.
_, (h, _) = nn.LSTM(8, 16)(torch.zeros(32, 50, 8))
assert h.shape == (1, 50, 16)
some = torch.rand(4, 30, 2)
states, (h, c) = lstm(some)
assert torch.equal(states[:, -1], h[0]) and c.shape == h.shape`,
  'DL15 dl15-e-train': `# In words: both with gates all but perfect, the plain one under eight in ten, as the text says.
assert min(right["GRU"], right["LSTM"]) > 0.98 and 0.4 < right["RNN"] < 0.8, right
x, y = days(2000, np.random.default_rng(9))
assert set(x[:, :, 0].flatten().tolist()) == {-1.0, 1.0} and 0.11 < x[:, :, 1].mean().item() < 0.15
for one, answer in zip(x[:50].tolist(), y[:50].tolist()):
    assert [said for said, order in one if order == 1][-1] == (1 if answer else -1)

# The note under it, whatever the start: with several times the practice the plain network can learn it too; and in
# another task (keep the first of 26 numbers) it can learn where an LSTM whose forget gate starts half open does not,
# until that gate's bias is raised.
def practise(layer, batches, draw, wide=2, lift=0.0, hidden=16, seed=0):
    torch.manual_seed(seed)
    rng = np.random.default_rng(seed)
    model, loss_of = Keeper(layer), nn.CrossEntropyLoss()
    model.layer, model.out = layer(wide, hidden, batch_first=True), nn.Linear(hidden, 2)
    with torch.no_grad():
        if lift:
            model.layer.bias_ih_l0[hidden:2 * hidden] = lift
    optimizer = torch.optim.Adam(model.parameters(), lr=0.02)
    for _ in range(batches):
        x, y = draw(64, rng)
        loss = loss_of(model(x), y)
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
    x, y = draw(1000, rng)
    with torch.inference_mode():
        return (model(x).argmax(1) == y).float().mean().item()
def first(count, rng):
    kind, x = rng.integers(0, 2, count), rng.normal(0, 0.3, (count, 26, 1))
    x[:, 0, 0] = kind * 2 - 1
    return torch.tensor(x, dtype=torch.float32), torch.tensor(kind)
easy = lambda layer, lift, seed: practise(layer, 300, first, 1, lift, 8, seed)
assert any(practise(nn.RNN, 600, days, seed=seed) > 0.95 for seed in range(1, 5))
assert any(easy(nn.RNN, 0.0, seed) > 0.95 for seed in range(6))
assert max(easy(nn.LSTM, 0.0, seed) for seed in range(2)) < 0.8
assert min(easy(nn.LSTM, 3.0, seed) for seed in range(2)) > 0.95`,
  'DL15 dl15-e-seq2seq': `# Eight digits: far from all wrong, and far from eight in ten. The loop's first digit is the one the training form gives.
assert 0.3 < share < 0.75, share
torch.manual_seed(1)
model, x = Reverser(), torch.tensor([[0, 1, 2, 3], [5, 5, 4, 0]])
with torch.inference_mode():
    wrote = model.write(x)
    assert wrote.shape == (2, 4) and torch.equal(model(x, wrote).argmax(2), wrote)`,
};
