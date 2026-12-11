/** ML15's checks (tests/support/python-checks.ts says what they are). */
export const ML15: Record<string, string> = {
  'ML15 ml15-e-dates': `# The days of the text: 2 March 2026 is a Monday, 7 and 8 March a weekend; "活動" is a whole word.
assert days["weekday"].tolist() == [0, 4, 5, 6, 2] and days["weekend"].tolist() == [0, 0, 1, 1, 0]
assert days["month"].tolist() == [3, 3, 3, 3, 4] and days["words"].tolist() == [1, 2, 3, 6, 3]
assert days["event"].tolist() == [0, 0, 1, 1, 0]
import datetime
assert all(datetime.date.fromisoformat(s).weekday() == w for s, w in zip(days["date"], days["weekday"]))`,
  'ML15 ml15-e-bins': `# The quantile edges are those of np.quantile on the training rows; a value on an edge goes to the group above.
k4 = KBinsDiscretizer(n_bins=4, encode="ordinal", strategy="quantile", quantile_method="linear").fit(X_train)
assert np.allclose(k4.bin_edges_[0], np.quantile(X_train[:, 0], [0, 0.25, 0.5, 0.75, 1]))
assert k4.transform([[k4.bin_edges_[0][2]]])[0, 0] == 2 and k4.transform([[0.0], [99.0]])[:, 0].tolist() == [0, 3]
# Four groups beat the line on the test rows; 30 groups fit the training rows better than 20 but the test rows worse.
def scores(k):
    b = KBinsDiscretizer(n_bins=k, encode="onehot-dense", strategy="quantile", quantile_method="linear").fit(X_train)
    m = LinearRegression().fit(b.transform(X_train), y_train)
    return rmse(m, b.transform(X_train), y_train), rmse(m, b.transform(X_test), y_test)
assert scores(4)[1] < rmse(line, X_test, y_test) - 3
assert scores(30)[0] < scores(20)[0] and scores(30)[1] > scores(20)[1]`,
  'ML15 ml15-e-cross': `# With the product the weights come close to the true -30, 8 and 24; without it, promo lands between 8 and 32.
both = LinearRegression().fit(np.column_stack([weekend, promo, promo * weekend]), sold)
assert np.allclose(both.coef_, [-30, 8, 24], atol=1.5)
alone = LinearRegression().fit(np.column_stack([weekend, promo]), sold)
assert 8 < alone.coef_[1] < 32
# The weight of the product is the weekend's extra lift, read off the four means.
means = {(w, p): sold[(weekend == w) & (promo == p)].mean() for w in [0, 1] for p in [0, 1]}
assert np.isclose(both.coef_[2], (means[1, 1] - means[1, 0]) - (means[0, 1] - means[0, 0]), atol=1e-6)`,
  'ML15 ml15-e-target': `# By hand and TargetEncoder agree, for m = 0, 2 and 7; an unseen value is the overall mean; fit_transform cross-fits.
for m in [0, 2, 7]:
    by = train.groupby("area")["minutes"].agg(["sum", "count"])
    mine = test["area"].map((by["sum"] + m * overall) / (by["count"] + m)).fillna(overall).to_numpy()
    theirs = TargetEncoder(smooth=m, target_type="continuous").fit(train[["area"]], train["minutes"]).transform(test[["area"]])[:, 0]
    assert np.allclose(mine, theirs)
assert np.isclose(theirs[2], overall)
from sklearn.model_selection import KFold
enc = TargetEncoder(smooth=0, target_type="continuous", cv=KFold(2))
crossed = enc.fit_transform(train[["area"]], train["minutes"])[:, 0]
assert not np.allclose(crossed, enc.transform(train[["area"]])[:, 0])`,
  'ML15 ml15-e-leak': `# The area has no effect: the honest encoding does no better than guessing the mean; the leaked one looks far better.
guess = np.sqrt(np.mean((minutes[train].mean() - minutes[test]) ** 2))
assert test_rmse(train, 0) > guess and test_rmse(np.arange(n), 0) < guess - 1
assert test_rmse(train, 5) < test_rmse(train, 0) and test_rmse(np.arange(n), 5) < guess - 1
# The leak comes from the test rows' own answers: change them and the leaked encoding moves, the honest one does not.
x, _ = encode(train, 0)
keep = minutes.copy()
minutes[test] += 100
assert np.allclose(encode(train, 0)[0], x) and not np.allclose(encode(np.arange(n), 0)[0][test], x[test])
minutes[:] = keep`,
  'ML15 ml15-e-select': `# The filter ranks the copy second; forward selection takes x0, x1·x2 and x3 first; lasso at 0.3 keeps just those.
assert [names[j] for j in np.argsort(-F)][:2] == ["x0", "x0 copy"]
path, cols, rest = [], [], list(range(7))
while rest:
    best = min(rest, key=lambda j: error(cols + [j]))
    cols.append(best); rest.remove(best); path.append(error(cols))
assert [names[j] for j in cols[:3]] == ["x0", "x1·x2", "x3"] and path[2] < 1.01
assert max(abs(a - b) for a, b in zip(path[2:], path[3:])) < 0.02
w = Lasso(alpha=0.3).fit(Z, y[tr]).coef_
assert {names[j] for j in range(7) if w[j] != 0} == {"x0", "x3", "x1·x2"}
assert (Lasso(alpha=3).fit(Z, y[tr]).coef_ == 0).all()
F2, _ = f_regression(X[tr][:, [1, 2]], y[tr])
assert F2.max() < F[6] / 10`,
};
