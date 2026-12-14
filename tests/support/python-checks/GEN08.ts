/** GEN08: what its examples must be true of (see ../python-checks.ts). */
export const GEN08: Record<string, string> = {
  'GEN08 gen08-e-loss': `
assert np.allclose(np.linalg.norm(unit(images), axis=1), 1)
right, wrong = loss(images, texts), loss(images, np.roll(texts, 1, axis=0))
assert 0 < right < np.log(3) < wrong
assert np.isclose(loss(np.ones((3, 3)), np.ones((3, 3))), np.log(3))
assert np.isclose(loss(images, texts), loss(texts, images))          # both directions count the same
assert np.isclose(loss(images * 7, texts), right)                    # lengths do not matter
`,
  'GEN08 gen08-e-train': `
def total(a, b):
    s = scale * a @ b.T
    return ((np.logaddexp.reduce(s, axis=1) + np.logaddexp.reduce(s, axis=0)) / 2 - np.diag(s)).mean()
assert np.allclose(np.linalg.norm(images, axis=1), 1) and np.allclose(np.linalg.norm(texts, axis=1), 1)
assert ((images @ texts.T).argmax(axis=1) == np.arange(pairs)).all()
for seed in range(2, 7):                                             # not only for this start
    g = np.random.default_rng(seed)
    a, b = unit(g.normal(size=(pairs, size))), unit(g.normal(size=(pairs, size)))
    before = total(a, b)
    s = scale * a @ b.T
    pull = (softmax(s, 1) + softmax(s, 0)) / 2 - np.eye(pairs)
    h = 1e-6                                                         # pull is the slope of the loss by each score
    for i, j in ((0, 0), (1, 2)):
        up, down = s.copy(), s.copy()
        up[i, j] += h
        down[i, j] -= h
        cost = lambda t: ((np.logaddexp.reduce(t, axis=1) + np.logaddexp.reduce(t, axis=0)) / 2 - np.diag(t)).sum()
        assert np.isclose((cost(up) - cost(down)) / (2 * h), pull[i, j], atol=1e-5)
    for _ in range(50):
        s = scale * a @ b.T
        pull = (softmax(s, 1) + softmax(s, 0)) / 2 - np.eye(pairs)
        a, b = unit(a - 0.1 * pull @ b), unit(b - 0.1 * pull.T @ a)
    assert total(a, b) < before and ((a @ b.T).argmax(axis=1) == np.arange(pairs)).all()
`,
  'GEN08 gen08-e-zero': `
assert cosine.shape == (6, 4) and np.all(np.abs(cosine) <= 1 + 1e-12)
assert np.allclose(shares.sum(axis=1), 1)
assert [labels[i] for i in cosine.argmax(axis=1)] == ["cat", "dog", "bus", "noodles", "bus", "bus"]
assert (cosine.argmax(axis=1) == shares.argmax(axis=1)).all()
assert cosine[5].max() < 0.7 < shares[5].max()                       # sure of itself, and wrong
`,
};
