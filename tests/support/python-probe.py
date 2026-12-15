"""
Runs a lesson's program, and fails when it prints a number that another computer could print differently
(tests/support/python-environment.ts; docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md section 3).

Processors add the same numbers in different orders, so the last bits of a float differ. Two decimals hide that, except
  - at 0: what should be 0 comes out as 1e-17 here and -1e-17 there, and prints as 0.000 or -0.000;
  - at a tie: 2.5 rounds to 2, 2.5000000000000004 to 3.
A printed output cannot show it (0.000 may be either kind), so the numbers are read as the program prints them.

    python-probe.py main.py '["expression", ...]' [checks.py]

The list holds the expressions (as ast.unparse writes them) that may print a 0: the ones that are exactly 0 wherever the
program runs, such as 0 right answers out of 2. Not in the site: learners see and run the program as it is.

LOGIC_ISLAND_LIBSVM takes scikit-learn's SVC another way, which no OpenBLAS variable reaches. libsvm stops once every
row is within tol (0.001 by default) of what the answer asks, so a row that close to the street's edge may or may not be a
support vector, and the last decimal of the street may move: CI's x86 runner counted 93 support vectors where the lesson
said 94. `shuffle` fits every SVC on its rows in another order (`shuffle:N` in the N-th; another path to the same answer:
at the start every row's gradient is -1, and libsvm takes the first of equals) and puts the support vectors back in the
program's order; `exact` fits it with tol / 1000. A program whose output changes prints what tol hides.
Neither fixes libsvm's step count: that too moves with rounding (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md).
"""
import ast
import json
import math
import os
import re
import sys

SPEC = re.compile(r"(?:.?[<>=^])?[+\- ]?(z)?#?0?\d*[,_]?(?:\.(\d+))?([eEfFgGn%])?")
NOISE = 1e-9
found, unread = [], []


def is_float(value):
    return isinstance(value, float) or (type(value).__module__ == "numpy" and "float" in type(value).__name__ and getattr(value, "ndim", 1) == 0)


def zero(expression, line, value, how):
    if expression not in allowed:
        found.append(f"line {line}: {expression} is {value!r} and is printed as {how}: its sign may differ on another computer")


def tie(expression, line, value, decimals):
    scaled = abs(value) * 10 ** decimals
    if math.isfinite(scaled) and abs(scaled - math.floor(scaled) - 0.5) <= NOISE * max(1, scaled):
        found.append(f"line {line}: {expression} is {value!r}, halfway between two numbers of {decimals} decimals: it may round either way")


def formatted(value, spec, expression, line):
    """f"{value:spec}"."""
    if not is_float(value) or not math.isfinite(value):
        return value
    value_ = float(value)
    match = SPEC.fullmatch(spec)
    if match is None:
        found.append(f"line {line}: the format {spec!r} of {expression} is one the probe does not know")
        return value
    z, precision, kind = match.groups()
    if kind is None or kind not in "fF%":
        (digits if kind is None and precision is None else bare)(value_, expression, line)
        return value
    decimals = int(precision if precision is not None else 6) + (2 if kind == "%" else 0)
    tie(expression, line, value_, decimals)
    # Below 1e-9 it may be noise; a negative number that rounds to 0 prints as -0.00 everywhere, which helps no one.
    if not z and (abs(value_) < NOISE or (value_ < 0 and abs(value_) * 10 ** decimals < 0.5)):
        zero(expression, line, value_, repr(format(value_, spec)))
    return value


def bare(value, expression, line):
    if value == 0:
        zero(expression, line, value, repr(str(value)))


def digits(value, expression, line):
    """A float printed with all its digits: the last ones are not the same everywhere."""
    if abs(value) < NOISE:
        zero(expression, line, value, repr(str(value)))
    elif len(re.sub(r"e.*|\D", "", repr(value)).strip("0")) > 12:
        found.append(f"line {line}: {expression} is {value!r}, printed with all its digits: the last ones may differ on another computer")


def floats(tensor):
    """The numbers of a PyTorch tensor of floats; none of another kind."""
    array = tensor.detach().numpy()
    return [float(v) for v in array.ravel()] if array.dtype.kind == "f" else []


def printed(value, expression, line):
    """print(value): the floats in it, however deep."""
    pandas, numpy, torch = sys.modules.get("pandas"), sys.modules.get("numpy"), sys.modules.get("torch")
    if torch and isinstance(value, torch.Tensor):
        # PyTorch prints 4 decimals.
        for v in floats(value):
            tie(expression, line, v, 4)
            if math.isfinite(v) and abs(v) < NOISE:
                zero(expression, line, v, repr(str(v)))
    elif is_float(value):
        digits(float(value), expression, line)
    elif isinstance(value, dict):
        for k, v in value.items():
            printed(k, expression, line), printed(v, expression, line)
    elif isinstance(value, (list, tuple, set, frozenset)):
        for v in value:
            printed(v, expression, line)
    elif pandas and isinstance(value, pandas.DataFrame):
        for c in range(value.shape[1]):
            printed(value.iloc[:, c], expression, line)
    elif pandas and isinstance(value, (pandas.Series, pandas.Index)) or numpy and isinstance(value, numpy.ndarray):
        if getattr(value.dtype, "kind", "") == "f":
            for v in value.ravel() if hasattr(value, "ravel") else value:
                # NumPy and pandas print 8 and 6 digits.
                if math.isfinite(v) and abs(v) < NOISE:
                    zero(expression, line, float(v), repr(str(v)))
    return value


def rounded(value, decimals, expression, line):
    """round(value, decimals), and the method of NumPy and pandas. A 0 it makes is seen where it is printed."""
    import numbers
    if isinstance(value, numbers.Integral):
        return value
    torch = sys.modules.get("torch")
    if torch and isinstance(value, torch.Tensor):
        for v in floats(value):
            tie(expression, line, v, int(decimals or 0))
    elif is_float(value):
        tie(expression, line, float(value), int(decimals or 0))
    elif hasattr(value, "to_numpy") or hasattr(value, "dtype"):
        array = value.to_numpy() if hasattr(value, "to_numpy") else value
        if array.dtype.kind == "f" and not isinstance(decimals, dict):
            for v in array.ravel():
                tie(expression, line, float(v), int(decimals or 0))
    return value


class Watch(ast.NodeTransformer):
    def call(self, name, node, *extra):
        # The expression as the author wrote it: read before the parts of it are rewritten.
        watched = ast.Call(ast.Name(name, ast.Load()), [node, *extra, ast.Constant(self.said[id(node)]), ast.Constant(node.lineno)], [])
        return ast.copy_location(watched, node)

    def visit_FormattedValue(self, node):
        self.generic_visit(node)
        if node.conversion == -1:
            node.value = self.call("__formatted__", node.value, node.format_spec or ast.Constant(""))
        return node

    def visit_Call(self, node):
        self.generic_visit(node)
        f = node.func
        decimals = node.args[1:2] if isinstance(f, ast.Name) else node.args[:1]
        named = [k.value for k in node.keywords if k.arg in ("ndigits", "decimals")]
        if isinstance(f, ast.Name) and f.id == "print":
            node.args = [ast.copy_location(ast.Starred(self.call("__printed__", a.value), ast.Load()), a) if isinstance(a, ast.Starred) else self.call("__printed__", a) for a in node.args]
        elif isinstance(f, ast.Name) and f.id == "round" and node.args:
            node.args[0] = self.call("__rounded__", node.args[0], (decimals + named + [ast.Constant(0)])[0])
        elif isinstance(f, ast.Attribute) and f.attr == "format" and isinstance(f.value, ast.Constant):
            unread.append(f"line {node.lineno}: the probe reads f-strings, not str.format")
        elif isinstance(f, ast.Attribute) and f.attr in ("round", "around"):
            if isinstance(f.value, ast.Name) and f.value.id in ("np", "numpy"):
                node.args[0] = self.call("__rounded__", node.args[0], (node.args[1:2] + named + [ast.Constant(0)])[0])
            else:
                f.value = self.call("__rounded__", f.value, (decimals + named + [ast.Constant(0)])[0])
        return node

    def visit_BinOp(self, node):
        self.generic_visit(node)
        if isinstance(node.op, ast.Mod) and isinstance(node.left, (ast.Constant, ast.JoinedStr)) and not isinstance(getattr(node.left, "value", ""), (int, float)):
            unread.append(f"line {node.lineno}: the probe reads f-strings, not the % of a string")
        return node


def libsvm(mode):
    import numpy as np
    from sklearn.svm import SVC
    from sklearn.utils import _safe_indexing
    mode, _, seed = mode.partition(":")
    if mode not in ("shuffle", "exact") or (seed and (mode == "exact" or not seed.isdigit())):
        sys.exit(f"LOGIC_ISLAND_LIBSVM is shuffle, shuffle:N or exact, not {mode + (':' + seed if seed else '')!r}")
    fit, order = SVC.fit, np.random.default_rng(int(seed or 0))

    def other(self, X, y, sample_weight=None):
        if mode == "exact":
            tol, self.tol = self.tol, self.tol / 1000
            try:
                return fit(self, X, y, sample_weight)
            finally:
                self.tol = tol
        p = order.permutation(len(y))
        fit(self, _safe_indexing(X, p), _safe_indexing(y, p), None if sample_weight is None else np.asarray(sample_weight)[p])
        rows, ends = p[self.support_], np.cumsum(self._n_support)
        back = np.concatenate([e - n + np.argsort(rows[e - n:e], kind="stable") for n, e in zip(self._n_support, ends)]).astype(int)
        self.support_ = rows[back].astype(self.support_.dtype)
        self.support_vectors_ = self.support_vectors_[back]
        self._dual_coef_, self.dual_coef_ = self._dual_coef_[:, back], self.dual_coef_[:, back]
        return self

    SVC.fit = other


def read(file):
    with open(file, encoding="utf-8") as f:
        return f.read()


path, allowed = sys.argv[1], json.loads(sys.argv[2])
tree = ast.parse(read(path))
watch = Watch()
watch.said = {id(n): ast.unparse(n) for n in ast.walk(tree) if isinstance(n, ast.expr)}
missing = [e for e in allowed if e not in watch.said.values()]
if missing:
    sys.exit(f"allowed to print a 0, but not in the program: {missing}")
program = compile(ast.fix_missing_locations(watch.visit(tree)), path, "exec")
scope = {"__name__": "__main__", "__formatted__": formatted, "__printed__": printed, "__rounded__": rounded}
checks = sys.argv[3:]
sys.argv = [path]
if os.environ.get("LOGIC_ISLAND_LIBSVM"):
    libsvm(os.environ["LOGIC_ISLAND_LIBSVM"])
exec(program, scope)
found += unread
if found:
    sys.exit("\n".join(["prints a number that another computer could print differently:", *dict.fromkeys(found)]))
for file in checks:
    exec(compile(read(file), "checks.py", "exec"), scope)
