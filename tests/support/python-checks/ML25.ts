/** ML25's checks (tests/support/python-checks.ts says what they are). */
export const ML25: Record<string, string> = {
  'ML25 ml25-e-check': `# The copies went before the split, so no row is on both sides; the rows are the 1,200 made.
assert len(table) == 1200 and not set(learn.index) & set(test.index)
assert len(pd.merge(learn.fillna(-1), test.fillna(-1))) == 0
# The leak nearly is the answer, and nothing else is near it.
strength = numbers.corr()["broke"].drop("broke").abs().sort_values()
assert strength.index[-1] == "repair" and strength.iloc[-1] > 0.9 and strength.iloc[-2] < 0.35
assert ((learn["repair"] > 0) == (learn["broke"] == 1)).all()
# The most accurate way costs the most.
none, every, rule = (cost(truth, c) for c in (truth < 0, truth >= 0, learn["days"] > 40))
assert none == 5 * (truth == 1).sum() and every == (truth == 0).sum() and rule < every < none
assert max((c == (truth == 1)).mean() for c in (truth < 0, truth >= 0, learn["days"] > 40)) == 1 - truth.mean()`,
  'ML25 ml25-e-search': `assert type(search.best_estimator_["model"]).__name__ == "LogisticRegression" and "repair" not in X
auc = dict(zip(best["name"], best["mean_test_score"]))
assert auc["DummyClassifier"] == 0.5 and 0.005 < auc["LogisticRegression"] - auc["KNeighborsClassifier"] < 0.03
# The costs by hand; the cheapest of the four is near 1 / (1 + 5), and one half is dearer than checking every bike.
def price(t):
    return int(((p >= t) & (y_learn == 0)).sum() + 5 * ((p < t) & (y_learn == 1)).sum())
assert min([0.1, 0.2, 0.3, 0.5], key=price) == 0.2 and price(0.5) > (y_learn == 0).sum() == 694
# Out of fold: a fold's answers come from a model that did not train on it.
a, b = next(folds.split(X_learn, y_learn))
own = search.best_estimator_.fit(X_learn.iloc[a], y_learn.iloc[a])
assert np.allclose(own.predict_proba(X_learn.iloc[b])[:, 1], p[b])`,
  'ML25 ml25-e-report': `low, high = report["95% range"]
assert report["learned from"] == 900 and report["tested on"] == 300
assert low < report["cost per bike"] < high < report["check all"]
# Another seed makes another table, so the same report again is not for free.
SEED = 26
other = project()
assert other["cost per bike"] != report["cost per bike"] or other["recall"] != report["recall"]
SEED = 25
assert project() == report`,
};
