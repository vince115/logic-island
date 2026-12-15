/** DL13's checks (tests/support/python-checks.ts says what they are). */
export const DL13: Record<string, string> = {
  'DL13 dl13-e-slide': `# A strip of ink answers most where the kernel's middle row lies on it; any picture and kernel agree with conv2d.
assert ours[0].min() > ours[1:].max() and ours[0].tolist() == [4, 6, 5, 3]
for size in (1, 2, 3, 5):
    p, k = torch.rand(7, 8, dtype=torch.float64), torch.rand(size, size, dtype=torch.float64)
    assert torch.allclose(slide(p, k).double(), F.conv2d(p[None, None], k[None, None])[0, 0], rtol=0, atol=1e-5), size`,
  'DL13 dl13-e-size': `# The formula on every setting the page's sliders offer, and the two of the table that halve or keep a side.
for n in range(3, 14):
    for size in (1, 2, 3):
        for stride in (1, 2, 3):
            for padding in (0, 1, 2):
                if n + 2 * padding >= size:
                    made = nn.Conv2d(1, 1, size, stride=stride, padding=padding)(torch.zeros(1, 1, n, n)).shape[-1]
                    assert made == side(n, size, stride, padding), (n, size, stride, padding)
assert side(12, 3, 2, 1) == side(12, 2, 2, 0) == 6 and side(12, 3, 1, 1) == side(12, 5, 1, 2) == 12`,
  'DL13 dl13-e-share': `# The count of the text, (k * k * in + 1) * out, and the same one whatever the side of the picture.
for size, come, go in [(3, 1, 8), (3, 8, 16), (5, 3, 4), (1, 16, 2)]:
    assert count(nn.Conv2d(come, go, size)) == (size * size * come + 1) * go
assert conv(torch.zeros(1, 1, 20, 20)).shape == (1, 4, 18, 18)
# Two convolutions without anything between them are one of 5 x 5, as the quiz says: the answer to a sum is the sum of the answers.
two = nn.Sequential(nn.Conv2d(1, 3, 3, bias=False), nn.Conv2d(3, 1, 3, bias=False))
a, b = torch.rand(1, 1, 9, 9), torch.rand(1, 1, 9, 9)
with torch.inference_mode():
    assert torch.allclose(two(a + b), two(a) + two(b), atol=1e-5)
    bent = nn.Sequential(two[0], nn.ReLU(), two[1])
    assert not torch.allclose(bent(a - b), bent(a) - bent(b), atol=1e-4)`,
  'DL13 dl13-e-pool': `# The gradient: all of it to the largest cell, or a quarter to each.
x = torch.tensor([[[[8.0, 1.0], [2.0, 3.0]]]], requires_grad=True)
F.max_pool2d(x, 2).sum().backward()
assert x.grad.tolist() == [[[[1.0, 0.0], [0.0, 0.0]]]]
x.grad = None
F.avg_pool2d(x, 2).sum().backward()
assert x.grad.tolist() == [[[[0.25, 0.25], [0.25, 0.25]]]]`,
  'DL13 dl13-e-shapes': `# What one cell after each layer sees, counted by the gradient: 3, 4, 8 and 10 cells a side, as the page's stack says.
seen, reach = [], []
for layer in model:
    if isinstance(layer, nn.Conv2d):
        layer = nn.Conv2d(1, 1, 3, padding=1, bias=False)
        nn.init.ones_(layer.weight)
    elif isinstance(layer, nn.MaxPool2d):
        layer = nn.AvgPool2d(2)          # every cell of the window counts
    else:
        continue
    seen.append(layer)
    big = torch.ones(1, 1, 48, 48, requires_grad=True)
    out = nn.Sequential(*seen)(big)
    out[0, 0, out.shape[2] // 2, out.shape[3] // 2].backward()
    reach.append(int((big.grad[0, 0] != 0).any(0).sum()))
assert reach == [3, 4, 8, 10], reach`,
  'DL13 dl13-e-train': `# What the text says in words: about eight in ten and over 95 of a hundred; a little over three and about six in ten.
assert one[0] > 0.98 and two[0] > 0.97, (one, two)
assert 0.74 < one[1] < 0.88 and two[1] > 0.93, (one, two)
assert 0.28 < one[2] < 0.45 and 0.5 < two[2] < 0.72, (one, two)
# Every digit is drawn whole, at most as far from the middle as it says, and the ten shapes differ.
assert DIGITS.shape == (10, 6, 4) and len({d.tobytes() for d in DIGITS}) == 10
assert sorted(set(y.tolist())) == list(range(10)) and x.shape == (1000, 1, 12, 12)`,
};
