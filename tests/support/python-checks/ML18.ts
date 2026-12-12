/** ML18's checks (tests/support/python-checks.ts says what they are). */
export const ML18: Record<string, string> = {
  'ML18 ml18-e-direction': `# No direction beats PC1, perpendicular ones share the whole variance, and the page's variances are these.
def along(a):
    return (centred @ np.array([np.cos(np.radians(a)), np.sin(np.radians(a))])).var(ddof=1)
assert max(along(a) for a in range(180)) <= model.explained_variance_[0] + 1e-9
assert abs(along(25) + along(115) - total) < 1e-9 and abs(model.explained_variance_.sum() - total) < 1e-9
assert np.allclose([along(0), along(25), along(90), along(115)], [23.520, 28.225, 5.679, 0.973], atol=1e-3)`,
  'ML18 ml18-e-scale': `# Unscaled, PC1 is the seconds alone; standardized, four columns carry it about equally.
raw, fair = PCA().fit(beans), PCA().fit(StandardScaler().fit_transform(beans))
assert abs(raw.components_[0][5]) > 0.999 and raw.explained_variance_ratio_[0] > 0.999
assert (np.abs(fair.components_[0][[0, 1, 2, 5]]) > 0.44).all() and (np.abs(fair.components_[0][[3, 4]]) < 0.25).all()
assert 250 < beans["seconds"].max() - beans["seconds"].min() < 320`,
  'ML18 ml18-e-keep': `# The page's shares, and the fewest components for 99%.
assert np.allclose(model.explained_variance_ratio_, [0.63671, 0.27798, 0.03882, 0.02743, 0.01339, 0.00566], atol=1e-5)
assert PCA(n_components=0.99).fit(Z).n_components_ == 5
# The average squared distance to the rebuilt rows is what was left out, out of 6.
for k, error in [(1, 2.1797), (2, 0.5118), (3, 0.2789), (6, 0.0)]:
    p = PCA(n_components=k).fit(Z)
    assert abs(((Z - p.inverse_transform(p.transform(Z))) ** 2).sum(axis=1).mean() - error) < 1e-4`,
  'ML18 ml18-e-project': `# The scores and loadings the page shows; light roasts lie to the right, dark ones to the left.
assert np.allclose(scores.iloc[19], [4.019, 1.975], atol=1e-3) and abs(scores.PC1[59] + 1.250) < 1e-3
assert np.allclose(model.components_[0], [0.496, -0.490, -0.449, 0.237, 0.140, -0.486], atol=1e-3)
assert np.allclose(model.components_[1][[3, 4]], [0.637, 0.701], atol=1e-3)
assert scores.PC1[roast == "light"].min() > scores.PC1[roast == "dark"].max()
# Row 20 rebuilt from two components, in its own units.
back = StandardScaler().fit(beans).inverse_transform(model.inverse_transform(model.transform(Z)))[19]
assert np.allclose(back[[0, 3, 5]], [8.84, 7.60, 542.55], atol=0.01)`,
  'ML18 ml18-e-digits': `# More components never rebuild worse, and 20 of the 64 cost little accuracy.
def rebuild_error(k):
    p = PCA(n_components=k).fit(X_train)
    return ((X_test - p.inverse_transform(p.transform(X_test))) ** 2).mean()
found = [rebuild_error(k) for k in [2, 10, 20, 40, 64]]
assert all(a > b for a, b in zip(found, found[1:])) and found[-1] < 1e-9
def score(k):
    return make_pipeline(PCA(n_components=k), StandardScaler(), LogisticRegression(max_iter=2000)).fit(X_train, y_train).score(X_test, y_test)
assert score(2) < 0.65 and score(10) > 0.9 and abs(score(20) - accuracy) < 0.03`,
};
