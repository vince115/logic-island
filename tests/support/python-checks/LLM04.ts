/** LLM04: what its examples must be true of (see ../python-checks.ts). */
export const LLM04: Record<string, string> = {
  'LLM04 llm04-e-forward': `
n = norm(x)
assert np.allclose(n.mean(1), 0) and np.allclose(n.std(1), 1, atol=1e-4)
assert x.shape == (3, 4) and scores.shape == shares.shape == (3, 6) and (shares > 0).all()
def by_hand(tokens, causal):                                         # the same block, one position and one number at a time
    v = [np.array(EMBED[t], dtype=float) for t in tokens]
    one = lambda a: (a - a.mean()) / np.sqrt(((a - a.mean()) ** 2).mean() + 1e-5)
    u, out = [one(a) for a in v], []
    for i in range(len(v)):
        seen = range(i + 1) if causal else range(len(v))             # leaving positions out is what minus infinity does
        e = [np.exp((u[i] @ QUERY)[0] * (u[j] @ KEY)[0]) for j in seen]
        h = v[i] + sum(w / sum(e) * np.array([u[j][0], u[j][1], 0, 0]) for w, j in zip(e, seen))
        h = h + np.maximum(one(h), 0) * 0.5
        out.append(one(h) @ HEAD)
    return np.array(out)
for words in (["〈開始〉", "早上", "喝", "咖啡"], ["〈開始〉", "晚上", "喝", "茶"]):
    for causal in (True, False):
        assert np.allclose(logits(words, causal), by_hand(words, causal))
seen = attention(norm(np.array([EMBED[t] for t in ("早上", "喝", "茶")], dtype=float)), True)
assert (np.triu(seen, 1) == 0).all() and np.allclose(seen.sum(1), 1)
assert np.allclose(softmax(scores + 100), shares)                    # only the differences count
`,
  'LLM04 llm04-e-mask': `
assert same(True) == [True, True, True, False] and same(False) == [False] * 4
start = ["〈開始〉", "早上", "喝"]
for word in WORDS[:-1]:                                              # whatever comes next, and with nothing after it
    assert np.allclose(logits(start + [word])[:3], logits(start))
for word in ("咖啡", "茶"):                                            # without the mask 喝 sees the drink (a second 早上 would change nothing)
    assert not np.allclose(logits(start + [word], False)[2], logits(start, False)[2])
`,
  'LLM04 llm04-e-loss': `
for words in (["早上", "喝", "咖啡"], ["早上", "喝", "茶"], ["晚上", "喝", "茶"]):
    s, answers = logits(["〈開始〉"] + words), [WORDS.index(w) for w in words + ["〈結束〉"]]
    each = np.logaddexp.reduce(s, axis=1) - s[np.arange(4), answers]
    assert (each > 0).all() and np.allclose(each, -np.log(softmax(s)[np.arange(4), answers]))
    for i in range(1, 4):                                            # one pass gives what a pass for each question gives
        assert np.allclose(logits((["〈開始〉"] + words)[:i])[-1], s[i - 1])
coffee, tea = (softmax(logits(["〈開始〉", "早上", "喝"]))[2][WORDS.index(w)] for w in ("咖啡", "茶"))
assert coffee > tea
`,
  'LLM04 llm04-e-generate': `
assert write(["〈開始〉"], np.argmax) == "〈開始〉 早上 喝 咖啡（寫完）"
assert write(["〈開始〉", "晚上"], np.argmax) == "〈開始〉 晚上 喝 茶（寫完）"
assert write(["〈開始〉"], lambda row: 2, most=5) == "〈開始〉" + " 喝" * 5 + "（到達上限）"
row, many = softmax(logits(["〈開始〉", "早上", "喝"])[-1]), np.random.default_rng(1)
drawn = np.bincount([int(np.searchsorted(row.cumsum(), many.random())) for _ in range(20000)], minlength=6) / 20000
assert np.allclose(drawn, row, atol=0.02)                            # the draw follows the shares
`,
};
