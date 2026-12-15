/** DL10's checks (tests/support/python-checks.ts says what they are). */
export const DL10: Record<string, string> = {
  'DL10 dl10-e-dataset': `picture, right = data.records[0]
assert picture.dtype == np.uint8 and picture.nbytes == 25 and x.dtype == torch.float32
assert torch.equal(x[0], torch.from_numpy(picture.astype(np.float32)))
# Turned upside down an arrow is the same arrow; mirrored it is the other one.
arrow = np.array([[c == "#" for c in row] for row in LEFT])
assert np.array_equal(arrow[::-1], arrow) and not np.array_equal(arrow[:, ::-1], arrow)
# TensorDataset's item i is the pair of the items i.
from torch.utils.data import TensorDataset
pairs = TensorDataset(torch.arange(6).reshape(3, 2), torch.arange(3))
assert [v.tolist() for v in pairs[1]] == [[2, 3], 1]`,
  'DL10 dl10-e-loader': `first, second = [torch.cat([b for (b,) in again]).tolist() for _ in range(2)]
assert sorted(first) == sorted(second) == list(range(10)) and first != second
from torch.utils.data import SequentialSampler
assert loader.num_workers == 0 and isinstance(DataLoader(data).sampler, SequentialSampler)`,
  'DL10 dl10-e-transforms': `x = torch.stack([x for x, _ in Arrows(train, normalize)]).double()
assert abs(x.mean().item()) < 1e-6 and abs(x.std(correction=0).item() - 1) < 1e-6
# What augment gives is the photo or the photo upside down, about as often; the label is never touched.
photo, label = Arrows(train)[0]
seen = [train_data[0] for _ in range(400)]
upside = [torch.equal(v, normalize(photo.flip(1))) for v, _ in seen]
assert all(u or torch.equal(v, plain) for u, (v, _) in zip(upside, seen)) and 140 < sum(upside) < 260
assert all(torch.equal(t, label) for _, t in seen)`,
  'DL10 dl10-e-split': `assert sorted(train.indices + valid.indices) == list(range(12))
# A split of a set with a transform keeps it on both sides, as the text says.
assert train.dataset is data and valid.dataset is data`,
  'DL10 dl10-e-full': `assert len(train) == len(valid) == 200
scores = [train_with(a, b) for a, b in [(None, None), (normalize, normalize), (flipped(1), normalize), (flipped(2), normalize)]]
assert min(scores[1:3]) > 190 and max(scores[0], scores[3]) < 125, scores
# Why the raw pixels do not learn: most hidden neurons are saturated from the start.
torch.manual_seed(0)
layer = nn.Linear(25, 8)
raw = torch.stack([x for x, _ in Arrows(train)]).flatten(1)
with torch.no_grad():
    flat = lambda x: ((1 - torch.tanh(layer(x)) ** 2) < 0.01).float().mean().item()
    assert flat(raw) > 0.8 and flat(normalize(raw)) < 0.2, (flat(raw), flat(normalize(raw)))
assert tuple(nn.Flatten()(torch.zeros(4, 1, 5, 5)).shape) == (4, 25)`,
  'DL10 dl10-e-collate': `batches = list(DataLoader(Speeds(), batch_size=2, collate_fn=pad))
assert [tuple(table.shape) for table, _ in batches] == [(2, 3), (2, 4)]
for (table, lengths), cars in zip(batches, [Speeds.cars[:2], Speeds.cars[2:]]):
    for row, length, car in zip(table.tolist(), lengths.tolist(), cars):
        assert row[:length] == car and not any(row[length:])`,
};
