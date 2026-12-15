/** DL20's checks (tests/support/python-checks.ts says what they are). */
export const DL20: Record<string, string> = {
  'DL20 dl20-e-cut': `# Every piece is its own days in a row; no training answer reaches the cut, whatever the lengths.
for size, ahead, stride in [(4, 2, 1), (3, 1, 2), (5, 3, 4), (1, 1, 1)]:
    cutting = series.unfold(0, size + ahead, stride)
    assert len(cutting) == (12 - size - ahead) // stride + 1
    assert all(row.tolist() == list(range(i * stride + 1, i * stride + 1 + size + ahead)) for i, row in enumerate(cutting))
assert not set(y[valid].flatten().tolist()) & set(pieces[train].flatten().tolist())
assert set(x[valid].flatten().tolist()) & set(pieces[train].flatten().tolist())`,
  'DL20 dl20-e-random': `# The neighbours are the nearest, and the random split does hold answers that training has seen.
rng = np.random.default_rng(5)
known, asked = torch.tensor(rng.normal(size=(40, 3))), torch.tensor(rng.normal(size=(6, 3)))
answers = torch.arange(40, dtype=torch.float64)
by_hand = [np.mean(sorted(range(40), key=lambda j: ((a - known[j]) ** 2).sum().item())[:5]) for a in asked]
assert np.allclose(nearest(asked, known, answers).numpy(), by_hand)
assert np.allclose(straight(asked, known, known @ torch.tensor([1.0, 2.0, 3.0], dtype=torch.float64) + 4).numpy(), (asked @ torch.tensor([1.0, 2.0, 3.0], dtype=torch.float64) + 4).numpy())
order = np.random.default_rng(0).permutation(460)
seen = {p for i in order[:360] for p in range(i, i + 25)}
assert np.mean([i + 24 in seen for i in order[360:]]) > 0.95
said, came = compare(0.05, nearest)
assert came > 1.3 * said`,
  'DL20 dl20-e-scale': `# Nothing of the future in the two numbers: change it, and they stay.
# Half a guest more a day: the mean of 100 days is 10 days, 5 guests, above that of the first 80, give or take the noise (about 0.05).
other = series.clone()
other[80:] += 1000
assert other[:80].mean() == mean and other[:80].std() == std and abs(series.mean() - mean - 5) < 0.5`,
  'DL20 dl20-e-pack': `# What stands in the padding does not matter once it is packed; the packed steps are the real ones.
noise = padded.clone()
for i, n in enumerate(lengths.tolist()):
    noise[i, n:] = 50.0
_, kept = gru(pack_padded_sequence(noise, lengths, batch_first=True, enforce_sorted=False))
assert same(kept[0]) and len(packed.data) == lengths.sum()
assert all((states[i, n:] == 0).all() for i, n in enumerate(lengths.tolist()) if n < 6)`,
  'DL20 dl20-e-mask': `# The masked mean is the mean of the real places alone, and each row may be read alone.
assert all(torch.allclose(average(x, real)[i], x[i, :n].mean(0), atol=1e-6) for i, n in enumerate(lengths.tolist()))
assert torch.allclose(read(x, ~real)[0], layer(x[:1, :3]).mean(1)[0], atol=1e-5)`,
  'DL20 dl20-e-conv': `# The kernel by hand, and no output of the left-padded layer looks ahead, wherever the change is.
w, c = layer.weight[0, 0], layer.bias[0]
by_hand = torch.stack([(a[0, 0, i:i + 5] * w).sum() + c for i in range(20)])
assert torch.allclose(layer(a)[0, 0], by_hand, atol=1e-5)
for hour in (0, 7, 23):
    b = a.clone()
    b[0, 0, hour] += 1
    moved = (layer(left(a)) - layer(left(b))).abs()[0, 0] > 1e-6
    assert not moved[:hour].any() and moved[hour]
two = nn.Sequential(nn.Conv1d(1, 1, 5), nn.Conv1d(1, 1, 5))
assert two(torch.zeros(1, 1, 9)).shape[2] == 1`,
  'DL20 dl20-e-compare': `# All four well under the simple guesses, none below what no model can foresee, and no validation answer in training.
assert all(0.8 < value < 0.85 * best for value in result.values()), (result, best)
assert simple["上一個小時"] == best and len(valid_y) == 24 * 14 and len(train_y) == cut - SIZE
assert torch.equal(train_y, ((series - mean) / std)[SIZE:cut]) and torch.equal(valid_y, ((series - mean) / std)[cut:])`,
};
