/** DL17's checks (tests/support/python-checks.ts says what they are). */
export const DL17: Record<string, string> = {
  'DL17 dl17-e-heads': `# The way there and back, and the parameters by the formula; a number of heads that does not divide the width is refused.
assert torch.equal(split(x).transpose(1, 2).reshape(B, T, C), x) and torch.equal(split(x)[:, 1], x[:, :, 16:32])
assert torch.allclose(shares.sum(-1), torch.ones(B, H, T), atol=1e-5)
for width, heads in [(64, 1), (64, 8), (768, 12)]:
    assert sum(p.numel() for p in nn.MultiheadAttention(width, heads, batch_first=True).parameters()) == 4 * width * (width + 1)
try:
    nn.MultiheadAttention(64, 7, batch_first=True)
    raise SystemExit("seven heads of 64 were taken")
except AssertionError:
    pass`,
  'DL17 dl17-e-position': `# The sine codes' products, and RoPE's scores, go by the distance alone; a turn keeps the length; every place has a code of its own.
codes = sine(torch.arange(60), 8)
products = codes @ codes.T
for away in range(5):
    assert torch.allclose(products.diagonal(away), products[0, away].expand(60 - away), atol=1e-10)
assert (codes[:, None] - codes).abs().sum(2).fill_diagonal_(1).min() > 0.01 and codes.abs().max() <= 1
for away in (-3, 0, 4):
    for p in (5, 17, 400):
        assert abs(score(p, p + away) - score(3, 3 + away)) < 1e-10
assert abs(turn(query, 123).norm().item() - query.norm().item()) < 1e-12`,
  'DL17 dl17-e-masks': `# The padded places may hold anything; a mask after the softmax leaves less than 1; the other function told the wrong way round sees what comes later, and gives 0 where nothing is left to see.
moved = x.clone()
moved[1, 3:] = 50 * torch.randn(2, 16)
for a, b in [(x, moved)]:
    one, two = (many(v, v, v, key_padding_mask=padding)[0] for v in (a, b))
    assert torch.allclose(one[1, :3], two[1, :3], atol=1e-5) and not torch.allclose(one[1, 3:], two[1, 3:], atol=1e-2)
_, free = many(x, x, x)
late = free[1].masked_fill(padding[1], 0)
assert late.sum(-1).max() < 0.999
turned = F.scaled_dot_product_attention(q, q, q, attn_mask=later)
assert torch.allclose(turned[0, 3], q[0, 4], atol=1e-5) and (turned[0, 4] == 0).all()
# Every place masked: nan where the weights are asked for (the default), only the last layer's bias where they are not.
with torch.no_grad():
    many.out_proj.bias += 1
quiet, none = many(x[:1], x[:1], x[:1], key_padding_mask=empty, need_weights=False)
assert none is None and torch.allclose(quiet, torch.ones(1, 5, 16)) and many(x[:1], x[:1], x[:1], key_padding_mask=empty)[0].isnan().all()`,
  'DL17 dl17-e-train': `# Without places the answer cannot depend on who is first, so it is a guess between two; with them, all but perfect.
words, first = reports(500, np.random.default_rng(5))
assert ((words[:, 2] == first) & (words[:, 2] != words[:, 4]) & (words[:, 3] == CHASE)).all()
swapped = words[:, [0, 1, 4, 3, 2]]
torch.manual_seed(3)
for placed_too in (False, True):
    model = Reader(placed_too)
    with torch.inference_mode():
        assert torch.allclose(model(words), model(swapped), atol=1e-4) != placed_too
assert 0.35 < without < 0.6 and placed > 0.98, (without, placed)`,
};
