/** DL23's checks (tests/support/python-checks.ts says what they are). */
export const DL23: Record<string, string> = {
  'DL23 dl23-e-slope': `# By central differences, where no ReLU is at its bend: the slope that backward() gave for the last picture.
flat = picture.detach()
with torch.no_grad():
    for row, column in [(4, 2), (0, 4), (2, 0), (5, 3)]:
        up, down = flat.clone(), flat.clone()
        up[0, 0, row, column] += 1e-4
        down[0, 0, row, column] -= 1e-4
        moved = ((score(up) - score(down)) / 2e-4).item()
        assert abs(moved - picture.grad[0, 0, row, column].item()) < 1e-6
    # The corner turns the answer; the cross alone is told right.
    bare = flat.clone()
    bare[0, 0, :2, 4:] = 0
    assert score(bare).item() < 0 < score(flat).item()`,
  'DL23 dl23-e-cam': `# The signed map adds up to the score (no bias in the head); Grad-CAM adds up to more, for the cross pulled down; the hook is gone.
assert abs(signed.sum().item() - total.item()) < 1e-12 and torch.relu(signed).sum().item() > total.item() + 0.5
assert signed[4, 2].item() < -0.5 and torch.relu(signed)[4, 2].item() == 0
assert torch.allclose(weights, head.weight[0] / 36)
kept.clear()
conv(picture)
assert not kept`,
  'DL23 dl23-e-attention': `# Weights that a softmax can give; any two agree on the repeated tokens when their first two add up to the same, and only then.
for w in (first, second):
    assert w.sum().item() == 1 and (w > 0).all()
third = torch.tensor([0.375, 0.375, 0.25])
other = torch.tensor([0.5, 0.125, 0.375])
assert torch.equal(third @ alike, first @ alike) and not torch.equal(other @ alike, first @ alike)
assert not torch.equal(first @ apart, second @ apart)
# Four tokens of two numbers: two more tokens than numbers, so some other weights always give the same.
four = torch.tensor([[4., 0.], [0., 4.], [0., 8.], [4., 4.]])
one, two = torch.tensor([0.25, 0.25, 0.25, 0.25]), torch.tensor([0.125, 0.375, 0.125, 0.375])
assert torch.equal(one @ four, two @ four) and two.sum().item() == 1`,
};
