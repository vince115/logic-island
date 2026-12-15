/** DL21's checks (tests/support/python-checks.ts says what they are). */
export const DL21: Record<string, string> = {
  'DL21 dl21-e-seed': `# Both the first weights and the order come from the seed: either changed alone, and the run is another.
assert json.loads(line) == settings
torch.manual_seed(7)
weights, order = nn.Linear(2, 8).weight.clone(), torch.randperm(48)
torch.manual_seed(8)
assert not torch.equal(weights, nn.Linear(2, 8).weight) and not torch.equal(order, torch.randperm(48))
drawn = torch.randn(48, 2, generator=torch.Generator().manual_seed(1))
assert torch.equal(x, drawn)`,
  'DL21 dl21-e-stages': `# Three parts with no row in two of them; the kept copy is not the weights that go on changing, as the text has it.
assert sorted(torch.cat([learned, held, kept]).tolist()) == list(range(200))
assert len(log) == 40 and not torch.equal(best["0.weight"], model.state_dict()["2.weight"])
alias, copied = model.state_dict()["0.weight"], model.state_dict()["0.weight"].clone()
train_one_pass(learned)
assert torch.equal(alias, model[0].weight) and not torch.equal(copied, model[0].weight)
assert model.training
evaluate(held)
assert not model.training and all(p.requires_grad for p in model.parameters())`,
  'DL21 dl21-e-resume': `# The order of the restoring matters to LambdaLR and not to StepLR, as the callout says; StepLR's own count is what is lost without it.
with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "checkpoint.pt")
    p = parts()
    train(p, 0, 15)
    save(p, 15, path)
    assert os.listdir(folder) == ["checkpoint.pt"]
    saved = torch.load(path, weights_only=True)
    assert set(saved) == {"model", "optimizer", "schedule", "passes", "random"} and saved["passes"] == 15
    model = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 1))
    late = torch.optim.SGD(model.parameters(), lr=0.2, momentum=0.9)
    late.load_state_dict(saved["optimizer"])
    assert late.param_groups[0]["lr"] == 0.1
    torch.optim.lr_scheduler.StepLR(late, step_size=10, gamma=0.5)
    assert late.param_groups[0]["lr"] == 0.1
    torch.optim.lr_scheduler.LambdaLR(late, lambda n: 0.5 ** (n // 10))
    assert late.param_groups[0]["lr"] == 0.2
    def halved(without):
        (p, done), seen = resume(path, without), []
        for n in range(done, 30):
            train(p, n, n + 1)
            seen.append(p["optimizer"].param_groups[0]["lr"])
        return seen.index(0.05) + 1
    assert halved(None) == 5 and halved("schedule") == 10
    # A schedule that works its rate out from the pass goes back to the beginning.
    p = parts()
    rule = torch.optim.lr_scheduler.LambdaLR(p["optimizer"], lambda n: 0.5 ** (n // 10))
    p["optimizer"].load_state_dict(saved["optimizer"])
    assert p["optimizer"].param_groups[0]["lr"] == 0.1
    p["optimizer"].step()
    rule.step()
    assert p["optimizer"].param_groups[0]["lr"] == 0.2`,
  'DL21 dl21-e-parts': `# Only adding makes it as many times too long as there are parts; layer norm does not mind the parts.
whole = gradient(plain, 10, by_rows)
assert torch.allclose(gradient(plain, 5, lambda rows, parts: 1), 2 * whole)
layered = nn.Sequential(nn.Linear(4, 6), nn.LayerNorm(6), nn.Tanh(), nn.Linear(6, 3)).double()
assert torch.allclose(gradient(layered, 4, by_rows), gradient(layered, 10, by_rows))`,
  'DL21 dl21-e-autocast': `# The weights are as they were, and outside the context nothing is short.
assert model[0].weight.dtype == torch.float32 and model(x).dtype == torch.float32
assert out.element_size() * 2 == x.element_size()
assert torch.allclose(out.float(), model(x), atol=0.05)`,
};
