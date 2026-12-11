/** ML12's checks (tests/support/python-checks.ts says what they are). */
export const ML12: Record<string, string> = {
  'ML12 ml12-e-vote': `from math import comb
def exact(n, p):
    return sum(comb(n, k) * p ** k * (1 - p) ** (n - k) for k in range(n // 2 + 1, n + 1))
assert np.isclose(total, 0.784) and np.isclose(total, exact(3, 0.7))
assert np.allclose([exact(5, 0.7), exact(11, 0.7), exact(51, 0.7)], [0.837, 0.922, 0.999], atol=5e-4)
# The warning (worse than a guess) and the quiz (80% each).
assert np.isclose(exact(3, 0.4), 0.352) and np.isclose(exact(3, 0.8), 0.896)
# Own minds: more voters are better, and near the exact chance. Copies: stuck; all copies: one voter.
own, some, every = [[majority(n, copying) for n in (1, 11, 51)] for copying in (0, 0.3, 1)]
assert np.allclose(own, [0.7, exact(11, 0.7), exact(51, 0.7)], atol=0.015)
assert some[0] < some[1] < some[2] < 0.85 and np.allclose(every, 0.7, atol=0.015)
# Each voter alone is right 70% of the time, copying or not.
right = rng.random((20000, 5)) < 0.7
copied = np.where(rng.random((20000, 5)) < 0.3, right[:, [0]], right)
assert np.allclose(copied.mean(axis=0), 0.7, atol=0.02)
# The mean of 4 guesses wavers half as much as one, of 25 a fifth; the four guesses of the text.
for n, share in ((4, 0.5), (25, 0.2)):
    guesses = rng.normal(20, 4, (20000, n))
    assert np.isclose(guesses.mean(axis=1).std() / 4, share, atol=0.01)
assert np.mean([23, 18, 21, 18]) == 20`,
  'ML12 ml12-e-bootstrap': `assert drawn.shape == (10,) and times.sum() == 10
assert times.tolist() == [sum(drawn == r) for r in range(10)]
assert times[9] == 4 and np.flatnonzero(times == 0).tolist() == [1, 2, 3]
# Settles near 37%, and the samples agree with the calculation.
assert [0.25, 0.328, 0.349, 0.366, 0.368] == [round((1 - 1 / n) ** n, 3) for n in (2, 5, 10, 100, 1000)]
assert np.isclose(np.mean(left), (1 - 1 / n) ** n, atol=0.005)
# Without replacement no row is left out.
assert len(np.unique(rng.permutation(n))) == len(np.unique(rng.choice(n, n, replace=False))) == n`,
  'ML12 ml12-e-bagging': `assert X.shape == (120, 5) and X_test.shape == (1000, 5) and len(alone) == 50
assert votes.min() >= 0 and votes.max() <= 50
many = ((votes > 25) == y_test).mean()
# The vote is better than the single trees, the best of them and the tree on every row.
assert many > max(alone) and many > one.score(X_test, y_test) + 0.02
assert 0.70 < min(alone) and np.isclose(max(alone), 0.815)
# The quick way says the same within a little.
from sklearn.ensemble import BaggingClassifier
library = BaggingClassifier(n_estimators=50, random_state=0).fit(X, y)
assert abs(library.score(X_test, y_test) - many) < 0.03
# Drawn without putting back, every tree knows every row: hardly any two differ.
same = [DecisionTreeClassifier(random_state=0).fit(X[r], y[r]).predict(X_test) for r in (rng.permutation(120) for _ in range(5))]
different = [DecisionTreeClassifier(random_state=0).fit(X[r], y[r]).predict(X_test) for r in (rng.integers(0, 120, 120) for _ in range(5))]
def alike(list_):
    return np.mean([(a == b).mean() for i, a in enumerate(list_) for b in list_[:i]])
assert alike(same) > 0.93 and alike(different) < 0.85`,
  'ML12 ml12-e-forest': `assert X_train.shape == X_test.shape == (200, 25) and set(scores) == {1, 2, 5, 12, 25}
# Neither the fewest features nor all of them; the square root, which is also the default.
assert best == 5 == int(25 ** 0.5) and scores[5] > scores[1] + 0.03 and scores[5] > scores[25] + 0.02
assert RandomForestClassifier().get_params()["max_features"] == "sqrt"
assert abs(model.oob_score_ - model.score(X_test, y_test)) <= 0.0101
assert model.score(X_train, y_train) == 1
out = [build(best, t).oob_score_ for t in (50, 100, 200, 400)]
# Too few trees: the score has not settled yet; from 200 on, one row apart.
assert out[0] == out[1] < out[2] - 0.03 and abs(out[3] - out[2]) <= 0.0051
# The 20 readings that have nothing to do with it.
importance = model.feature_importances_
assert np.isclose(importance.sum(), 1) and 0.45 < importance[5:].sum() < 0.46
# No out-of-bag rows: no bootstrap, every feature, and 100 trees say almost the same (the quiz).
copies = RandomForestClassifier(n_estimators=100, bootstrap=False, max_features=None, random_state=0).fit(X_train, y_train)
said_by = np.array([t.predict(X_test) for t in copies.estimators_])
share = said_by.mean(axis=0)
assert np.maximum(share, 1 - share).mean() > 0.9 and len({t.tree_.feature[0] for t in copies.estimators_}) == 1`,
  'ML12 ml12-e-steady': `rights = {name: (np.array(a) == y_test).mean(axis=1) for name, a in said.items()}
assert all(len(r) == 12 for r in rights.values())
# The worst forest beats the best tree, and forests waver less.
assert rights["forest"].min() > rights["one tree"].max()
assert rights["forest"].std() < 0.7 * rights["one tree"].std()
assert agree > 0.55`,
  'ML12 ml12-e-limits': `def scores(depth):
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X, y)
    forest = RandomForestClassifier(100, max_depth=depth, random_state=0).fit(X, y)
    return tree.score(X_test, y_test), forest.score(X_test, y_test)
(tree1, forest1), (tree4, forest4), (deep, deep_forest) = scores(1), scores(4), scores(None)
# One question: voting does not help. Four: the tree is as good. No limit: the forest saves it.
assert tree1 < 0.55 and forest1 < 0.65
assert abs(tree4 - forest4) < 0.01 and tree4 > 0.85
assert deep < tree4 - 0.05 and deep_forest > deep + 0.04
# About 90% at best: the rule itself.
best = ((X_test[:, 0] > 65) != (X_test[:, 1] > 25)) == y_test
assert 0.88 < best.mean() < 0.92
assert one == 117 and 70 < all_trees / one < 90`,
};
