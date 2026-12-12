/** ML16's checks (tests/support/python-checks.ts says what they are). */
export const ML16: Record<string, string> = {
  'ML16 ml16-e-lloyd': `# The loop is Lloyd's algorithm: KMeans from the same start agrees on the labels, the rounds and the centers.
assert (km.labels_ == labels).all() and rounds == km.n_iter_ == 8
assert np.allclose(km.cluster_centers_, centers) and np.isclose(km.inertia_, ((Z - centers[labels]) ** 2).sum())
# Three regulars as the start still find the three kinds: one cluster for each.
assert sorted(np.bincount(labels).tolist()) == [20, 30, 30]
assert all(len(set(kind[labels == k])) == 1 for k in range(3))`,
  'ML16 ml16-e-scale': `# Raw, spending decides: browsers and regulars share a cluster and the collectors are cut; standardized, the kinds come back.
raw = KMeans(n_clusters=3, n_init=10, random_state=0).fit_predict(X)
assert len(set(raw[kind == "browser"]) | set(raw[kind == "regular"])) == 1 and len(set(raw[kind == "collector"])) == 2
Z = StandardScaler().fit_transform(X)
std = KMeans(n_clusters=3, n_init=10, random_state=0).fit_predict(Z)
assert all(len(set(std[kind == k])) == 1 for k in ["browser", "regular", "collector"]) and len(set(std)) == 3`,
  'ML16 ml16-e-elbow': `# Inertia falls with every k; the biggest drops end at 3, where the silhouette is highest.
from sklearn.metrics import silhouette_score
fits = {k: KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z) for k in range(1, 9)}
inertia = [fits[k].inertia_ for k in range(1, 9)]
assert all(a > b for a, b in zip(inertia, inertia[1:]))
assert inertia[1] - inertia[2] > 10 * (inertia[2] - inertia[3])
sil = {k: silhouette_score(Z, fits[k].labels_) for k in range(2, 9)}
assert max(sil, key=sil.get) == 3`,
  'ML16 ml16-e-init': `# Some random starts stop far from the best; k-means++ (greedy, as scikit-learn has it) never does here.
random_ends = [KMeans(n_clusters=3, init="random", n_init=1, random_state=s).fit(Z).inertia_ for s in range(20)]
plus_ends = [KMeans(n_clusters=3, init="k-means++", n_init=1, random_state=s).fit(Z).inertia_ for s in range(20)]
assert min(random_ends) == min(plus_ends) and max(random_ends) > 4 * min(random_ends)
assert max(plus_ends) - min(plus_ends) < 1e-9
assert abs(best_of_10.inertia_ - min(plus_ends)) < 1e-9`,
  'ML16 ml16-e-shapes': `# Two straight-cut halves of the circles agree with the truth no better than chance; blobs perfectly.
from sklearn.metrics import adjusted_rand_score
scores = {name: adjusted_rand_score(t, KMeans(n_clusters=2, n_init=10, random_state=0).fit_predict(X)) for name, (X, t) in shapes.items()}
assert scores["blobs"] == 1.0 and abs(scores["circles"]) < 0.02 and 0.1 < scores["moons"] < 0.5
# More starts do not help the circles: the cut is a straight line whatever the start.
X, t = shapes["circles"]
assert abs(adjusted_rand_score(t, KMeans(n_clusters=2, n_init=50, random_state=3).fit_predict(X))) < 0.02`,
};
