/*
 * The expressions of the environment lessons' programs that may print a 0 (tests/support/python-probe.py), each with
 * the reason it is exactly 0, with the same sign, wherever the program runs. A 0 that comes out of adding or subtracting
 * floats does not belong here: its sign follows the processor, and the program prints it with `z`, as in f"{r:z.3f}".
 * Keyed as python-checks is; the expression as ast.unparse writes it. Never in the site.
 */
export const PYTHON_ZEROS: Record<string, Record<string, string>> = {
  'ML04 ml04-x-scale': { sd: 'the standard deviation of equal whole numbers, whose mean is exact; a standard deviation is never negative' },
  'ML04 ml04-x-overlap': { 'sum(clean) / len(clean)': 'a count of 0 divided by a count' },
  'ML05 ml05-x-least': { mse: 'a mean of squares, which is never negative' },
};
