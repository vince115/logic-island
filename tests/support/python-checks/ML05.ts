/** ML05's checks (tests/support/python-checks.ts says what they are). */
export const ML05: Record<string, string> = {
  'ML05 ml05-e-formula': `line = fit(days, people)
assert np.allclose(line, (3, 4)) and np.allclose((slope, intercept), (7, -4))
assert model.coef_.shape == (1,) and np.allclose([model.coef_[0], model.intercept_], line)
def mse(a, b):
    return ((a * days + b - people) ** 2).mean()
# The bowl in the text, the flat line's 20, and R² = 1 - 2 / 20 = r².
assert np.allclose([mse(s, 4) for s in (1, 2, 2.5, 3, 3.5, 4)], [46, 13, 4.75, 2, 4.75, 13])
assert np.isclose(mse(0, 13), 20) and np.isclose(mse(-3, 22), 74)
assert np.isclose(model.score(days.reshape(-1, 1), people), 0.9)
assert np.isclose(np.corrcoef(days, people)[0, 1] ** 2, 0.9)
# No line nearby does better, and the best one goes through the two means.
assert all(mse(3 + a, 4 + b) > 2 for a in (-0.1, 0, 0.1) for b in (-0.1, 0, 0.1) if a or b)
assert np.isclose(3 * days.mean() + 4, people.mean())
# A single feature must be a column (the quiz too).
try:
    LinearRegression().fit(days, people)
    refused = False
except ValueError:
    refused = True
assert refused`,
  'ML05 ml05-e-descent': `assert mse(0, 0) == 189 and np.allclose(gradient(0, 0), (-90, -26))
assert np.allclose(nudge, gradient(0, 0), atol=0.05)
assert np.allclose(descend(0.01, 1), (0.9, 0.26))
assert np.allclose(descend(0.01, 5000), (3, 4), atol=1e-3)
losses = [mse(*descend(0.01, n)) for n in range(30)]
assert all(b < a for a, b in zip(losses, losses[1:]))
# Too large a rate: the error grows, and more steps only make it worse.
assert mse(*descend(0.1, 10)) > mse(*descend(0.1, 5)) > mse(0, 0)`,
  'ML05 ml05-e-multiple': `assert X_train.shape == (75, 3) and X_test.shape == (25, 3)
assert names.tolist() == ["list", "age", "state_used", "state_worn"]
plain = make_pipeline(make_column_transformer(
    ("passthrough", ["list", "age"]), (OneHotEncoder(drop="first"), ["state"])),
    LinearRegression()).fit(X_train, y_train)
# Close to the rule that made the prices, and not exactly it.
for got, rule, near in zip(plain[-1].coef_, [0.35, -8, -30, -80], [0.03, 1.5, 10, 10]):
    assert 0 < abs(got - rule) < near
# Scaling changes the number features' weights, not the predictions.
assert np.allclose(plain.predict(X_test), model.predict(X_test))
assert np.allclose(model[-1].coef_[2:], plain[-1].coef_[2:])
spread = X_train[["list", "age"]].std(ddof=0)
assert np.allclose(model[-1].coef_[:2], plain[-1].coef_[:2] * spread)
assert abs(plain[-1].coef_[0]) < abs(plain[-1].coef_[1])
assert abs(model[-1].coef_[0]) > abs(model[-1].coef_[1])
assert model.score(X_test, y_test) > 0.8
# Another reference category: other weights, the same predictions.
other = make_pipeline(make_column_transformer(
    ("passthrough", ["list", "age"]), (OneHotEncoder(drop=["worn"]), ["state"])),
    LinearRegression()).fit(X_train, y_train)
assert np.allclose(other.predict(X_test), plain.predict(X_test))
assert not np.allclose(other[-1].coef_, plain[-1].coef_)`,
  'ML05 ml05-e-metrics': `assert X_train.shape == (75, 3) and X_test.shape == (25, 3)
def r2(columns):
    model = LinearRegression().fit(X_train[:, columns], y_train)
    return model.score(X_test[:, columns], y_test)
guess = DummyRegressor().fit(X_train, y_train)
assert np.allclose(guess.predict(X_test), y_train.mean())
assert -0.2 < guess.score(X_test, y_test) < 0
assert r2([2]) < guess.score(X_test, y_test) < 0.5 < r2([0]) < r2([0, 1]) < 1
# R² by its definition: against the test rows' own mean.
said = LinearRegression().fit(X_train, y_train).predict(X_test)
by_hand = 1 - ((y_test - said) ** 2).mean() / ((y_test - y_test.mean()) ** 2).mean()
assert np.isclose(by_hand, r2_score(y_test, said))
assert r2_score(y_test, np.full(25, y_test.mean())) == 0
# One more feature never raises the training error, however useless it is.
def train_mse(columns):
    model = LinearRegression().fit(X_train[:, columns], y_train)
    return mean_squared_error(y_train, model.predict(X_train[:, columns]))
assert train_mse([0, 1, 2]) <= train_mse([0, 1]) + 1e-9`,
  'ML05 ml05-e-twins': `assert len(pages) == len(thick) == len(said) == 20 and both.shape == (40, 2)
assert np.corrcoef(p, mm)[0, 1] > 0.99
# Alone the weight is steady; together the two swing, even to the wrong sign; the prediction barely moves.
assert all(abs(v - 0.8) < 0.1 for v in pages_only)
assert min(pages) < 0 and np.std(pages) > 5 * np.std(pages_only)
assert min(thick) < 0 < max(thick)
assert np.ptp(said) < 15 and abs(np.mean(said) - (50 + 0.8 * 300)) < 5`,
};
