/*
 * The expressions of the environment lessons' programs that may print a 0 (tests/support/python-probe.py), each with
 * the reason it is exactly 0, with the same sign, wherever the program runs. A 0 that comes out of adding or subtracting
 * floats does not belong here: its sign follows the processor, and the program prints it with `z`, as in f"{r:z.3f}".
 * Keyed as python-checks is; the expression as ast.unparse writes it. Never in the site.
 */
export const PYTHON_ZEROS: Record<string, Record<string, string>> = {
  'DL08 dl08-e-robot': { 'weight.grad.tolist()': 'two trips that cancel out: 4 and -4, small whole numbers that every processor adds exactly, and 4 - 4 is +0' },
  'DL10 dl10-e-collate': { 'table.tolist()': 'the zeros torch.zeros filled the table with, and a speed of 0.0 from the list: copied, not computed' },
  'DL10 dl10-x-pad': { v: 'the zeros torch.zeros filled the table with, and a 0 read from the input: copied, not computed' },
  'DL12 dl12-e-drop': { 'sorted(set(out.tolist()))': 'what dropout makes of a 1 it switches off: 1 times the mask\'s 0, which is +0' },
  'DL12 dl12-e-modes': { 'batch.running_mean.tolist()': 'the zeros PyTorch starts the kept means with: set, not computed' },
  'ML04 ml04-x-scale': { sd: 'the standard deviation of equal whole numbers, whose mean is exact; a standard deviation is never negative' },
  'ML04 ml04-x-overlap': { 'sum(clean) / len(clean)': 'a count of 0 divided by a count' },
  'ML05 ml05-x-least': { mse: 'a mean of squares, which is never negative' },
  'ML09 ml09-x-score': { chance: 'the sigmoid of -30: 9e-14, and never negative' },
  'ML10 ml10-e-hand': { "score['垃圾'] / whole": 'a product with a count of 0 in it' },
  'ML10 ml10-e-logs': {
    '[round(math.log(x), 3) for x in [1, 0.1, 0.01]]': 'the logarithm of 1',
    '0.01 ** 200': 'too small for a float: the point of the example',
    a: 'too small for a float: the point of the example',
    b: 'too small for a float: the point of the example',
  },
  'ML10 ml10-x-count': { p: 'a count of 0 divided by a count' },
  'ML14 ml14-x-kernel': { v: 'an RBF value far from 1: exp of a negative number, tiny but never negative (no test has an inner product of 0)' },
  'ML14 ml14-x-slack': { si: 'np.maximum(0, 1 - y * f): the integer 0 when 1 - y·f is negative, and 1 - 1 is +0 when it is not' },
  'ML15 ml15-x-bins': { v: 'a value read from the input: float("0") is +0, and the program prints it as it was read' },
  'ML22 ml22-p-pick': { 'values.std()': 'the standard deviation of equal scores, whose mean is exact; a standard deviation is never negative' },
  'GEN08 gen08-x-zero': { 'cosine[best]': 'a sum of products in each of which one factor is +0 and the other is not negative, divided by lengths above 0' },
  'GEN08 gen08-x-groups': { rate: 'the share of 0 right answers', '100 * (rates.max() - rates.min())': 'one group: a number less itself, which is +0 when rounding to nearest' },
  'LLM04 llm04-e-forward': { w: 'an attention weight far from the word looked for: exp of a negative number over a sum, tiny but never negative' },
  'LLM04 llm04-x-loss': { loss: 'a right answer 1000 above the rest: 1000 + log(1) - 1000, whole numbers every processor subtracts exactly, and that is +0', 'each.mean()': 'the mean of those +0' },
  'DL06 dl06-x-curve': { loss: 'a value read from the input: float("0") is +0, and the program prints it as it was read' },
  'ML10 ml10-x-choose': { "(test['kind'] == most).mean()": 'the share of 0 right answers' },
};
