/** DL18's checks (tests/support/python-checks.ts says what they are). */
export const DL18: Record<string, string> = {
  'DL18 dl18-e-block': `# Other texts, both orders, as close; the names are torch's own; what a token holds before the mixing changes no other token's feed-forward part.
for norm_first, ours in results.items():
    theirs = nn.TransformerEncoderLayer(32, 4, 128, dropout=0.0, activation="relu", layer_norm_eps=1e-5, batch_first=True, norm_first=norm_first)
    theirs.load_state_dict(ours.state_dict())
    for _ in range(5):
        some = 3 * torch.randn(3, 9, 32)
        assert torch.allclose(ours(some), theirs(some), atol=1e-4), norm_first
    moved = x.clone()
    moved[:, 0] += 1
    assert torch.equal(ours.feed(moved)[:, 1:], ours.feed(x)[:, 1:])`,
  'DL18 dl18-e-alike': `# Whatever the start. And the comparison the text tells of: six layers, eight digits the other way round, with the shortcut and without.
for seed in range(1, 4):
    for shortcut in (True, False):
        torch.manual_seed(seed)
        x = torch.randn(8, 10, 32)
        with torch.inference_mode():
            for depth in range(1, 13):
                x = Block(32, 4, 128, shortcut)(x)
                assert depth < 2 or (alike(x) < 0.6 if shortcut else alike(x) > 0.95), (seed, depth, shortcut)

import numpy as np
def learns(shortcut):
    torch.manual_seed(0)
    rng = np.random.default_rng(0)
    embed, out = nn.Embedding(7, 32), nn.Linear(32, 6)
    slower = 10000 ** (torch.arange(0, 32, 2) / 32)
    a = torch.arange(8)[:, None] / slower
    code = torch.stack([a.sin(), a.cos()], 2).reshape(8, 32)
    blocks = [Block(32, 4, 128, shortcut) for _ in range(6)]
    weights = [p for part in (embed, out, *blocks) for p in part.parameters()]
    optimizer = torch.optim.Adam(weights, lr=0.003)
    def says(words):
        y = embed(words) + code
        for block in blocks:
            y = block(y)
        return out(y)
    for _ in range(200):
        words = torch.tensor(rng.integers(0, 6, (64, 8)))
        loss = nn.CrossEntropyLoss()(says(words).reshape(-1, 6), words.flip(1).reshape(-1))
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    words = torch.tensor(rng.integers(0, 6, (300, 8)))
    with torch.inference_mode():
        return (says(words).argmax(2) == words.flip(1)).all(1).float().mean().item()
assert learns(True) > 0.95 and learns(False) < 0.05`,
  'DL18 dl18-e-write': `# Read whole or a token at a time, the same: what comes later is never heard.
assert share > 0.98, share
with torch.inference_mode():
    whole = model(text[:20, :-1])
    for count in (1, 5, 12):
        assert torch.allclose(model(text[:20, :count]), whole[:, :count], atol=1e-3), count
assert (wrote[:, :LENGTH + 1] == text[:, :LENGTH + 1]).all() and wrote.shape == text.shape`,
  'DL18 dl18-e-size': `# The text's formulas, at other sizes too; and a decoder's earlier words do not hear its later ones, but hear the whole message.
for wide, heads, hidden in [(256, 4, 1024), (64, 2, 100)]:
    a, f = 4 * (wide * wide + wide), (wide + 1) * hidden + (hidden + 1) * wide
    assert count(nn.TransformerEncoderLayer(wide, heads, hidden, dropout=0.0, batch_first=True)) == a + f + 4 * wide
    assert count(nn.TransformerDecoderLayer(wide, heads, hidden, dropout=0.0, batch_first=True)) == 2 * a + f + 6 * wide
first = decoder(reply, memory, tgt_mask=later)
moved, other = reply.clone(), memory.detach().clone()
moved[:, 3] += torch.randn(128)
other[:, 6] += 5 * torch.randn(128)
assert torch.allclose(decoder(moved, memory, tgt_mask=later)[:, :3], first[:, :3], atol=1e-5)
assert not torch.allclose(decoder(reply, other, tgt_mask=later)[:, 0], first[:, 0], atol=1e-3)`,
};
