/** ML08's checks (tests/support/python-checks.ts says what they are). */
export const ML08: Record<string, string> = {
  'ML08 ml08-e-distance': `assert diff.shape == (6, 2) and euclidean.shape == manhattan.shape == (6,)
assert np.allclose(euclidean, [2 ** 0.5, 3, 13 ** 0.5, 4, 5, 32 ** 0.5])
assert manhattan.tolist() == [2, 3, 5, 4, 7, 8]
# Never shorter than flying straight, and the two disagree on books 3 and 4.
assert (manhattan >= euclidean).all()
assert euclidean[2] < euclidean[3] and manhattan[2] > manhattan[3]
# No square root: the same order.
assert np.argsort((diff ** 2).sum(axis=1)).tolist() == np.argsort(euclidean).tolist()
# The quiz: (2, 3) to (5, 7) and to (2, 9).
gaps = np.abs(np.array([[5, 7], [2, 9]]) - [2, 3])
assert np.hypot(*gaps.T).tolist() == [5, 6] and gaps.sum(axis=1).tolist() == [7, 6]`,
  'ML08 ml08-e-vote': `assert [knn(np.array([5, 5]), k)[0] for k in (1, 3, 5, 6)] == ["novel", "novel", "science", "novel"]
assert [knn(np.array([3, 3]), k)[0] for k in (1, 3, 5)] == ["science", "novel", "science"]
assert [knn(np.array(p), 3)[1] for p in ((9, 2), (2, 6))] == [{"novel": 3}, {"science": 3}]
# With an odd k, what we wrote and scikit-learn agree everywhere.
points = np.random.default_rng(0).uniform(0, 10, (200, 2))
for k in (1, 3, 5):
    model = KNeighborsClassifier(k).fit(books, kinds)
    assert model.predict(points).tolist() == [knn(p, k)[0] for p in points]
# With an even one they need not.
model = KNeighborsClassifier(2).fit(books, kinds)
assert any(model.predict(points) != [knn(p, 2)[0] for p in points])
assert model.predict([(3, 3)])[0] == "novel" and knn(np.array([3, 3]), 2)[0] == "science"
# The quiz's tie.
votes = ["picture", "novel", "novel", "picture"]
assert max(votes, key=votes.count) == "picture"`,
  'ML08 ml08-e-choose': `assert len(X_train) == 240 and len(X_val) == len(X_test) == 80
assert build(1).score(X_train, y_train) == 1 and scores[1] < 0.75
assert scores[best] == max(scores.values()) and best == 25 and scores[51] == scores[25]
# More than twice the fewer class: always the other, whatever the book.
assert 2 * (y_train == "science").sum() < 201
assert set(build(201).predict(X).tolist()) == {"novel"}
assert np.isclose(scores[201], (y_val == "novel").mean())
assert build(best).score(X_test, y_test) > (y_test == "novel").mean() + 0.1
# The scale comes from the training rows only.
scaler = build(best)[0]
assert np.allclose(scaler.mean_, X_train.mean(axis=0)) and not np.allclose(scaler.mean_, X.mean(axis=0))`,
  'ML08 ml08-e-units': `said = {}
for name, change in units.items():
    rows, point = shelf * change, new * change
    scaler = StandardScaler().fit(rows)
    said[name] = nearest(rows, point), nearest(scaler.transform(rows), scaler.transform(point))
# Three units, three nearest books; scaled, one book at one distance.
assert len({raw[:9] for raw, _ in said.values()}) == 3
assert len({scaled for _, scaled in said.values()}) == 1
assert nearest(shelf, new).startswith("comic A")`,
  'ML08 ml08-e-far': `steps = [ratio(c) for c in (1, 2, 10, 100, 1000)]
assert all(a < b for a, b in zip(steps, steps[1:]))
assert steps[0] < 0.01 and 0.6 < steps[3] < 0.8 and 0.85 < steps[4] < 1
assert np.isclose(side ** columns, 0.1)
assert np.allclose([0.1 ** (1 / c) for c in (1, 2, 10, 100)], [0.1, 0.316, 0.794, 0.977], atol=1e-3)`,
};
