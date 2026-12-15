/** DL19's checks (tests/support/python-checks.ts says what they are). */
export const DL19: Record<string, string> = {
  'DL19 dl19-e-head': `# The head alone learns; a misspelt name loads nothing and says nothing, as the quiz has it.
x, y = torch.randn(6, 1, 12, 12), torch.arange(6) % 3
optimizer = torch.optim.SGD([p for p in new.parameters() if p.requires_grad], lr=0.5)
head = new.head.weight.clone()
nn.functional.cross_entropy(new(x), y).backward()
optimizer.step()
assert all(torch.equal(new.state_dict()[n], v) for n, v in backbone.items()) and not torch.equal(new.head.weight, head)
assert all(p.grad is None for p in new.backbone.parameters())
other = Reader(3)
before = [p.clone() for p in other.parameters()]
missing, unexpected = other.load_state_dict({"module." + n: v for n, v in backbone.items()}, strict=False)
assert len(missing) == 6 and len(unexpected) == 4 and all(torch.equal(a, b) for a, b in zip(before, other.parameters()))
try:
    other.load_state_dict(saved, strict=False)
    raise SystemExit("a size that differs was let through")
except RuntimeError:
    pass`,
  'DL19 dl19-e-cache': `# The same features each time, and no gradient for the backbone.
with torch.no_grad():
    assert torch.equal(backbone(x), features) and not features.requires_grad
assert not torch.allclose(once.weight, new_head().weight, atol=1e-2)
assert all(p.grad is None for p in backbone.parameters())`,
  'DL19 dl19-e-norm': `# One pass moves the average a tenth of the way to the batch's mean, frozen or not.
backbone.train()
was, inner = norm.running_mean.clone(), backbone[0](x)
backbone(x)
assert torch.allclose(norm.running_mean, 0.9 * was + 0.1 * inner.mean(0), atol=1e-5)
assert all(not p.requires_grad for p in backbone.parameters())`,
  'DL19 dl19-e-layers': `# A layer left out has no say; the further back, the less it has moved.
far = {name: (layer.weight - start[name]).norm().item() for name, layer in model.items()}
assert 0 < far["front"] < far["back"] < far["head"], far
now = {name: layer.weight.clone() for name, layer in model.items()}
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()):
    stage({"head": 0.1}, steps=3)
assert torch.equal(model["front"].weight, now["front"]) and torch.equal(model["back"].weight, now["back"])`,
  'DL19 dl19-e-few': `# Both lead by more than a hair, all three beat a guess, and the new marks are what the text says they are.
assert min(mean["凍結骨幹"], mean["全部微調"]) > mean["從零開始"] + 0.03 and mean["從零開始"] > 0.38, mean
class Still:
    integers = staticmethod(lambda a, b, n=None: 5 if n is None else (0, 0))
    normal = staticmethod(lambda a, b, size: np.zeros(size))
mark = lambda kind: draw(kind, Still)
assert (mark(4) == np.maximum(mark(0), mark(1))).all() and (mark(5) == np.maximum(mark(2), mark(3))).all() and mark(6).sum() == 16`,
};
