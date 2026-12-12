/** ML21's checks (tests/support/python-checks.ts says what they are). */
export const ML21: Record<string, string> = {
  'ML21 ml21-e-smote': `# Each point lies on the line between its two rows, and the second is one of the first's two nearest.
way, gone = rare[b] - rare[a], points - rare[a]
t = (gone * way).sum(1) / (way * way).sum(1)
assert ((0 <= t) & (t < 1)).all() and np.allclose(gone, t[:, None] * way, atol=1e-9)
far = ((rare[:, None] - rare[None]) ** 2).sum(2)
for i, j in zip(a, b):
    assert i != j and (np.delete(far[i], i) < far[i, j] - 1e-9).sum() < 2
# Row 3 has one neighbour in its own group, so its second is across the gap; row 4's points stay in the group or cross too.
assert set(NearestNeighbors(n_neighbors=3).fit(rare).kneighbors(rare)[1][3].tolist()) == {2, 3, 4}`,
  'ML21 ml21-e-weight': `# "balanced" is n / (2 x the rows of the class), written out.
by_hand = out_of_fold(class_weight={False: 600 / (2 * 552), True: 600 / (2 * 48)})
assert np.allclose(by_hand, weighted, atol=0.01)
# The weights move the probabilities up; they hardly change who comes first.
from sklearn.metrics import roc_auc_score
assert abs(roc_auc_score(y, plain) - roc_auc_score(y, weighted)) < 0.01
assert abs(plain.mean() - y.mean()) < 0.02 and weighted.mean() > 2 * y.mean()
recall = lambda p, at: ((p >= at) & y).sum() / 48
assert recall(weighted, 0.5) > recall(plain, 0.5) + 0.3 and abs(recall(plain, 0.08) - recall(weighted, 0.5)) < 0.1`,
  'ML21 ml21-e-leak': `# Oversampled first, the scored leaks have copies of themselves among the training rows: 354 of the 360 (one
# leak's six copies all fell into the same fold).
EX, Ey = early
assert len(Ey) == 720 and Ey.sum() == 360
twins = 0
for a, b in folds.split(EX, Ey):
    known = {tuple(r) for r in EX[a][Ey[a] == 1]}
    twins += sum(tuple(r) in known for r in EX[b][Ey[b] == 1])
assert twins == 354
# Inside the folds nothing is shared, and doubling rows does not change the nearest one.
for a, b in folds.split(X, y):
    assert not {tuple(r) for r in X[a]} & {tuple(r) for r in X[b]}
assert recall(X, y, inside=True) == recall(X, y, inside=False)`,
};
