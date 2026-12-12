/** ML23's checks (tests/support/python-checks.ts says what they are). */
export const ML23: Record<string, string> = {
  'ML23 ml23-e-pipe': `# The steps by hand, from the 150 training rows alone: nothing of the other 50 is in them.
train = X[:150]
fills = train[["days", "km"]].median()
filled = train[["days", "km"]].fillna(fills)
assert np.allclose(learned["fill"].statistics_, fills) and np.allclose(learned["scale"].mean_, filled.mean())
assert np.allclose(learned["scale"].scale_, filled.std(ddof=0)) and not np.allclose(filled.mean(), X[["days", "km"]].fillna(fills).mean(), atol=0.05)
assert X["km"].isna().sum() == 20 and flow["prepare"].transform(X).shape == (200, 4)
# An unseen way is two zeros; the missing distance is the training median.
into = flow["prepare"].transform(guest)[0]
assert list(into[2:]) == [0, 0] and np.isclose(into[1], (fills["km"] - filled["km"].mean()) / filled["km"].std(ddof=0))
# Without handle_unknown the same guest stops the program.
strict = OneHotEncoder().fit(train[["via"]])
try:
    strict.transform(guest[["via"]]); raise SystemExit("no error")
except ValueError:
    pass
# The guest's answer is not near the boundary.
assert abs(flow.predict_proba(guest)[0, 1] - 0.5) > 0.1`,
  'ML23 ml23-e-leak': `table = np.array(rows)
assert table.shape == (10, 3) and len(chosen.get_support(indices=True)) == 10
# Chosen first, every table looks learnable; chosen in the folds, and on new rows, the mean is a coin's.
assert (table[:, 0] > table[:, 1]).all() and table[:, 0].mean() > 0.65
assert abs(table[:, 1].mean() - 0.5) < 0.06 and abs(table[:, 2].mean() - 0.5) < 0.03
# The choice really is made again in each fold.
picks = {tuple(flow.fit(X[small][a], y[small][a])["selectkbest"].get_support(indices=True)) for a, _ in folds.split(X[small], y[small])}
assert len(picks) == 5`,
  'ML23 ml23-e-team': `assert table.shape == (6, 15) and list(scores) == ["line", "near", "bell", "hard", "soft", "stack"]
mean = dict(zip(scores, table.mean(axis=1)))
assert max(("line", "near", "bell"), key=mean.get) == "near"
assert mean["hard"] < mean["near"] and mean["soft"] < mean["near"] < mean["stack"]
assert 0 < (table[5] > best).sum() < 15
# The votes by hand, on the last table: the majority, and the mean of the probabilities.
said = np.array([m.predict(X[200:]) for m in models["hard"].estimators_])
assert (models["hard"].predict(X[200:]) == (said.sum(axis=0) >= 2)).all()
p = np.mean([m.predict_proba(X[200:])[:, 1] for m in models["soft"].estimators_], axis=0)
clear = abs(p - 0.5) > 1e-6
assert (models["soft"].predict(X[200:])[clear] == (p > 0.5)[clear]).all()
assert models["stack"].final_estimator_.coef_.shape == (1, 3)`,
  'ML23 ml23-e-save': `assert len(search.cv_results_["params"]) == 6 and set(search.best_params_) == set(grid)
assert not path.exists()                      # the folder is gone, the pipeline is not
assert np.allclose(loaded.predict_proba(X), search.predict_proba(X))
# Another order of columns gives the same answers: they are found by name.
assert (loaded.predict(new[["km", "via"]]) == loaded.predict(new)).all()
assert (abs(loaded.predict_proba(new)[:, 1] - 0.5) > 0.1).all()`,
  'ML23 ml23-p-parts': `import numpy as np
if not empty:
    t = train[numbers].astype(float)
    f = t.fillna(getattr(t, strategy)())
    assert np.allclose(prepare.named_transformers_["num"]["scale"].mean_, f.mean())
    assert prepare.transform(new).shape == (len(new), 2 + train["kind"].nunique())
    assert list(kinds) == sorted(set(train["kind"]))
else:
    assert train[empty[0]].isna().all()`,
  'ML23 ml23-p-team': `if wrong:
    assert wrong.startswith("row ")
else:
    assert all(0 <= n <= len(rows) for n in right.values()) and set(right) == {*names, "hard", "soft"}`,
};
