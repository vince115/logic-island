/** DL06's checks (tests/support/python-checks.ts says what they are). */
export const DL06: Record<string, string> = {
  'DL06 dl06-e-forward': `assert (X.shape, W1.shape, b1.shape, h.shape, W2.shape, p.shape) == ((4, 2), (2, 4), (1, 4), (4, 4), (4, 1), (4, 1))
# The whole batch at once is the four rows one by one, and DL01's W x with W turned.
for row, answer in zip(X, p):
    one = np.tanh(W1.T @ row + b1[0])
    assert np.isclose(1 / (1 + np.exp(-(W2.T @ one + b2[0]))), answer).all()
# The loss from the score is the loss from the probability, and it outlives a large score.
assert np.isclose(loss, -(t * np.log(p) + (1 - t) * np.log(1 - p)).mean())
assert ((0 < p) & (p < 1)).all() and loss > np.log(2)
assert np.logaddexp(0, 800) == 800 and 1 / (1 + np.exp(-37.0)) == 1`,
  'DL06 dl06-e-backward': `assert sum(v.size for v in net.values()) == 17
assert all(grads[k].shape == net[k].shape for k in net)
def slopes(name):
    out = np.zeros_like(net[name])
    for at in np.ndindex(out.shape):
        kept = net[name][at]
        net[name][at] = kept + small
        up = loss(net, X, t)
        net[name][at] = kept - small
        out[at] = (up - loss(net, X, t)) / (2 * small)
        net[name][at] = kept
    return out
assert all(np.allclose(grads[k], slopes(k), atol=1e-8) for k in net)
# The check tells a wrong program from a right one: no slope of tanh, the sum for the mean, a W2 that has already moved.
h, z = forward(net, X)
d2 = 1 / (1 + np.exp(-z)) - t
wrong = [X.T @ (d2 @ net["W2"].T) / 4, X.T @ ((d2 @ net["W2"].T) * (1 - h ** 2)), X.T @ ((d2 @ (net["W2"] - 0.5 * grads["W2"]).T) * (1 - h ** 2)) / 4]
assert all(np.abs(w - slopes("W1")).max() > 1e-4 for w in wrong)`,
  'DL06 dl06-e-xor': `assert losses.shape == (1001, 1) and losses[1000, 0] < 0.01 < losses[200, 0] < losses[100, 0] < losses[50, 0] < losses[0, 0]
# Flat first, then down: fifty steps win less than the next fifty.
assert losses[0, 0] - losses[50, 0] < losses[50, 0] - losses[100, 0]
first = train(4, 0.5, 1000, [1])[1][0]
assert ((first > 0.5) == t).all() and np.abs(first - t).max() < 0.02
# Stacking changes nothing: each seed trained alone ends where it ends in the stack.
def alone(hidden, seed, steps):
    W1, W2 = start(hidden, seed)
    b1, b2 = np.zeros((1, hidden)), np.zeros((1, 1))
    for _ in range(steps):
        h = np.tanh(X @ W1 + b1)
        d2 = 1 / (1 + np.exp(-(h @ W2 + b2))) - t
        d1 = (d2 @ W2.T) * (1 - h ** 2)
        W2 -= 0.5 * h.T @ d2 / 4
        b2 -= 0.5 * d2.mean(axis=0, keepdims=True)
        W1 -= 0.5 * X.T @ d1 / 4
        b1 -= 0.5 * d1.mean(axis=0, keepdims=True)
    return 1 / (1 + np.exp(-(np.tanh(X @ W1 + b1) @ W2 + b2)))
stack = train(2, 0.5, 300, [3, 7, 11])[1]
assert all(np.abs(stack[i] - alone(2, s, 300)).max() < 1e-12 for i, s in enumerate([3, 7, 11]))
# The seed's axis is not mixed in: a seed's result does not depend on the seeds beside it.
assert np.abs(train(2, 0.5, 300, [7])[1][0] - stack[1]).max() < 1e-12
# One hidden neuron never does it, four or more nearly always; two are enough only from some starts.
def solved_by(hidden):
    return ((train(hidden, 0.5, 2000, range(20))[1] > 0.5) == t).all(axis=(1, 2)).sum()
assert solved_by(1) == 0 and 5 <= solved_by(2) <= 17 and solved_by(4) >= 18
assert solved == solved_by(8) >= 18`,
  'DL06 dl06-e-trails': `assert X_train.shape == (200, 2) and X_test.shape == (100, 2) and [w.shape for w in net.W] == [(2, 8), (8, 1)]
assert right(b, t_test) >= 0.95 and loss(a, t_train) < 0.1
# One step of the class is one step down the measured slope of every weight.
fresh = MLP([2, 5, 3, 1], np.random.default_rng(3))
rows, answers, small = X_train[:20], t_train[:20], 1e-5
W0 = [w.copy() for w in fresh.W]
def slopes(i):
    out = np.zeros_like(W0[i])
    for at in np.ndindex(out.shape):
        kept = fresh.W[i][at]
        fresh.W[i][at] = kept + small
        up = loss(fresh.forward(rows), answers)
        fresh.W[i][at] = kept - small
        out[at] = (up - loss(fresh.forward(rows), answers)) / (2 * small)
        fresh.W[i][at] = kept
    return out
measured = [slopes(i) for i in range(3)]
fresh.step(rows, answers, rate=0.5)
assert all(np.allclose(w0 - w, 0.5 * m, atol=1e-8) for w0, w, m in zip(W0, fresh.W, measured))
# The bend needs the hidden layer: without one, the same passes stay behind.
line = MLP([2, 1], np.random.default_rng(7))
for _ in range(200):
    for k in range(0, 200, 20):
        line.step(X_train[k:k + 20], t_train[k:k + 20], rate=0.5)
assert loss(line.forward(X_train), t_train) > 3 * loss(a, t_train)`,
};
