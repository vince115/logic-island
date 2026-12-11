/** ML07's checks (tests/support/python-checks.ts says what they are). */
export const ML07: Record<string, string> = {
  'ML07 ml07-e-one': `assert float(w[0]) == -1 and float(w[-1]) == 6
for alpha in [0.5, 1, 2, 3, 4, 30, 1000]:
    ridge = Ridge(alpha=alpha, fit_intercept=False).fit(X, y).coef_[0]
    lasso = Lasso(alpha=alpha, fit_intercept=False).fit(X, y).coef_[0]
    # The rule in the text: ridge shrinks by n / (n + alpha), lasso walks alpha towards 0.
    assert abs(ridge - 4 * 2 / (2 + alpha)) < 1e-9 and ridge > 0
    assert abs(lasso - max(4 - alpha, 0)) < 1e-9 and (lasso == 0) == (alpha >= 4)
    assert abs(w[np.argmin(total + alpha * w ** 2)] - ridge) <= 0.0051
    assert abs(w[np.argmin(half_mean + alpha * np.abs(w))] - lasso) <= 0.0051
# The tables of the text, and the quiz: alpha 6.
at = [int(np.flatnonzero(np.isclose(w, v))[0]) for v in range(5)]
assert np.allclose((total + 2 * w ** 2)[at], [32, 20, 16, 20, 32])
assert np.allclose((half_mean + 4 * np.abs(w))[at], [8, 8.5, 10, 12.5, 16])
assert np.allclose((total + 6 * w ** 2)[at], [32, 24, 32, 56, 96])
assert np.allclose((half_mean + 6 * np.abs(w))[at], [8, 10.5, 14, 18.5, 24])
# One small step from 0: lasso's saving does not pay for it, ridge's does.
assert abs(8 - 3.9 ** 2 / 2 - 0.395) < 1e-9 and abs(32 - 2 * 3.9 ** 2 - 1.58) < 1e-9`,
  'ML07 ml07-e-ridge': `assert X_train.shape == (20, 9) and X_val.shape == (30, 9)
assert np.corrcoef(X[:, 0], X[:, 1])[0, 1] > 0.9
def fitted(alpha):
    last = Ridge(alpha=alpha) if alpha else LinearRegression()
    m = make_pipeline(StandardScaler(), last).fit(X_train, y_train)
    return (m[-1].coef_, mean_squared_error(y_train, m.predict(X_train)),
            mean_squared_error(y_val, m.predict(X_val)))
path = [fitted(a) for a in [0, 0.1, 1, 10, 100, 1000]]
sizes, trains, vals = [(c ** 2).sum() for c, _, _ in path], [p[1] for p in path], [p[2] for p in path]
assert all(a > b for a, b in zip(sizes, sizes[1:]))     # shrinkage
assert all(a < b for a, b in zip(trains, trains[1:]))   # the training error only rises
assert vals.index(min(vals)) == 3 and vals[3] < vals[0] - 10 and vals[3] < vals[5] - 10
assert path[0][0][1] < 0 < path[0][0][0] and abs(path[3][0][0] - path[3][0][1]) < 0.3
assert all((c != 0).all() for c, _, _ in path)          # never exactly 0
# With a huge penalty the model says the training mean.
assert abs(make_pipeline(StandardScaler(), Ridge(alpha=1e9)).fit(X_train, y_train).predict(X_val) - y_train.mean()).max() < 0.01`,
  'ML07 ml07-e-lasso': `assert X[first].shape == X[second].shape == (25, 9)
one, two = weights(Lasso(alpha=1), first), weights(Lasso(alpha=1), second)
assert one[0] == 0 and one[1] > 3 and two[0] > 3 and two[1] == 0   # which twin stays is luck
assert all(weights(Lasso(alpha=2), p)[2] == 0 for p in (first, second))  # column 2 matters, and is dropped
for rows in (first, second):
    ridge, elastic = weights(Ridge(alpha=10), rows), weights(ElasticNet(alpha=1, l1_ratio=0.5), rows)
    assert (ridge != 0).all() and (elastic[:2] > 1).all() and (elastic == 0).any()
    assert abs(elastic[0] - elastic[1]) < 0.5
assert not weights(Lasso(alpha=100), first).any()`,
  'ML07 ml07-e-scale': `plain = [make_pipeline(Ridge(alpha=3)).fit(t, sold)[-1].coef_[0] for t in tables.values()]
best = [make_pipeline(Ridge(alpha=1e-9)).fit(t, sold)[-1].coef_[0] for t in tables.values()]
# Hardly any penalty: the units convert exactly. With one, metres lose far more than centimetres.
assert abs(best[0] - 100 * best[1]) < 1e-4
assert plain[0] < 0.7 * best[0] and plain[1] > 0.99 * best[1]
same = [make_pipeline(StandardScaler(), Ridge(alpha=3)).fit(t, sold).predict(new[u])[0] for u, t in tables.items()]
assert abs(same[0] - same[1]) < 1e-9
apart = [make_pipeline(Ridge(alpha=3)).fit(t, sold).predict(new[u])[0] for u, t in tables.items()]
assert abs(apart[0] - apart[1]) > 2`,
  'ML07 ml07-e-alpha': `assert all(len(part[1]) == 20 for part in parts) and len(alphas) == 9
assert best[1] == "Lasso" and best[2] == 1
assert abs(best[0] - rmse(Lasso(alpha=1), val)) < 1e-9
assert all(best[0] <= rmse(kind(alpha=a), val) + 1e-9 for kind in [Ridge, Lasso] for a in alphas)
assert rmse(chosen, test) < rmse(LinearRegression(), test) < rmse(DummyRegressor(), test)
assert best[0] < rmse(chosen, test)
# The quiz: the training error always asks for the smallest alpha.
assert min(alphas, key=lambda a: rmse(Ridge(alpha=a), train)) == min(alphas)
assert min(alphas, key=lambda a: rmse(Lasso(alpha=a), train)) == min(alphas)`,
};
