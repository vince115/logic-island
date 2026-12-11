/** ML09's checks (tests/support/python-checks.ts says what they are). */
export const ML09: Record<string, string> = {
  'ML09 ml09-e-curve': `assert wind.shape == y.shape == (24,) and y.sum() == 12
# The line leaves 0…1, inside and outside the data; the curve never does.
assert slope * 0 + intercept < 0 and slope * 20 + intercept > 1
many = sigmoid(0.7 * np.linspace(0, 45, 200) - 7)
assert ((many > 0) & (many < 1)).all() and (np.diff(many) > 0).all()
# The text's table of scores, and its symmetry.
table = {-4: 0.018, -2: 0.119, -1: 0.269, 0: 0.5, 1: 0.731, 2: 0.881, 4: 0.982}
assert all(abs(sigmoid(z) - v) < 5e-4 for z, v in table.items())
assert np.isclose(sigmoid(2) + sigmoid(-2), 1)
# One more metre per second: the odds times e^0.7, the probability by a different amount each time.
chance = sigmoid(0.7 * np.arange(10, 14) - 7)
odds = chance / (1 - chance)
assert np.allclose(odds[1:] / odds[:-1], np.exp(0.7))
assert np.allclose(np.diff(chance), [0.168, 0.134, 0.089], atol=6e-4)
assert np.allclose(np.log(odds), [0, 0.7, 1.4, 2.1])
# The typhoon day: the line turns at a stronger wind and gets one more of the 24 wrong; the best curve stays.
def wrong(a, b):
    return int(((a * wind + b >= 0.5) != y).sum())
assert wrong(slope, intercept) == 5 and wrong(a, b) == 6
assert abs(slope * 45 + intercept - 3.92) < 0.01
from sklearn.linear_model import LogisticRegression
def turn(x, t):
    m = LogisticRegression(C=np.inf).fit(x.reshape(-1, 1), t)
    return -m.intercept_[0] / m.coef_[0, 0]
assert abs(turn(wind, y) - turn(np.append(wind, 45), np.append(y, 1))) < 0.01
# Odds twice as large: 50% becomes 67%, 97% only 98.5%.
assert abs(0.97 / 0.03 * np.exp(0.7) / (1 + 0.97 / 0.03 * np.exp(0.7)) - 0.985) < 5e-4`,
  'ML09 ml09-e-loss': `assert np.allclose(sigmoid(z), p)
assert np.allclose(cross(z), [0.01005, 0.10536, 0.69315, 2.30259, 4.60517], atol=1e-5)
assert np.allclose(square(z), (1 - p) ** 2) and square(z).max() < 1
# The slopes: p - 1 for cross-entropy, and for the square -2 p (1 - p)^2, which dies away where p is small.
slopes = (cross(z + 1e-6) - cross(z)) / 1e-6
flat = (square(z + 1e-6) - square(z)) / 1e-6
assert np.allclose(slopes, p - 1, atol=1e-3)
assert np.allclose(flat, -2 * p * (1 - p) ** 2, atol=1e-3)
assert abs(slopes[-1]) > abs(slopes[0]) and abs(flat[-1]) < abs(flat[2])
assert (np.diff(np.abs(slopes)) > 0).all()`,
  'ML09 ml09-e-descent': `assert x.shape == (24,) and abs(x.mean()) < 1e-12 and np.isclose(x.std(), 1)
assert np.isclose(loss(0, 0), np.log(2))
# Where descent ends is scikit-learn's answer, and no pair nearby does better.
assert np.isclose(slope, model.coef_[0, 0], atol=1e-3)
assert np.isclose(b - slope * wind.mean(), model.intercept_[0], atol=1e-2)
assert all(loss(w + i, b + j) > loss(w, b) for i in (-0.1, 0, 0.1) for j in (-0.1, 0, 0.1) if i or j)
# The gradient formula, against a nudge.
h = 1e-6
gradient = ((probability(0.5, 0.2) - y) * x).mean(), (probability(0.5, 0.2) - y).mean()
nudge = (loss(0.5 + h, 0.2) - loss(0.5, 0.2)) / h, (loss(0.5, 0.2 + h) - loss(0.5, 0.2)) / h
assert np.allclose(gradient, nudge, atol=1e-5)
# The curves in the text: the same 5 wrong, three different losses.
def curve(a, c):
    q = 1 / (1 + np.exp(-(a * wind + c)))
    return int(((q >= 0.5) != y).sum()), -np.where(y == 1, np.log(q), np.log(1 - q)).mean()
for (a, c), want in {(0.3, -3): 0.4592, (0.7, -7): 0.3909, (2, -20): 0.5776}.items():
    assert curve(a, c)[0] == 5 and abs(curve(a, c)[1] - want) < 5e-5
assert curve(0.711856, -6.989345)[0] == 4`,
  'ML09 ml09-e-sklearn': `assert X_train.shape == (150, 2) and X_test.shape == (50, 2)
chances = model.predict_proba(X_test)
assert chances.shape == (50, 2) and np.allclose(chances.sum(axis=1), 1)
# The probability is sigmoid of the scaled features' weighted sum, and predict is the 50% threshold.
scores = model[0].transform(X_test) @ model[-1].coef_[0] + model[-1].intercept_[0]
assert np.allclose(chances[:, 1], 1 / (1 + np.exp(-scores)))
assert (model.predict(X_test) == (chances[:, 1] >= 0.5)).all()
assert model[-1].C == 1 and (odds > 1).all()
# C = 0.001 says the same every day, as the baseline does; a larger C means larger weights.
strong, weak = [make_pipeline(StandardScaler(), LogisticRegression(C=c)).fit(X_train, y_train) for c in (0.001, 1000)]
assert not strong.predict(X_test).any()
assert np.isclose(strong.score(X_test, y_test), (~y_test).mean())
sizes = [np.abs(m[-1].coef_).sum() for m in (strong, model, weak)]
assert sizes[0] < 0.1 < sizes[1] < sizes[2]
assert model.score(X_test, y_test) > (~y_test).mean() + 0.1
# Text labels are sorted: then the second column is "sail" (the callout and the quiz).
named = LogisticRegression().fit(X_train, np.where(y_train, "cancel", "sail"))
assert named.classes_.tolist() == ["cancel", "sail"]
assert named.predict_proba([[16.0, 3.0]])[0, 1] < 0.1`,
  'ML09 ml09-e-threshold': `assert X.shape == (600, 2) and best[0] == 0.2
grid = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]
counts = [count(val, t) for t in grid]
# A higher threshold: never more false alarms, never fewer misses.
assert all(b[0] <= a[0] and b[1] >= a[1] for a, b in zip(counts, counts[1:]))
assert min(counts, key=lambda c: c[2]) == counts[1]
# On the test rows the lower threshold costs less and is right less often.
half, low = count(test, 0.5), count(test, 0.2)
assert low[2] < half[2] and 200 - low[0] - low[1] == 157 and 200 - half[0] - half[1] == 164
assert low[0] > half[0] and low[1] < half[1]
# The probabilities can be trusted well enough for the rule 2 / (2 + 8).
p = model.predict_proba(X)[:, 1]
assert stop[p < 0.2].mean() < 0.2 < stop[(p >= 0.2) & (p < 0.5)].mean() < 0.5`,
  'ML09 ml09-e-softmax': `assert np.allclose(softmax(np.array([2.0, 1.0, 0.0])), np.exp([2, 1, 0]) / np.exp([2, 1, 0]).sum())
# A number added to every score changes nothing; doubling the gaps does.
assert np.allclose(softmax(np.array([7.0, 6.0, 5.0])), softmax(np.array([2.0, 1.0, 0.0])))
assert softmax(np.array([4.0, 2.0, 0.0]))[0] > softmax(np.array([2.0, 1.0, 0.0]))[0]
# Two classes, the first at 0: the sigmoid.
assert all(np.isclose(softmax(np.array([0.0, v]))[1], 1 / (1 + np.exp(-v))) for v in (-3.0, 0.0, 1.5))
assert X.shape == (120, 2) and model[-1].coef_.shape == (3, 2)
assert np.allclose(softmax(z), model.predict_proba(book)[0], atol=1e-9)
assert model.predict(book)[0] == model.classes_[z.argmax()] == "cook"
assert model.score(X, kind) > 0.8
# Something like none of the three still adds up to 100%, and is given to one of them with confidence.
odd = model.predict_proba([[40.0, 1.0]])[0]
assert np.isclose(odd.sum(), 1) and odd.max() > 0.9`,
};
