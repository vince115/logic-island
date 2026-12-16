/** DL25's checks (tests/support/python-checks.ts says what they are). */
export const DL25: Record<string, string> = {
  'DL25 dl25-e-split': `# Every minute a segment has is where it says; what is thrown away reaches over the cut, and nothing else does.
assert torch.equal(pieces, starts[:, None] + torch.arange(SIZE))
assert all(piece[0] <= ends < piece[-1] for piece in pieces[len(learn):len(pieces) - len(check)])`,
  'DL25 dl25-e-tiny': `# Half of the eight are in trouble, and the floor of the wrong way is the mean of its two sides.
import math
assert abs(best.item() - (math.log(1 + math.exp(-1)) + math.log(2)) / 2) < 1e-6
assert learn_few(True) > best.item()`,
  'DL25 dl25-e-choose': `# The numbers the two lines are worked out from; nothing is chosen on the edge, and the old network itself was not changed by the new ones.
assert int(check_y.sum()) == 48 and int(learn_y.sum()) == 6 and len(old_x) == 600
assert sorted(cheapest.values())[1] - min(cheapest.values()) >= 10
again = Listener()
again.load_state_dict(before.state_dict())
assert mistakes(again, old_x, old_y) == mistakes(before, old_x, old_y) and sum(mistakes(before, old_x, old_y)) < 60`,
  'DL25 dl25-e-test': `# Every mistake is in one group; the test rows are not the ones learned from.
assert missed.sum() == missed[light].sum() + missed[heavy].sum() and light.sum() + heavy.sum() == trouble.sum()
assert not any(torch.equal(a, b) for a in test_x for b in learn_x)`,
  'DL25 dl25-e-ship': `# Not the same by being blind to its input, and the card counts what the model says.
with torch.inference_mode():
    scores = loaded(test_x)
    assert not torch.allclose(loaded(test_x + 3), scores) and 0 < int((scores > 0).sum()) < 160
assert card["missed"] + card["false alarms"] < 40 and card["tested on"] == 160`,
};
