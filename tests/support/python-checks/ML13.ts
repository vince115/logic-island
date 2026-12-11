/** ML13's checks (tests/support/python-checks.ts says what they are). */
export const ML13: Record<string, string> = {
  'ML13 ml13-e-hand': `assert np.allclose(said, [13.5, 13.5, 19.5, 32.5, 32.5, 32.5])
# The table of section 1: every cut of the first residuals.
first = sold - sold.mean()
assert first.tolist() == [-14, -12, -4, 12, 10, 8]
table = {}
for k in range(1, 6):
    l, r = first[:k], first[k:]
    table[k] = l.mean(), r.mean(), ((l - l.mean()) ** 2).sum() + ((r - r.mean()) ** 2).sum()
want = {1: (-14, 2.8, 428.8), 2: (-13, 6.5, 157), 3: (-10, 10, 64), 4: (-4.5, 9, 421), 5: (-1.6, 8, 587.2)}
assert all(np.allclose(table[k], want[k]) for k in want)
def boosted(target, rate, rounds, at=temp):
    now, out = np.full(6, sold.mean()), np.full(len(at), sold.mean())
    for _ in range(rounds):
        t = DecisionTreeRegressor(max_depth=1, random_state=0).fit(temp, target(now))
        now, out = now + rate * t.predict(temp), out + rate * t.predict(at)
    return now, out
rest = lambda now: sold - now
assert np.allclose(boosted(rest, 0.5, 2, [[25], [40]])[1], 31)
now = boosted(rest, 1, 2)[0]
assert np.allclose(now, [11, 11, 15.5, 35.5, 35.5, 35.5]) and np.isclose((rest(now) ** 2).sum(), 37)
# The mistake: every tree on the sales themselves.
assert np.allclose(boosted(lambda now: sold, 0.5, 3)[0], [45, 45, 45, 75, 75, 75])`,
  'ML13 ml13-e-own': `assert np.allclose(predict(start, trees, 0.1, X), library.predict(X))
assert len(trees) == 50 and max(t.get_depth() for t in trees) == 2
# The mean left out: every prediction short by it.
assert np.allclose(predict(start, trees, 0.1, X) - predict(0, trees, 0.1, X), y.mean())
assert round(y.mean(), 2) == 37.11
assert predict(start, trees, 1, new).max() > 150 and predict(start, trees, 1, new).min() < 0`,
  'ML13 ml13-e-stages': `assert len(X_train) == 240 and len(X_val) == len(X_test) == 80
curves = {}
for r in [0.02, 0.1, 0.3, 1.0]:
    m = GradientBoostingRegressor(n_estimators=400, learning_rate=r, max_depth=3, min_samples_leaf=5, random_state=0).fit(X_train, y_train)
    curves[r] = [mse(y_val, s) for s in m.staged_predict(X_val)]
low = {r: min(e) for r, e in curves.items()}
# Smaller steps take more rounds; a rate of 1 is worse at its best; the smallest rate suffers least from too many rounds.
turns = [int(np.argmin(curves[r])) for r in curves]
assert turns == sorted(turns, reverse=True)
assert max(low[r] for r in (0.02, 0.1, 0.3)) < 51 and low[1.0] > 57
worse = {r: curves[r][-1] - low[r] for r in curves}
assert worse[0.02] < 1 and all(worse[r] > 8 for r in (0.1, 0.3, 1.0))
assert (rate, rounds) == (0.1, 75) and low[rate] == min(low.values())
# The first 75 trees of 400 are the 75 trees.
m = GradientBoostingRegressor(n_estimators=400, learning_rate=0.1, max_depth=3, min_samples_leaf=5, random_state=0).fit(X_train, y_train)
assert np.allclose(list(m.staged_predict(X_test))[74], final.predict(X_test))
assert mse(y_test, final.predict(X_test)) < 0.4 * mse(y_test, np.full(80, y_train.mean()))`,
  'ML13 ml13-e-bias': `b, v = {}, {}
for name, rows in said.items():
    rows = np.array(rows)
    assert rows.shape == (20, 50)
    b[name], v[name] = ((rows.mean(axis=0) - curve(new[:, 0])) ** 2).mean(), rows.var(axis=0).mean()
# Boosting removes the stump's bias; bagging halves the deep tree's variance and leaves its bias small.
assert b["one stump"] > 50 and b["100 stumps, boosted"] < 1
assert b["one deep tree"] < 2 and b["100 deep trees, bagged"] < 2
assert v["100 deep trees, bagged"] < 0.6 * v["one deep tree"]
# Too many rounds: no less bias, more variance.
assert abs(b["500 stumps, boosted"] - b["100 stumps, boosted"]) < 0.3
assert v["500 stumps, boosted"] > 1.2 * v["100 stumps, boosted"]`,
  'ML13 ml13-e-more': `stages = [mse(y_test, s) for s in boosting.staged_predict(X_test)]
assert len(stages) == 800
# Boosting: down, then up. The forest: flat from 10 trees on.
assert stages[0] > stages[9] > stages[49] and stages[49] < stages[199] < stages[799]
woods = [mse(y_test, RandomForestRegressor(n_estimators=t, random_state=0).fit(X, y).predict(X_test)) for t in (10, 50, 200, 800)]
assert max(woods) - min(woods) < 1.5
assert stages[0] > 2 * woods[0] and stages[49] < min(woods) and stages[799] > max(woods) + 10
# The 800 trees' curve is the same one the smaller models are on.
assert np.isclose(stages[49], mse(y_test, GradientBoostingRegressor(n_estimators=50, random_state=0).fit(X, y).predict(X_test)))`,
  'ML13 ml13-e-hist': `missing = books["age"].isna()
assert 0.08 < missing.mean() < 0.12 and X_train["age"].isna().any()
errors = {m: mse(y_test, m.predict(X_test)) for m in (forest, boosting)}
assert all(e < 0.1 * mse(y_test, guess) for e in errors.values())
assert abs(errors[forest] - errors[boosting]) < 100 and 30 < errors[boosting] ** 0.5 < 36
# It stopped by itself, ten rounds after the last one that helped.
assert boosting.n_iter_ < boosting.max_iter and len(boosting.validation_score_) == boosting.n_iter_ + 1
assert int(np.argmax(boosting.validation_score_)) == boosting.n_iter_ - 10
# By default it stops early only with more than 10 000 rows; leaves keep 20 rows, so a few dozen rows cannot be split.
plain = HistGradientBoostingRegressor(random_state=0).fit(X_train, y_train)
assert plain.n_iter_ == 100
few = HistGradientBoostingRegressor(random_state=0).fit(X_train[:39], y_train[:39])
assert len(set(few.predict(X_test).round(6))) == 1
assert plain.max_bins == 255 and plain.max_leaf_nodes == 31 and plain.min_samples_leaf == 20
# The units do not matter.
unscaled, scaled = [RandomForestRegressor(n_estimators=20, random_state=0).fit(a, y_train).predict(b) for a, b in ((X_train, X_test), (X_train * 8, X_test * 8))]
assert np.allclose(unscaled, scaled)
# Wider than the data, it stops rising.
wide = pd.DataFrame({"price": [900, 2000], "age": [5, 5], "wear": [1, 1], "shelf": [3, 3]})
assert all(len(set(m.predict(wide).round(6))) == 1 for m in (forest, boosting))`,
};
