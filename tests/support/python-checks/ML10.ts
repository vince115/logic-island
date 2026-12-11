/** ML10's checks (tests/support/python-checks.ts says what they are). */
export const ML10: Record<string, string> = {
  'ML10 ml10-e-bayes': `assert abs(posterior(0.4, 12 / 16, 3 / 24) - 12 / 15) < 1e-12
# The likelihood is not the posterior, and the word always multiplies the odds by 6.
for p in [0.05, 0.2, 0.4, 0.6]:
    q = posterior(p, in_spam, in_ham)
    assert abs(q / (1 - q) - 6 * p / (1 - p)) < 1e-9
assert abs(posterior(0.05, in_spam, in_ham) - 0.24) < 1e-9
# The quiz: 20 spam (10 with the word), 30 ham (5), then a prior of 10%.
assert abs(posterior(20 / 50, 10 / 20, 5 / 30) - 10 / 15) < 1e-9
assert abs(posterior(0.1, 1 / 2, 1 / 6) - 0.25) < 1e-9`,
  'ML10 ml10-e-bag': `assert X.shape == (4, 9) and X.sum() == sum(len(t.split()) for t in notes)
assert table.loc[0, "free"] == 2 and table.loc[0, "book"] == 1
assert table.loc[2].tolist() == table.loc[3].tolist() and notes[2] != notes[3]
assert new.shape == (1, 9) and new.sum() == 1
# The default keeps no word of a single character.
assert CountVectorizer().fit([text]).get_feature_names_out().tolist() == ["請問"]
assert len(CountVectorizer(tokenizer=str.split, token_pattern=None).fit([text]).vocabulary_) == 5
from collections import Counter
assert Counter("好看 不 貴".split()) == Counter("貴 不 好看".split())`,
  'ML10 ml10-e-hand': `assert n == 10 and len(vocabulary) == 10
assert counts["正常"].total() == 20 and counts["垃圾"].total() == 10
# By hand: the table of section 3, the smoothed ones of section 4, a word repeated, a word never seen.
assert abs(0.6 * 0.05 * 0.2 * 0.05 - 0.0003) < 1e-12 and abs(0.4 * 0.3 * 0.1 * 0.2 - 0.0024) < 1e-12
assert chance_of_spam("免費 書 活動", 0) == f"{0.0024 / 0.0027:.4f}"
assert chance_of_spam("免費 免費 活動", 0) == "0.9897" and chance_of_spam("免費 海報", 0) == "0.8000"
spam_score, ham_score = 0.4 * 4 / 20 * 3 / 20 * 1 / 20, 0.6 * 2 / 30 * 2 / 30 * 5 / 30
assert abs(spam_score - 0.0006) < 1e-12 and abs(ham_score - 0.000444) < 1e-6
assert chance_of_spam("免費 活動 明天", 1) == f"{spam_score / (spam_score + ham_score):.4f}" == "0.5745"
# Smoothed, the probabilities of the ten words still add up to 1.
for kind, count in counts.items():
    assert abs(sum((count[w] + 1) / (count.total() + 10) for w in vocabulary) - 1) < 1e-9
# scikit-learn's answer is the same.
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
bag = CountVectorizer(tokenizer=str.split, token_pattern=None)
rows = [(m, k) for k, t in texts.items() for m in t]
model = MultinomialNB(alpha=1).fit(bag.fit_transform([m for m, _ in rows]), [k for _, k in rows])
column = model.classes_.tolist().index("垃圾")
for m in ["免費 書 活動", "免費 活動 明天", "免費 抽獎 座談", "免費 海報"]:
    assert f"{model.predict_proba(bag.transform([m]))[0, column]:.4f}" == chance_of_spam(m, 1)`,
  'ML10 ml10-e-logs': `assert multiply(0.5, [0.01] * 200) == multiply(0.5, [0.012] * 200) == 0.0
assert 0 < multiply(0.5, [0.01] * 30) < multiply(0.5, [0.012] * 30)
# Adding logarithms agrees with multiplying while that still works, and keeps the order after.
for n in [3, 30]:
    for q in [0.01, 0.012]:
        assert abs(math.exp(add(0.5, [q] * n)) / multiply(0.5, [q] * n) - 1) < 1e-9
assert add(0.5, [0.01] * 200) < add(0.5, [0.012] * 200) < 0
assert abs(200 * math.log(0.01) + 921) < 0.1
# Section 3's message: ln -8.112 and -6.032, 8 times as likely. And the quiz.
assert abs(math.log(0.0003) + 8.112) < 5e-4 and abs(math.log(0.0024) + 6.032) < 5e-4
assert abs(math.exp(2.08) - 8) < 0.02
assert abs(1 / (1 + math.exp(-14.6 + 12.3)) - 10 / 11) < 0.001`,
  'ML10 ml10-e-copies': `assert X.shape == (2000, 3) and (X.sum(axis=1) == 4).all()
def result(copies):
    m = MultinomialNB().fit(X[::2] * copies, y[::2])
    p = m.predict_proba(X[1::2] * copies)
    return m.predict(X[1::2] * copies), p.max(axis=1).mean(), m.score(X[1::2] * copies, y[1::2])
(said1, sure1, right1), (said3, sure3, right3), (said10, sure10, right10) = [result(c) for c in [1, 3, 10]]
# The same answers, with ever more confidence: close to the truth once, far from it later.
assert (said1 == said10).mean() > 0.99 and abs(right1 - right10) < 0.005 and abs(right1 - right3) < 0.005
assert sure1 < sure3 - 0.1 and sure3 < sure10 - 0.05
assert abs(sure1 - right1) < 0.05 and sure10 > right10 + 0.2`,
  'ML10 ml10-e-pipeline': `assert model.classes_.tolist() == sorted(["正常", "垃圾"]) == ["垃圾", "正常"]
assert train["kind"][0] == "正常"            # the first in the data is not the first column
assert p.shape == (5, 2)
import numpy as np
assert np.allclose(p.sum(axis=1), 1)
assert [model.classes_[i] for i in p.argmax(axis=1)] == said.tolist()
assert model.score(test["text"], test["kind"]) == 0.8 and (test["kind"] == "正常").mean() == 0.6
# The vocabulary is the training messages' own.
words = set(" ".join(train["text"]).split())
assert set(model[0].get_feature_names_out()) == words and "名額" not in words
assert MultinomialNB().alpha == 1`,
};
