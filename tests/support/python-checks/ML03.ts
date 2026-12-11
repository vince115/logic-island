/** ML03's checks (tests/support/python-checks.ts says what they are). */
export const ML03: Record<string, string> = {
  'ML03 ml03-e-look': `
assert df.shape == (24, 5)
assert df["day"].nunique() == 22
assert repeated.tolist() == [10, 24]
# What is marked repeats an earlier row, cell for cell; the first one is not marked.
assert df.iloc[9].tolist() == df.iloc[8].tolist() and df.iloc[23].tolist() == df.iloc[16].tolist()
# The missing cells are what turns visitors into floats.
assert (df.index[df["visitors"].isna()] + 1).tolist() == [5, 20]
assert df["visitors"].dtype == float and df["sales"].dtype == int
assert df["visitors"].dropna().astype(int).eq(df["visitors"].dropna()).all()
assert df["weather"].value_counts().to_dict() == {"晴": 16, "雨": 6, "晴天": 2}
`,
  'ML03 ml03-e-center': `
import math
assert abs(np.mean(cups) - 15) < 1e-9 and abs(np.mean(typo) - 47.4) < 1e-9
# The median and the IQR do not move; the mean and the standard deviation do.
assert np.median(cups) == np.median(typo) == 15
assert np.quantile(cups, [0.25, 0.75]).tolist() == np.quantile(typo, [0.25, 0.75]).tolist() == [14, 16]
assert np.std(typo) > 30 * np.std(cups)
# The definitions: NumPy and pstdev divide by n, pandas and stdev by n - 1.
assert abs(np.std(cups) - math.sqrt(20 / 5)) < 1e-9 and abs(statistics.pstdev(cups) - np.std(cups)) < 1e-9
assert abs(pd.Series(cups).std() - math.sqrt(20 / 4)) < 1e-9 and abs(statistics.stdev(cups) - np.std(cups, ddof=1)) < 1e-9
assert abs(pd.Series(cups).describe()["std"] - np.std(cups, ddof=1)) < 1e-9
# pandas and NumPy interpolate linearly, as the page does; statistics does not by default.
assert pd.Series(cups).quantile([0.25, 0.75]).tolist() == np.quantile(cups, [0.25, 0.75]).tolist()
assert statistics.quantiles(cups, n=4) != statistics.quantiles(cups, n=4, method="inclusive")
assert np.quantile([10, 20, 30, 40], 0.25) == 17.5
assert math.isnan(np.std([1.0, np.nan])) and not math.isnan(pd.Series([1.0, 2.0, np.nan]).std())
`,
  'ML03 ml03-e-dist': `
assert visitors.shape == sales.shape == (24,)
known = visitors[~np.isnan(visitors)]
assert known.shape == (22,)
assert np.histogram(known, bins=4)[0].tolist() == [16, 3, 2, 1]
# Four bins only go down; ten show a gap, which is only a dip with eight or twelve.
assert np.histogram(known, bins=10)[0].tolist() == [6, 9, 2, 0, 2, 2, 0, 0, 0, 1]
assert np.histogram(known, bins=8)[0].tolist()[:5] == [8, 8, 1, 2, 2]
assert np.histogram(known, bins=12)[0].tolist()[:7] == [5, 9, 2, 1, 1, 1, 2]
assert odd_visitors == [(21, 118)]
assert odd_sales == [(12, 34200), (21, 14900)]
q1, median, q3 = np.nanquantile(visitors, [0.25, 0.5, 0.75])
assert (q1, median, q3) == (33.25, 37, 49.75)
assert np.mean(sales) > np.quantile(sales, 0.75) > np.median(sales) == 4390
# The standard deviations the text quotes: the page's (n) and pandas' (n - 1).
assert abs(known.std() - 21.43) < 0.005 and abs(known.std(ddof=1) - 21.93) < 0.005
# Without row 12 the mean and the sd fall, the median stays.
rest = np.delete(sales, 11)
assert abs(rest.mean() - 5251.3) < 0.05 and abs(rest.std() - 2623.07) < 0.005 and np.median(rest) == 4390
# Row 12's money per visitor does not fit; row 21's does.
each = sales / visitors
usual = np.delete(each, 11)
assert each[11] > 1200 and 112 < np.nanmin(usual) and np.nanmax(usual) < 127
`,
  'ML03 ml03-e-corr': `
assert len(df) == 24 and holiday.sum() == 6
def corr(table, a, b): return table[a].corr(table[b])
# One row hides an almost perfect line.
assert corr(df, "visitors", "sales") < 0.3 and corr(df.drop(index=12), "visitors", "sales") > 0.99
# A clear arch with r near 0: the warm middle has the most tables, both ends few.
assert abs(corr(df, "temp", "terrace")) < 0.05
middle = df["temp"].between(23, 27)
assert df.loc[middle, "terrace"].min() > df.loc[(df["temp"] < 20) | (df["temp"] > 31), "terrace"].max()
# The common cause: high over all days, close to 0 in each kind of day.
assert corr(df, "books", "coffee") > 0.9
assert abs(corr(df[~holiday], "books", "coffee")) < 0.15 and abs(corr(df[holiday], "books", "coffee")) < 0.15
assert df.loc[holiday, ["books", "coffee"]].min().gt(df.loc[~holiday, ["books", "coffee"]].max()).all()
# r is the definition the text works by hand.
assert abs(pd.Series([1, 2, 3]).corr(pd.Series([2, 4, 3])) - 0.5) < 1e-9
`,
  'ML03 ml03-e-group': `
assert raw["mean"].idxmax() == "雨" and raw["median"].idxmin() == "雨"
assert fixed["mean"].idxmin() == weekdays["mean"].idxmin() == "雨"
assert fixed["count"].tolist() == [16, 5] and weekdays["count"].tolist() == [11, 4]
assert df.loc[df["day"] == 11, "weather"].tolist() == ["雨"] and df["sales"].max() == 34200
# The fair comparison shows a smaller gap.
gap = lambda t, s: t.loc["晴", s] - t.loc["雨", s]
assert 0 < gap(weekdays, "mean") < gap(fixed, "mean") and 0 < gap(weekdays, "median") < gap(fixed, "median")
holidays = clean[clean["type"] == "假日"]["weather"].value_counts()
assert holidays["晴"] == 5 and holidays["雨"] == 1
`,
  'ML03 ml03-e-summary': `
assert copies == [10, 24] and gaps == [5, 20]
assert odd.index.tolist() == [12, 21] and wrong == [12]
assert len(clean) == 21 and set(clean["weather"]) == {"晴", "雨"}
assert 21 in clean.index and not clean.index.isin([10, 12, 24]).any()
# The original table is untouched.
assert len(df) == 24 and "晴天" in set(df["weather"])
assert abs(median["平日"] - 4080) < 1e-9 and abs(median["假日"] - 8015) < 1e-9
assert abs(r - 0.996) < 0.0005 and int(clean["visitors"].notna().sum()) == 19
`,
};
