/** ML14's checks (tests/support/python-checks.ts says what they are). */
export const ML14: Record<string, string> = {
  'ML14 ml14-e-distance': `# The distance of the worked example, the widths, and that scaling w and b keeps the street.
w = np.array([0.0, 1.0])
assert np.isclose((w @ np.array([1, 4]) - 3.5) / np.sqrt(w @ w), 0.5)
widths = [street(np.array(w, dtype=float), b) for w, b in lines]
assert np.isclose(widths[0], widths[1]) and widths[4] is None
assert np.allclose(widths[:4], [1, 1, 2 / np.sqrt(5), 4 / np.sqrt(10)])
# (6, 6) of 山腳里 is on the wrong side of the last line.
assert hill[3] @ np.array([-1, 1]) - 1 < 0`,
  'ML14 ml14-e-svc': `# The widest street of the ten homes is the line 4·north − east = 9, its width 6/√17.
# At tol=1e-8 the solver's answer is the exact one to 1e-6, far from 1.4555 where the printed width would change.
assert np.allclose(w * 3, [-1, 4], atol=1e-6) and np.isclose(b * 3, -9, atol=1e-6)
assert np.isclose(2 / np.sqrt(w @ w), 6 / np.sqrt(17), atol=1e-6) and abs(2 / np.sqrt(w @ w) - 1.4555) > 1e-4
assert sorted(model.support_.tolist()) == [3, 4, 7]
assert np.allclose(np.abs(f[model.support_]), 1, atol=1e-6) and (y * f >= 1 - 1e-6).all()
# Wider than the best line tried by hand; removing a row that is no support vector changes nothing.
assert 2 / np.sqrt(w @ w) > 1.264911
keep = [i for i in range(10) if i != 6]
again = SVC(kernel="linear", C=1000, tol=1e-8).fit(X[keep], y[keep])
assert np.allclose(again.coef_[0], w, atol=1e-6) and np.isclose(again.intercept_[0], b, atol=1e-6)`,
  'ML14 ml14-e-penalty': `# Larger C: fewer support vectors and a narrower street; no test row sits on a boundary.
counts, widths = [], []
for C in [0.001, 0.01, 0.1, 1, 10, 100]:
    m = make_pipeline(StandardScaler(), SVC(kernel="linear", C=C, tol=1e-8)).fit(X_train, y_train)
    counts.append(m[-1].n_support_.sum())
    widths.append(2 / np.sqrt(m[-1].coef_[0] @ m[-1].coef_[0]))
    assert np.abs(m.decision_function(X_test)).min() > 1e-3
assert counts == sorted(counts, reverse=True) and widths == sorted(widths, reverse=True)
assert len(X_train) == 150 and counts[0] > 120`,
  'ML14 ml14-e-lift': `# The lifted points are separated by a plane; the kernel is the inner product of the lifted points.
assert up.score(lifted, walks) == 1 and flat.score(X, walks) < 0.8
for a, c in [(X[2], X[3]), (X[4], X[5]), (X[6], X[6])]:
    assert np.isclose((a @ c + 1) ** 2, lift(a) @ lift(c))
# The line says "ride" to (nearly) everyone: its accuracy is the share of riders.
assert abs(flat.score(X, walks) - (1 - walks.mean())) < 0.02`,
  'ML14 ml14-e-gamma': `# A larger gamma fits the training rows better and the test rows worse at the end; no test row on a boundary.
scores = []
for gamma in [0.01, 0.1, 1, 10, 100]:
    m = SVC(kernel="rbf", gamma=gamma, C=1, tol=1e-8).fit(X_train, y_train)
    scores.append((m.score(X_train, y_train), m.score(X_test, y_test)))
    assert np.abs(m.decision_function(X_test)).min() > 1e-3
train = [s[0] for s in scores]
assert train == sorted(train) and scores[-1][0] == 1
assert scores[-1][1] < scores[2][1] and np.isclose(scores[-1][1], 1 - y_test.mean())`,
  'ML14 ml14-e-scale': `# Scaling helps; the pairs grow with n squared.
assert scaled.score(X_test, y_test) - raw.score(X_test, y_test) > 0.2
assert raw.n_support_.sum() == len(X_train)
assert np.abs(scaled.decision_function(X_test)).min() > 1e-3
assert [n * n * 8 / 1e9 for n in (1_000, 100_000)] == [0.008, 80.0]`,
};
