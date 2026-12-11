/** ML04's checks (tests/support/python-checks.ts says what they are). */
export const ML04: Record<string, string> = {
  'ML04 ml04-e-missing': `assert dropped.shape == (7, 4) and "旅遊" not in set(dropped["kind"])
assert price.mean() == 400 and price.median() == 290
assert (price < 400).sum() == 7 and price.fillna(0).mean() == 320
assert books["pages"].mean() == 240 and books["pages"].std(ddof=0) == 40
assert price.fillna(400).std(ddof=0) < price.fillna(290).std(ddof=0) < price.std(ddof=0)
others = price[price < 1260]
assert others.sub(200).div(1060).between(0, 0.14).all()`,
  'ML04 ml04-e-scale': `assert shelf.shape == (4, 2) and new.shape == (1, 2)
rows = standard.transform(shelf)
assert np.allclose(rows.mean(axis=0), 0) and np.allclose(rows.std(axis=0), 1)
assert scaled.min() == 0 and scaled.max() == 1
def closest(a, b):
    return names[int(((a - b) ** 2).sum(axis=1).argmin())]
assert closest(shelf, new) == "C"
assert closest(rows, standard.transform(new)) == closest(scaled, minmax.transform(new)) == "B"
# A single new book, scaled by itself, is always 0: the mistake in the warning.
assert (StandardScaler().fit_transform(new) == 0).all()
# min-max on new data may leave 0..1 (the quiz).
assert np.allclose(MinMaxScaler().fit([[200.0], [600.0]]).transform([[700.0]]), 1.25)`,
  'ML04 ml04-e-encode': `out = kind.transform(new[["kind"]])
assert out.shape == (2, 3) and out[0].sum() == 1 and out[1].sum() == 0
assert kind.categories_[0].tolist() == ["小說", "漫畫", "食譜"]
assert guess.categories_[0].tolist() != ["小", "中", "大"]
assert codes.ravel().tolist() == [0, 2, 1, 0]
# Any two kinds are equally far apart after one-hot encoding.
eye = kind.transform(pd.DataFrame({"kind": ["小說", "漫畫", "食譜"]}))
assert len({round(float(((eye[i] - eye[j]) ** 2).sum()), 9) for i in range(3) for j in range(i)}) == 1`,
  'ML04 ml04-e-split': `parts = [set(p[:, 0].tolist()) for p in (X_train, X_val, X_test)]
assert [len(p) for p in parts] == [60, 20, 20]
assert len(set.union(*parts)) == 100
assert [int(p.sum()) for p in (y_train, y_val, y_test)] == [12, 4, 4]
assert set(kept) == {4} and min(plain) == 2 and max(plain) == 6
again = train_test_split(X, y, test_size=0.2, stratify=y, random_state=7)[1]
assert (again == X_test).all()
other = train_test_split(X, y, test_size=0.2, stratify=y, random_state=8)[1]
assert not (other == X_test).all()`,
  'ML04 ml04-e-leak': `assert np.shape(runs) == (20, 3) and X.shape == (60, 500) and y.sum() == 30
assert abs(fair - 0.5) < 0.08      # honest: no better than guessing
assert peek > fair + 0.15          # choosing on all rows: well above chance, from noise
assert late > 0.9                  # a column known after the answer
assert len(train_test_split(X, y, test_size=0.3, random_state=0)[1]) == 18`,
  'ML04 ml04-e-pipeline': `assert len(train) == 140 and len(test) == 60
# What the pipeline learned comes from the training rows, not from all of them.
fill = model[0].named_transformers_["pipeline"][0].statistics_[0]
assert fill == X.iloc[train]["price"].median()
assert model[0].transform(X.iloc[test]).shape == (60, 5)
assert not np.isnan(model[0].transform(new)).any()
assert (model[0].transform(new)[0, 2:] == 0).all()
# The leak through filling and scaling is there, but small: 2 of 1200 predictions.
assert round(sum(early_scores) * 60) - round(sum(clean_scores) * 60) == 2
assert np.mean(clean_scores) > max(y.mean(), 1 - y.mean()) + 0.1
try:
    KNeighborsClassifier(5).fit(X[["price", "stars"]], y)
    refused = False
except ValueError:
    refused = True
assert refused`,
};
