/** ML02's checks (tests/support/python-checks.ts says what they are). */
export const ML02: Record<string, string> = {
  'ML02 ml02-e-array': `
assert price.shape == qty.shape == (3,) and price.dtype == np.int64
assert (price * qty).tolist() == amount and (price * qty).sum() == sum(amount) == 3480
assert prices * 2 == prices + prices and len(prices * 2) == 6 and (price * 2).shape == (3,)
assert np.array([360, 279.5]).dtype == np.float64
whole = np.array([1, 2])
whole[0] = 3.9
assert whole.tolist() == [3, 2]
whole = np.array([1, 2], dtype=float)
whole[0] = 3.9
assert whole[0] == 3.9
`,
  'ML02 ml02-e-slice': `
assert qty.tolist() == [[5, 3, 2], [6, 4, 1], [9, 12, 4], [8, 10, 6]]
assert np.shares_memory(qty, weekend) and not np.shares_memory(qty, picked)
assert not np.shares_memory(qty, qty[2:].copy())
assert qty.sum(axis=0).shape == (3,) and qty.sum(axis=1).shape == (4,)
assert qty[2, 1] == 12 and mask.shape == qty.shape and mask.dtype == bool and mask.sum() == 4
plain = [5, 6, 9, 8]
part = plain[2:]
part[0] = 0
assert plain == [5, 6, 9, 8]
`,
  'ML02 ml02-e-broadcast': `
assert amount.shape == points.shape == (4, 3) and column.shape == (4, 1)
assert amount.tolist() == [[q * p for q, p in zip(row, price.tolist())] for row in qty.tolist()]
assert amount.sum(axis=0).argmax() == 0 and qty.sum(axis=0).argmax() == 1
for left, right in [((4, 3), ()), ((4, 3), (3,)), ((4, 3), (4, 1)), ((4, 1), (3,))]:
    assert np.broadcast_shapes(left, right) == (4, 3)
for left, right in [((4, 3), (4,)), ((4, 3), (2, 3)), ((4, 3), (1, 4))]:
    try:
        np.broadcast_shapes(left, right)
    except ValueError:
        continue
    assert False, (left, right)
square, rate = qty[:3], np.array([1, 2, 3])
assert (square * rate)[:, 1].tolist() == (square[:, 1] * 2).tolist()
assert (square * rate).tolist() != (square * rate.reshape(-1, 1)).tolist()
assert rate.reshape(-1, 1).shape == (3, 1)
`,
  'ML02 ml02-e-dataframe': `
assert df.shape == (12, 6) and df["amount"].sum() == 23660
assert df["visitors"].dtype == float and df["visitors"].isna().sum() == 2
assert pd.read_csv(io.StringIO("a\\n1\\n2\\n"))["a"].dtype == "int64"
assert len(df.loc[6:8]) == 3 and len(df.iloc[6:8]) == 2
assert big_kids.index.tolist() == [7, 10] and big_kids.iloc[0]["day"] == "Sat"
for label in (0, 1):
    try:
        big_kids.loc[label]
    except KeyError:
        continue
    assert False, label
for wrong, error in [('df[df["qty"] >= 8 and df["kind"] == "kids"]', ValueError), ('df[df["qty"] >= 8 & df["kind"] == "kids"]', TypeError)]:
    try:
        eval(wrong)
    except error:
        continue
    assert False, wrong
before = df["qty"].tolist()
part = df[df["kind"] == "kids"]
part["qty"] = 0
assert df["qty"].tolist() == before
import warnings
with warnings.catch_warnings(record=True) as seen:
    warnings.simplefilter("always")
    df[df["kind"] == "kids"]["qty"] = 0
assert [w.category.__name__ for w in seen] == ["ChainedAssignmentError"] and df["qty"].tolist() == before
df.loc[df["kind"] == "kids", "qty"] = 0
assert df["qty"].tolist() == [5, 0, 2, 6, 0, 1, 9, 0, 4, 8, 0, 6]
`,
  'ML02 ml02-e-groupby': `
import numpy as np
assert df.index[df["visitors"].isna()].tolist() == [4, 11]
assert abs(skipped["kids"] - 64 / 3) < 0.005 and skipped.idxmax() == "kids"
assert filled["kids"] == 16 and filled.idxmax() == "novel"
assert (groups.size() - groups["visitors"].count()).to_dict() == {"kids": 1, "novel": 0, "travel": 1}
assert groups["amount"].mean().to_dict() == {"kids": 2030, "novel": 2520, "travel": 1365}
assert table["amount"].idxmax() == 1 and table["qty"].idxmax() == 0
assert abs(std - 3.3530) < 1e-4 and abs(df["qty"].std(ddof=0) - df["qty"].to_numpy().std()) < 1e-12
assert df["visitors"].mean() == 15.5 and np.isnan(df["visitors"].to_numpy().mean()) and np.nanmean(df["visitors"].to_numpy()) == 15.5
assert not (df["visitors"] == np.nan).any()
gap = pd.DataFrame({"k": ["a", None], "v": [1, 2]})
assert gap.groupby("k").size().to_dict() == {"a": 1}
assert pd.read_csv(io.StringIO("v,w\\nNA,1\\nNaN,1\\n,1\\n"))["v"].isna().all()
`,
  'ML02 ml02-e-efficiency': `
assert len(looped) == n and calls == 0
assert vector.dtype == np.float64 and vector.nbytes == 8 * n
assert list_bytes > 2 * price.nbytes
seen = []
def counted(p, q):
    seen.append(p)
    return p * q
def count(work):
    seen.clear()
    work()
    return len(seen)
import pandas as pd
assert count(lambda: [counted(p, q) for p, q in zip(prices, qtys)]) == n
assert count(lambda: np.vectorize(counted, otypes=[float])(price, qty)) == n
assert count(lambda: pd.Series(price).apply(lambda p: counted(p, 2))) == n
assert (np.array([100], dtype=np.int8) * 2).tolist() == [-56]
`,
};
