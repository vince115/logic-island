/** DL09's checks (tests/support/python-checks.ts says what they are). */
export const DL09: Record<string, string> = {
  'DL09 dl09-e-module': `assert [tuple(p.shape) for p in model.parameters()] == [(8, 2), (8,), (1, 8), (1,)]
# forward is the two products of DL01 and DL06, with the weights turned.
x = torch.rand(5, 2)
by_hand = torch.tanh(x @ model.hidden.weight.T + model.hidden.bias) @ model.out.weight.T + model.out.bias
assert torch.allclose(model(x), by_hand, rtol=0, atol=1e-6)
# Without super().__init__() the first layer is refused, as the text says.
class Wrong(nn.Module):
    def __init__(self):
        self.hidden = nn.Linear(2, 8)
try:
    Wrong()
    raise SystemExit("a module without super().__init__() was let through")
except AttributeError:
    pass
# The same layers as a Sequential: other names, the same 33 numbers.
row = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))
assert [name for name, _ in row.named_parameters()] == ["0.weight", "0.bias", "2.weight", "2.bias"]
assert sum(p.numel() for p in row.parameters()) == 33`,
  'DL09 dl09-e-loop': `assert X.shape == (120, 2) and t.shape == (120, 1) and loss.item() < 0.3
# One optimizer step is DL08's own update.
with torch.no_grad():
    before = [p.clone() for p in model.parameters()]
optimizer.zero_grad()
loss_of(model(X), t).backward()
optimizer.step()
assert all(torch.allclose(p, b - 0.5 * p.grad, rtol=0, atol=1e-6) for p, b in zip(model.parameters(), before))
# The losses of the table: what each takes, and what it does with the wrong shape.
import warnings
score = model(X)
try:
    loss_of(score, t.ravel())
    raise SystemExit("BCEWithLogitsLoss took another shape")
except ValueError:
    pass
with warnings.catch_warnings(record=True) as said:
    warnings.simplefilter("always")
    broadcast = nn.MSELoss()(score, t.ravel())
assert len(said) == 1 and abs(broadcast.item() - nn.MSELoss()(score, t).item()) > 1e-3
three = torch.tensor([[2.0, 0.5, -1.0], [0.0, 1.0, 3.0]])
assert abs(nn.CrossEntropyLoss()(three, torch.tensor([0, 2])).item() + torch.log_softmax(three, dim=1)[[0, 1], [0, 2]].mean().item()) < 1e-6
# A score above 0 is a chance above a half.
assert torch.equal(score > 0, torch.sigmoid(score) > 0.5)`,
  'DL09 dl09-e-forget': `assert len(set(train(backward=False))) == len(set(train(step=False))) == 1
right, wrong = train(), train(zero_grad=False)
assert right[:2] == wrong[:2] and right[2] != wrong[2]      # the first two steps start from cleared gradients alike
assert all(b < a for a, b in zip(right, right[1:]))
# What the missing line does: the second step also takes the first one's gradient.
assert max(train(rate=8, zero_grad=False)[100:]) > 1 > max(train(rate=8)[100:])`,
  'DL09 dl09-e-modes': `model.eval()
assert not any(m.training for m in model.modules())
# In training half of what is kept is doubled, so the mean stays.
drop = nn.Dropout(0.5)
out = drop(torch.ones(10000))
assert sorted(set(out.tolist())) == [0.0, 2.0] and abs(out.mean().item() - 1) < 0.05
assert torch.equal(drop.eval()(torch.ones(5)), torch.ones(5))
# What inference_mode made cannot go into a backward.
weight = torch.ones(1, requires_grad=True)
with torch.inference_mode():
    made = weight * 2
try:
    (made * weight).sum().backward()
    raise SystemExit("a result of inference_mode was used in a backward")
except RuntimeError:
    pass`,
  'DL09 dl09-e-save': `assert torch.equal(model[2].bias, copied["2.bias"] + 1)
# The whole model in a file is refused by default.
import io
import pickle
kept = io.BytesIO()
torch.save(model, kept)
kept.seek(0)
try:
    torch.load(kept)
    raise SystemExit("torch.load read a whole model by default")
except pickle.UnpicklingError:
    pass
# The two states of the note, there and back.
optimizer = torch.optim.SGD(model.parameters(), lr=0.1, momentum=0.9)
model(x).sum().backward()
optimizer.step()
kept = io.BytesIO()
torch.save({"model": model.state_dict(), "optimizer": optimizer.state_dict(), "epoch": 3}, kept)
kept.seek(0)
back = torch.load(kept)
model.load_state_dict(back["model"])
optimizer.load_state_dict(back["optimizer"])
assert back["epoch"] == 3`,
  'DL09 dl09-e-full': `assert len(X_train) == 30 and len(X_valid) == 90
assert abs(evaluate(model, X_valid, t_valid)[0] - best["loss"]) < 1e-7 and best["loss"] < valid
assert evaluate(model, X_train, t_train)[0] < best["loss"] or best["epoch"] < 600
# Every row is in exactly one batch of an epoch.
assert sorted(torch.cat(torch.randperm(30).split(10)).tolist()) == list(range(30))`,
};
