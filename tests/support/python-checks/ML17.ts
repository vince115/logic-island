/** ML17's checks (tests/support/python-checks.ts says what they are). */
export const ML17: Record<string, string> = {
  'ML17 ml17-e-agglom': `# The whole tree: n − 1 merges whose heights never fall, the page's heights (src/lib/ml/density.ts) among them.
assert len(model.distances_) == n - 1 and (np.diff(model.distances_) >= 0).all()
assert np.allclose(model.distances_[[0, 21, 22]], [0.12806, 1.28659, 1.93582], atol=1e-5)
# The river road chains old town and the station: cut into three, the westmost hill shop (row 21) stands alone.
cut3 = AgglomerativeClustering(n_clusters=3, linkage="single").fit_predict(X)
assert sorted(np.bincount(cut3).tolist()) == [1, 4, 19] and (cut3 == cut3[20]).sum() == 1`,
  'ML17 ml17-e-linkage': `# Ward finds the three districts, the river road with the station; average has the highest silhouette, single the lowest.
groups = {a: set(ward[area == a].tolist()) for a in set(area.tolist())}
assert all(len(g) == 1 for g in groups.values()) and groups["river"] == groups["station"]
assert len(groups["old"] | groups["hill"] | groups["station"]) == 3
sil = {l: silhouette_score(X, AgglomerativeClustering(n_clusters=3, linkage=l).fit_predict(X)) for l in ["single", "complete", "average", "ward"]}
assert max(sil, key=sil.get) == "average" and min(sil, key=sil.get) == "single"`,
  'ML17 ml17-e-dbscan': `# eps 1 finds the two banks (one north check-in is noise) and leaves 12 of the 15 scattered ones as noise.
assert set(labels[bank == "north"].tolist()) == {0, -1} and (labels[bank == "north"] == -1).sum() == 1
assert set(labels[bank == "south"].tolist()) == {1} and (labels[bank == "scattered"] == -1).sum() == 12
# Larger joins the banks; smaller breaks them up.
assert len(set(DBSCAN(eps=1.4, min_samples=5).fit_predict(X).tolist()) - {-1}) == 1
assert len(set(DBSCAN(eps=0.5, min_samples=5).fit_predict(X).tolist()) - {-1}) > 2`,
  'ML17 ml17-e-kdist': `# A point is a core point exactly when its k-distance is at most eps; the median is the page's.
from sklearn.cluster import DBSCAN
core = DBSCAN(eps=1.0, min_samples=5).fit(X).core_sample_indices_
assert (k_distance <= 1.0).sum() == len(core) == 118
assert abs(np.median(k_distance) - 0.4111) < 1e-3`,
  'ML17 ml17-e-compare': `# Only DBSCAN follows both moons; single linkage spends its one cut on the farthest stray point.
scores = {name: adjusted_rand_score(truth, model.fit_predict(X)[:300]) for name, model in methods.items()}
assert scores["DBSCAN"] == 1.0 and scores["k-means"] < 0.5 and scores["ward"] < 0.8 and scores["single"] < 0.1
assert (methods["DBSCAN"].fit_predict(X)[300:] == -1).sum() == 9
assert sorted(np.bincount(methods["single"].fit_predict(X)).tolist()) == [1, 314]`,
};
