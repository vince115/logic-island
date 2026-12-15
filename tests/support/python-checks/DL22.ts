/** DL22's checks (tests/support/python-checks.ts says what they are). */
export const DL22: Record<string, string> = {
  'DL22 dl22-e-batch': `# Squeezed by a second softmax, three scores cannot say more than e / (e + 2): the loss stays above 0.55.
import math
floor = -math.log(math.e / (math.e + 2))
twice = one_batch(Net(softmax_twice=True))
assert floor - 1e-4 < twice and twice > 0.5 and one_batch(Net()) < 0.05
late = Net()
before = [p.clone() for p in late.parameters()]
one_batch(late, clear_too_late=True, steps=5)
assert all(torch.equal(a, b) for a, b in zip(before, late.parameters()))`,
  'DL22 dl22-e-watch': `# The hooks are gone; the last layer's weights have no gradient because all that reaches them is 0, its bias has one.
assert all(not layer._forward_hooks for layer in model) if hasattr(model[0], "_forward_hooks") else True
assert (said["第 2 層"] == 0).all() and model[4].bias.grad.norm() > 0
with torch.no_grad():
    model[2].bias.fill_(0.1)
model.zero_grad()
nn.functional.cross_entropy(model(x), y).backward()
assert all(model[i].weight.grad.norm() > 0 for i in (0, 2, 4))`,
  'DL22 dl22-e-nan': `# Forwards all is well where the length is 0, and the small number under the root mends it.
broken = net(Length())
assert torch.isfinite(broken(zeros)).all()
class Mended(nn.Module):
    def forward(self, x):
        return ((x ** 2).sum(1, keepdim=True) + 1e-12) ** 0.5
assert first_bad(net(Mended()), zeros) == "沒有問題"
assert not (torch.tensor(float("nan")) == torch.tensor(float("nan")))`,
  'DL22 dl22-e-runs': `# The rows read back are the runs; the small rate has hardly left where a guess is.
assert len(rows) == 6 and set(losses) == {"0.0003", "0.3"} and all(len(v) == 3 for v in losses.values())
assert run(0.3, 0) == float(rows[3]["held_loss"])
assert max(losses["0.3"]) < 0.5 < min(losses["0.0003"])`,
};
