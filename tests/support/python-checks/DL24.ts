/** DL24's checks (tests/support/python-checks.ts says what they are). */
export const DL24: Record<string, string> = {
  'DL24 dl24-e-modes': `# The two switches do not move each other.
model.train()
with torch.inference_mode():
    assert model.training and not torch.equal(model(photo), model(photo))
model.eval()
assert not model.training and model(photo).requires_grad`,
  'DL24 dl24-e-prep': `# The buffers are in the state and are not trained; with the batch's own mean, the two others decide.
import math
assert {"mean", "std"} <= set(model.state_dict()) and {"mean", "std"}.isdisjoint(n for n, _ in model.named_parameters())
other = torch.tensor([[150.0, 30.0], [50.0, 10.0], [100.0, 20.0]])
with torch.inference_mode():
    assert model(other)[0].item() == model(photo)[0].item() == 3
    assert rewritten(other)[0].item() > 0 > rewritten(among)[0].item() and math.isnan(rewritten(photo)[0].item())
    # What the hut's bell asks: above 0? A NaN never is.
    assert not bool(rewritten(photo)[0] > 0)`,
  'DL24 dl24-e-export': `# Not the same by being blind to its input; changing the model afterwards does not reach the file.
with torch.inference_mode():
    before = loaded(example).clone()
    assert len(set(before.tolist())) > 1 and not torch.allclose(loaded(example + 10), before)
    model.mean.fill_(0.0)
    assert not torch.allclose(model(example), before) and torch.allclose(loaded(example), before)`,
  'DL24 dl24-e-time': `# The percentiles are the page's: the smallest that at least so many of a hundred do not go over.
assert [percentile(list(range(1, n + 1)), share) for n, share in ((40, 50), (40, 95), (20, 95), (1, 95))] == [20, 38, 19, 1]
# Two readings for each batch, also for those not kept; what is kept is what the script says.
read = []
assert [round(ms, 6) for ms in measure(lambda: read.append(1) or len(read) ** 2 / 1000, 1, 2)] == [7, 11] and len(read) == 6
assert one_by_one.shape == together.shape == (64, 2)`,
  'DL24 dl24-e-serve': `# Alone or with others, the same; it records nothing; the edge of the range is inside it.
assert predict([[150, 30]])[0] == predict([[150, 30], [60, 12], [200, 8]])[0]
assert len(predict([[0, 0], [255, 40]])) == 2 and not model.training
for wrong in ([[-1, 0]], [[256, 0]], [[1, 2, 3]], [[1, float("inf")]]):
    try:
        predict(wrong)
    except ValueError:
        continue
    raise SystemExit(f"taken: {wrong}")`,
};
