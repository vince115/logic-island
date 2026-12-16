/** ML22's checks (tests/support/python-checks.ts says what they are). */
export const ML22: Record<string, string> = {
  'ML22 ml22-e-grid': `# The search is the five folds, written out: no setting's mean is anything else.
from sklearn.base import clone
from sklearn.metrics import root_mean_squared_error
cut = KFold(5, shuffle=True, random_state=1)
for params, mean in zip(search.cv_results_["params"], rmse):
    own = [root_mean_squared_error(y_rest[b], clone(pipe).set_params(**params).fit(X_rest[a], y_rest[a]).predict(X_rest[b]))
           for a, b in cut.split(X_rest)]
    assert np.isclose(np.mean(own), mean, atol=1e-6)
assert search.best_params_ == {"poly__degree": 3, "ridge__alpha": 0.01} and np.isclose(-search.best_score_, rmse.min())
# The best alpha is the smallest one tried, as the lesson says; the next setting is clearly behind at two decimals.
assert min(grid["ridge__alpha"]) == 0.01 and np.sort(rmse)[1] - rmse.min() > 0.01
# The last fit uses every row that is not a test row.
again = clone(pipe).set_params(**search.best_params_).fit(X_rest, y_rest)
assert np.allclose(again.predict(X_test), search.predict(X_test)) and len(X_rest) == 90`,
  'ML22 ml22-e-random': `tried = lambda s: s.cv_results_["params"]
assert len(tried(grid)) == len(tried(draws)) == 9
assert len({p["ridge__alpha"] for p in tried(grid)}) == 3 and len({p["ridge__alpha"] for p in tried(draws)}) == 9
assert len({p["poly__degree"] for p in tried(draws)}) > 3
# Even in powers of ten: ten of the 61 values in every step of ten, and one more at the end.
values = np.logspace(-3, 3, 61)
assert np.allclose(np.diff(np.log10(values)), 0.1)
# The random search is ahead by less than the folds move: the lesson calls it a tie.
gain = draws.best_score_ - grid.best_score_
assert 0 < gain < 0.3 * grid.cv_results_["std_test_score"][grid.best_index_]`,
  'ML22 ml22-e-nested': `table = np.array(rows)
assert table.shape == (10, 3)
# The best of the search is the highest of the three on average, and above the nested score nearly every time.
assert (table[:, 0] > table[:, 1]).sum() >= 8 and table[:, 0].mean() > table[:, 2].mean() + 0.03
assert abs(table[:, 1].mean() - table[:, 2].mean()) < 0.03 and abs(table[:, 2].mean() - 0.5) < 0.02
# The trainings the lesson counts for one data set: 25 for one search, 76 for the nested one.
tried = len(search.cv_results_["params"])
assert tried * outer.get_n_splits() + 1 == 25 and outer.get_n_splits() * (tried * inner.get_n_splits() + 1) == 76
# The last data set again, the outer folds written out: a whole search inside each.
own = []
for a, b in outer.split(X[small], y[small]):
    inside = GridSearchCV(KNeighborsClassifier(), grid, cv=inner).fit(X[small][a], y[small][a])
    own.append(inside.score(X[small][b], y[small][b]))
assert np.allclose(own, honest)`,
};
