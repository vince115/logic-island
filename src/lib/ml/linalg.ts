/*
 * ME1 (ENG-ML2a): least squares by Householder QR, on plain arrays. Only + − × ÷ and Math.sqrt (strict.ts's rule), so
 * every engine gives the same bits.
 */
/** A column whose part outside the earlier columns is this small, next to its own length, adds nothing new. */
const DEPENDENT = 1e-10;

/** The x that makes |Ax − b| least; undefined when A's columns are not independent (there is no single answer). */
export function leastSquares(A: readonly (readonly number[])[], b: readonly number[]): number[] | undefined {
  const m = A.length, n = A[0]?.length ?? 0, R = A.map(row => [...row]), y = [...b];
  if (!n || m < n) return undefined;
  for (let k = 0; k < n; k++) {
    let length = 0, below = 0;
    for (let i = 0; i < m; i++) { const sq = R[i][k] * R[i][k]; length += sq; if (i >= k) below += sq; }
    if (!(below > 0) || Math.sqrt(below) <= DEPENDENT * Math.sqrt(length)) return undefined;
    const alpha = R[k][k] > 0 ? -Math.sqrt(below) : Math.sqrt(below);
    const v = R.slice(k).map(row => row[k]);
    v[0] -= alpha;
    let vv = 0;
    for (const t of v) vv += t * t;
    for (let j = k; j < n; j++) {
      let d = 0;
      for (let i = k; i < m; i++) d += v[i - k] * R[i][j];
      d = 2 * d / vv;
      for (let i = k; i < m; i++) R[i][j] -= d * v[i - k];
    }
    let d = 0;
    for (let i = k; i < m; i++) d += v[i - k] * y[i];
    d = 2 * d / vv;
    for (let i = k; i < m; i++) y[i] -= d * v[i - k];
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j];
    x[i] = s / R[i][i];
  }
  return x;
}
