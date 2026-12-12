/** ML20's checks (tests/support/python-checks.ts says what they are). */
export const ML20: Record<string, string> = {
  'ML20 ml20-e-score': `# The folds by hand: every row scored once, the scaling learned from the four training folds only.
from sklearn.base import clone
scored = np.zeros(len(y_rest), dtype=int)
hand = {name: [] for name in models}
for a, b in folds.split(X_rest, y_rest):
    scored[b] += 1
    centre, spread = X_rest[a].mean(0), X_rest[a].std(0)
    for name, m in models.items():
        one = clone(m).fit((X_rest[a] - centre) / spread, y_rest[a])
        hand[name].append((one.predict((X_rest[b] - centre) / spread) == y_rest[b]).mean())
assert (scored == 1).all() and len(y_test) == 60 and best == "logistic"
for name in models:
    assert abs(np.mean(hand[name]) - means[name]) < 1e-9, name
# The test rows are none of the rows that were cut into folds.
assert not {tuple(r) for r in X_test} & {tuple(r) for r in X_rest}`,
  'ML20 ml20-e-folds': `# Every cut scores every row once; only the stratified one promises each fold its share of the cancelled.
for name, cut in cuts.items():
    tests = [test for _, test in cut.split(X, y)]
    assert sorted(np.concatenate(tests).tolist()) == list(range(12)), name
assert [int(y[t].sum()) for _, t in cuts["KFold"].split(X, y)] == [0, 1, 2]
assert all(y[t].sum() == 1 for _, t in cuts["StratifiedKFold"].split(X, y))
uneven = [s for s in range(30) if {int(y[t].sum()) for _, t in KFold(3, shuffle=True, random_state=s).split(X)} != {1}]
assert len(uneven) > 10
for s in range(30):
    assert all(y[t].sum() == 1 for _, t in StratifiedKFold(3, shuffle=True, random_state=s).split(X, y))`,
  'ML20 ml20-e-time': `# In time, a fold never learns from a later week; shuffled, it does.
assert all(week[a].max() < week[b].min() for a, b in cuts["in time"].split(week[past]))
assert all(week[a].max() > week[b].min() for a, b in cuts["shuffled"].split(week[past]))
assert [len(b) for _, b in cuts["in time"].split(week[past])] == [12, 12, 12]
# The degree the shuffled folds pick does far worse on the weeks that come after.
picked = {name: min([1, 2, 3, 4], key=lambda d: np.mean([rmse(d, a, b) for a, b in cut.split(week[past])])) for name, cut in cuts.items()}
assert picked == {"shuffled": 4, "in time": 1}
assert rmse(4, past, last) > 4 * rmse(1, past, last)`,
};
