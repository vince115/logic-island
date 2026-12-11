/*
 * ENG-ML0 feasibility probe (not shipped): small deterministic versions of the algorithms ML01-ML25 need, run in
 * several JavaScript engines to answer two questions: are the numbers the same bit for bit, and how long do they take?
 * No imports and no DOM: runs in Node, in the jsc shell and in a page.
 */
export function mulberry32(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- strict math: + - * / sqrt only (IEEE-754 says these are correctly rounded, so every engine agrees) -----------
const LN2HI = 0.693147180369123816490, LN2LO = 1.90821492927058770002e-10;
const pow2 = k => { let r = 1, b = k < 0 ? 0.5 : 2, n = Math.abs(k); while (n) { if (n & 1) r *= b; b *= b; n >>= 1; } return r; };
export function sExp(x) {
  if (x > 709) return Infinity; if (x < -745) return 0;
  const k = Math.round(x / 0.6931471805599453), r = (x - k * LN2HI) - k * LN2LO;
  let t = 1, s = 1; for (let i = 1; i <= 18; i++) { t = t * r / i; s += t; }
  return k < -1000 ? s * pow2(k + 100) * pow2(-100) : s * pow2(k);
}
export function sLog(x) {
  if (x <= 0) return x === 0 ? -Infinity : NaN;
  let k = 0; while (x > 1.4142135623730951) { x /= 2; k++; } while (x < 0.7071067811865476) { x *= 2; k--; }
  const f = (x - 1) / (x + 1), z = f * f; let s = 0; for (let i = 27; i >= 1; i -= 2) s = s * z + 1 / i;
  return k * LN2HI + (2 * f * s + k * LN2LO);
}
export const strict = { exp: sExp, log: sLog, tanh: x => { const a = sExp(x), b = sExp(-x); return (a - b) / (a + b); },
  // Normal numbers from 12 uniforms (Irwin-Hall): no log, no cos.
  normal: u => () => { let s = -6; for (let i = 0; i < 12; i++) s += u(); return s; } };
export const naive = { exp: Math.exp, log: Math.log, tanh: Math.tanh,
  normal: u => () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };

// ---- datasets ----------------------------------------------------------------------------------------------------
export function line(M, seed, n) { const u = mulberry32(seed), g = M.normal(u); return Array.from({ length: n }, () => { const x = u() * 10; return [x, 3 + 2 * x + g() * 2]; }); }
export function wave(M, seed, n) { const u = mulberry32(seed), g = M.normal(u); return Array.from({ length: n }, () => { const x = u() * 2 - 1; return [x, 4 * x * x * x - 2 * x + g() * 0.25]; }); }
export function blobs(M, seed, n, k, spread) { const u = mulberry32(seed), g = M.normal(u); const C = [[-2, -1], [2, 0], [0, 2.5], [3, 3]]; const X = [], y = []; for (let i = 0; i < n; i++) { const c = i % k; X.push([C[c][0] + g() * spread, C[c][1] + g() * spread]); y.push(c); } return { X, y }; }
export function rings(M, seed, n) { const u = mulberry32(seed), g = M.normal(u); const X = [], y = []; while (X.length < n) { const a = u() * 6 - 3, b = u() * 6 - 3, r = a * a + b * b; const c = r < 2.2 ? 0 : r > 3.4 && r < 8 ? 1 : -1; if (c >= 0) { X.push([a + g() * 0.15, b + g() * 0.15]); y.push(c); } } return { X, y }; }

// ---- linear algebra ----------------------------------------------------------------------------------------------
export function qrSolve(A, b) { // least squares by Householder QR
  const m = A.length, n = A[0].length, R = A.map(r => r.slice()), y = b.slice();
  for (let k = 0; k < n; k++) {
    let s = 0; for (let i = k; i < m; i++) s += R[i][k] * R[i][k]; s = Math.sqrt(s); if (s === 0) continue;
    if (R[k][k] > 0) s = -s; const v = []; for (let i = k; i < m; i++) v.push(R[i][k]); v[0] -= s;
    let vv = 0; for (const t of v) vv += t * t; if (vv === 0) continue;
    for (let j = k; j < n; j++) { let d = 0; for (let i = k; i < m; i++) d += v[i - k] * R[i][j]; d = 2 * d / vv; for (let i = k; i < m; i++) R[i][j] -= d * v[i - k]; }
    let d = 0; for (let i = k; i < m; i++) d += v[i - k] * y[i]; d = 2 * d / vv; for (let i = k; i < m; i++) y[i] -= d * v[i - k];
  }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j]; x[i] = s / R[i][i]; } return x;
}
const powers = (x, d) => { const r = [1]; for (let i = 1; i <= d; i++) r.push(r[i - 1] * x); return r; };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

// ---- models ------------------------------------------------------------------------------------------------------
export function gd(data, lr, steps) { let w = 0, b = 0; const loss = []; const n = data.length; for (let t = 0; t < steps; t++) { let gw = 0, gb = 0, L = 0; for (const [x, y] of data) { const e = w * x + b - y; gw += e * x; gb += e; L += e * e; } loss.push(L / n); w -= lr * 2 * gw / n; b -= lr * 2 * gb / n; } return { w, b, loss }; }
export function ridge(X, y, a) { const n = X[0].length; const A = X.map(r => r.slice()), b = y.slice(); const s = Math.sqrt(a); for (let j = 1; j < n; j++) { const r = new Array(n).fill(0); r[j] = s; A.push(r); b.push(0); } return qrSolve(A, b); }
export function lasso(X, y, a, iters) { const m = X.length, n = X[0].length, w = new Array(n).fill(0); const z = []; for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < m; i++) s += X[i][j] * X[i][j]; z.push(s / m); } const r = y.slice(); for (let t = 0; t < iters; t++) for (let j = 0; j < n; j++) { let rho = 0; for (let i = 0; i < m; i++) rho += X[i][j] * (r[i] + X[i][j] * w[j]); rho /= m; const nw = j === 0 ? rho / z[j] : (rho > a ? rho - a : rho < -a ? rho + a : 0) / z[j]; const d = nw - w[j]; if (d !== 0) for (let i = 0; i < m; i++) r[i] -= X[i][j] * d; w[j] = nw; } return w; }
export function knn(X, y, k, q, classes) { const d = X.map((p, i) => [(p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]), i]); d.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = new Array(classes).fill(0); for (let i = 0; i < k; i++) c[y[d[i][1]]]++; let m = 0; for (let i = 1; i < classes; i++) if (c[i] > c[m]) m = i; return m; }
export function logreg(M, X, y, lr, steps) { let w = [0, 0], b = 0; const loss = [], n = X.length; for (let t = 0; t < steps; t++) { let g0 = 0, g1 = 0, gb = 0, L = 0; for (let i = 0; i < n; i++) { const p = 1 / (1 + M.exp(-(w[0] * X[i][0] + w[1] * X[i][1] + b))), e = p - y[i]; g0 += e * X[i][0]; g1 += e * X[i][1]; gb += e; L -= y[i] ? M.log(p) : M.log(1 - p); } loss.push(L / n); w[0] -= lr * g0 / n; w[1] -= lr * g1 / n; b -= lr * gb / n; } return { w, b, loss }; }
export function naiveBayes(M, docs, labels, q) { const vocab = [...new Set(docs.flat())].sort(); const s = [0, 0]; for (const c of [0, 1]) { const own = docs.filter((_, i) => labels[i] === c); const all = own.flat(); s[c] = M.log(own.length / docs.length); for (const w of q) s[c] += M.log((all.filter(t => t === w).length + 1) / (all.length + vocab.length)); } return s; }
// CART (Gini for classes, variance for numbers). `feats` picks the candidate features of a node.
export function tree(X, y, depth, min, feats) {
  const cls = 2, build = (idx, d) => {
    const c = new Array(cls).fill(0); for (const i of idx) c[y[i]]++; const p1 = c[1] / idx.length; const node = { p: p1, n: idx.length };
    if (d >= depth || idx.length < min || c[0] === 0 || c[1] === 0) return node;
    const gini = (a, b) => { const n = a + b; return n === 0 ? 0 : 1 - (a * a + b * b) / (n * n); }; const base = gini(c[0], c[1]); let best = null;
    for (const f of feats(X[0].length)) { const s = idx.slice().sort((a, b) => X[a][f] - X[b][f] || a - b); let l0 = 0, l1 = 0; for (let i = 0; i < s.length - 1; i++) { if (y[s[i]]) l1++; else l0++; const v = X[s[i]][f], w = X[s[i + 1]][f]; if (v === w) continue; const nl = i + 1, nr = s.length - nl; const g = base - (nl * gini(l0, l1) + nr * gini(c[0] - l0, c[1] - l1)) / s.length; if (!best || g > best.g + 1e-12) best = { g, f, t: (v + w) / 2 }; } }
    if (!best || best.g <= 1e-12) return node; node.f = best.f; node.t = best.t; node.g = best.g;
    node.l = build(idx.filter(i => X[i][best.f] <= best.t), d + 1); node.r = build(idx.filter(i => X[i][best.f] > best.t), d + 1); return node;
  }; return build(X.map((_, i) => i), 0);
}
export const treeP = (t, q) => { while (t.f !== undefined) t = q[t.f] <= t.t ? t.l : t.r; return t.p; };
export function forest(X, y, trees, depth, seed) { const u = mulberry32(seed), out = []; for (let t = 0; t < trees; t++) { const idx = X.map(() => Math.floor(u() * X.length)); out.push(tree(idx.map(i => X[i]), idx.map(i => y[i]), depth, 2, () => [Math.floor(u() * X[0].length)])); } return out; }
function regTree(X, r, depth) { const build = (idx, d) => { let s = 0; for (const i of idx) s += r[i]; const node = { p: s / idx.length }; if (d >= depth || idx.length < 4) return node; let best = null; for (let f = 0; f < X[0].length; f++) { const o = idx.slice().sort((a, b) => X[a][f] - X[b][f] || a - b); let l = 0; for (let i = 0; i < o.length - 1; i++) { l += r[o[i]]; if (X[o[i]][f] === X[o[i + 1]][f]) continue; const nl = i + 1, nr = o.length - nl, g = l * l / nl + (s - l) * (s - l) / nr - s * s / idx.length; if (!best || g > best.g + 1e-12) best = { g, f, t: (X[o[i]][f] + X[o[i + 1]][f]) / 2 }; } } if (!best || best.g <= 1e-12) return node; node.f = best.f; node.t = best.t; node.l = build(idx.filter(i => X[i][best.f] <= best.t), d + 1); node.r = build(idx.filter(i => X[i][best.f] > best.t), d + 1); return node; }; return build(X.map((_, i) => i), 0); }
export function boost(M, X, y, rounds, lr, depth) { const F = new Array(X.length).fill(0), ts = [], loss = []; for (let t = 0; t < rounds; t++) { const p = F.map(f => 1 / (1 + M.exp(-f))); let L = 0; for (let i = 0; i < y.length; i++) L -= y[i] ? M.log(p[i]) : M.log(1 - p[i]); loss.push(L / y.length); const tr = regTree(X, y.map((v, i) => v - p[i]), depth); ts.push(tr); for (let i = 0; i < X.length; i++) F[i] += lr * treeP(tr, X[i]); } return { ts, loss, score: q => { let s = 0; for (const t of ts) s += lr * treeP(t, q); return s; } }; }
export function svm(M, X, y01, C, gamma, passes) { // simplified SMO, RBF, deterministic second choice
  const n = X.length, y = y01.map(v => v ? 1 : -1), K = X.map(a => X.map(b => M.exp(-gamma * ((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]))))); const al = new Array(n).fill(0); let b = 0; const f = i => { let s = b; for (let j = 0; j < n; j++) if (al[j]) s += al[j] * y[j] * K[j][i]; return s; };
  let pass = 0, it = 0; while (pass < passes && it++ < 200) { let ch = 0; for (let i = 0; i < n; i++) { const Ei = f(i) - y[i]; if (!((y[i] * Ei < -1e-3 && al[i] < C) || (y[i] * Ei > 1e-3 && al[i] > 0))) continue; const j = (i + 1 + (it * 7) % (n - 1)) % n; const Ej = f(j) - y[j], ai = al[i], aj = al[j]; const [Lo, Hi] = y[i] !== y[j] ? [Math.max(0, aj - ai), Math.min(C, C + aj - ai)] : [Math.max(0, ai + aj - C), Math.min(C, ai + aj)]; if (Lo === Hi) continue; const eta = 2 * K[i][j] - 2; if (eta >= 0) continue; let nj = aj - y[j] * (Ei - Ej) / eta; nj = Math.min(Hi, Math.max(Lo, nj)); if (Math.abs(nj - aj) < 1e-5) continue; al[j] = nj; al[i] = ai + y[i] * y[j] * (aj - nj); const b1 = b - Ei - y[i] * (al[i] - ai) - y[j] * (nj - aj) * K[i][j], b2 = b - Ej - y[i] * (al[i] - ai) * K[i][j] - y[j] * (nj - aj); b = al[i] > 0 && al[i] < C ? b1 : nj > 0 && nj < C ? b2 : (b1 + b2) / 2; ch++; } pass = ch ? 0 : pass + 1; }
  return { al, b, score: q => { let s = b; for (let j = 0; j < n; j++) if (al[j]) s += al[j] * y[j] * M.exp(-gamma * ((X[j][0] - q[0]) * (X[j][0] - q[0]) + (X[j][1] - q[1]) * (X[j][1] - q[1]))); return s; } }; }
export function kmeans(X, k, seed, pp) { const u = mulberry32(seed); const d2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]); let C = [X[Math.floor(u() * X.length)].slice()]; while (C.length < k) { if (!pp) { C.push(X[Math.floor(u() * X.length)].slice()); continue; } const w = X.map(p => { let m = Infinity; for (const c of C) m = Math.min(m, d2(p, c)); return m; }); let s = 0; for (const v of w) s += v; let t = u() * s, i = 0; while (i < w.length - 1 && (t -= w[i]) > 0) i++; C.push(X[i].slice()); } const steps = []; let a = []; for (let it = 0; it < 100; it++) { const na = X.map(p => { let m = 0; for (let c = 1; c < k; c++) if (d2(p, C[c]) < d2(p, C[m])) m = c; return m; }); let inertia = 0; X.forEach((p, i) => { inertia += d2(p, C[na[i]]); }); steps.push(inertia); if (na.every((v, i) => v === a[i])) break; a = na; C = C.map((c, j) => { let x = 0, y = 0, n = 0; X.forEach((p, i) => { if (a[i] === j) { x += p[0]; y += p[1]; n++; } }); return n ? [x / n, y / n] : c; }); } return { C, a, steps }; }
export function silhouette(X, a, k) { const D = (p, q) => Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])); let s = 0; X.forEach((p, i) => { const sum = new Array(k).fill(0), cnt = new Array(k).fill(0); X.forEach((q, j) => { if (i !== j) { sum[a[j]] += D(p, q); cnt[a[j]]++; } }); const own = cnt[a[i]] ? sum[a[i]] / cnt[a[i]] : 0; let b = Infinity; for (let c = 0; c < k; c++) if (c !== a[i] && cnt[c]) b = Math.min(b, sum[c] / cnt[c]); s += cnt[a[i]] ? (b - own) / Math.max(own, b) : 0; }); return s / X.length; }
export function linkage(X, kind) { const D = (p, q) => Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])); let g = X.map((_, i) => [i]); const merges = []; while (g.length > 1) { let best = null; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { let v = kind === 'single' ? Infinity : 0; for (const a of g[i]) for (const b of g[j]) { const d = D(X[a], X[b]); v = kind === 'single' ? Math.min(v, d) : kind === 'complete' ? Math.max(v, d) : v + d; } if (kind === 'average') v /= g[i].length * g[j].length; if (!best || v < best.v) best = { v, i, j }; } merges.push(best.v); g[best.i] = g[best.i].concat(g[best.j]); g.splice(best.j, 1); } return merges; }
export function dbscan(X, eps, min) { const n = X.length, lab = new Array(n).fill(-2); const nb = i => { const r = []; for (let j = 0; j < n; j++) { const a = X[i][0] - X[j][0], b = X[i][1] - X[j][1]; if (a * a + b * b <= eps * eps) r.push(j); } return r; }; let c = -1; for (let i = 0; i < n; i++) { if (lab[i] !== -2) continue; const s = nb(i); if (s.length < min) { lab[i] = -1; continue; } lab[i] = ++c; const q = s.slice(); while (q.length) { const j = q.shift(); if (lab[j] === -1) lab[j] = c; if (lab[j] !== -2) continue; lab[j] = c; const t = nb(j); if (t.length >= min) q.push(...t); } } return lab; }
export function pca(X) { const n = X.length, d = X[0].length, mu = new Array(d).fill(0); for (const r of X) for (let j = 0; j < d; j++) mu[j] += r[j] / n; const C = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => { let s = 0; for (const r of X) s += (r[a] - mu[a]) * (r[b] - mu[b]); return s / n; })); const out = []; for (let k = 0; k < 2; k++) { let v = Array.from({ length: d }, (_, i) => 1 / (i + 1)), l = 0; for (let t = 0; t < 500; t++) { const w = C.map(r => dot(r, v)); l = Math.sqrt(dot(w, w)); v = w.map(x => x / l); } out.push(l, ...v); for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) C[a][b] -= l * v[a] * v[b]; } return out; }
export function roc(score, y) { const o = score.map((s, i) => [s, y[i], i]).sort((a, b) => b[0] - a[0] || a[2] - b[2]); const P = y.filter(v => v).length, N = y.length - P; let tp = 0, fp = 0, auc = 0, pt = 0, pf = 0; for (let i = 0; i < o.length; i++) { if (o[i][1]) tp++; else fp++; if (i === o.length - 1 || o[i + 1][0] !== o[i][0]) { auc += (fp / N - pf) * (tp / P + pt) / 2; pt = tp / P; pf = fp / N; } } return auc; }
export function shapley(fn, x, base) { const d = x.length, phi = new Array(d).fill(0), fact = [1]; for (let i = 1; i <= d; i++) fact.push(fact[i - 1] * i); for (let m = 0; m < 1 << d; m++) { let sz = 0; const q = base.slice(); for (let j = 0; j < d; j++) if (m >> j & 1) { sz++; q[j] = x[j]; } const v = fn(q); for (let j = 0; j < d; j++) phi[j] += (m >> j & 1) ? v * fact[sz - 1] * fact[d - sz] / fact[d] : -v * fact[sz] * fact[d - sz - 1] / fact[d]; } return phi; }
export function mlp(M, X, y, hidden, epochs, lr, seed) { const u = mulberry32(seed), sizes = [2, ...hidden, 1]; const W = [], B = []; for (let l = 1; l < sizes.length; l++) { const s = Math.sqrt(6 / (sizes[l - 1] + sizes[l])); W.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => (u() * 2 - 1) * s))); B.push(new Array(sizes[l]).fill(0)); } const loss = []; const n = X.length; for (let e = 0; e < epochs; e++) { const gW = W.map(m => m.map(r => r.map(() => 0))), gB = B.map(b => b.map(() => 0)); let L = 0; for (let i = 0; i < n; i++) { const A = [X[i]]; for (let l = 0; l < W.length; l++) A.push(W[l].map((r, k) => { const z = dot(r, A[l]) + B[l][k]; return l === W.length - 1 ? 1 / (1 + M.exp(-z)) : M.tanh(z); })); const p = A[A.length - 1][0]; L -= y[i] ? M.log(p) : M.log(1 - p); let d = [p - y[i]]; for (let l = W.length - 1; l >= 0; l--) { for (let k = 0; k < d.length; k++) { gB[l][k] += d[k]; for (let j = 0; j < A[l].length; j++) gW[l][k][j] += d[k] * A[l][j]; } if (l) { const nd = A[l].map((a, j) => { let s = 0; for (let k = 0; k < d.length; k++) s += W[l][k][j] * d[k]; return s * (1 - a * a); }); d = nd; } } } loss.push(L / n); for (let l = 0; l < W.length; l++) for (let k = 0; k < W[l].length; k++) { B[l][k] -= lr * gB[l][k] / n; for (let j = 0; j < W[l][k].length; j++) W[l][k][j] -= lr * gW[l][k][j] / n; } } return { loss, W, B, p: q => { let a = q; for (let l = 0; l < W.length; l++) a = W[l].map((r, k) => { const z = dot(r, a) + B[l][k]; return l === W.length - 1 ? 1 / (1 + M.exp(-z)) : M.tanh(z); }); return a[0]; } }; }

// ---- the probe ---------------------------------------------------------------------------------------------------
const GRID = 60; const grid = fn => { const out = []; for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) out.push(fn([-4 + 8 * j / (GRID - 1), -4 + 8 * i / (GRID - 1)])); return out; };
export function cases(M) {
  const L = line(M, 7, 100), Wv = wave(M, 11, 30), R = rings(M, 5, 200), Bl = blobs(M, 3, 200, 3, 0.8), B2 = blobs(M, 9, 200, 2, 1.1), small = blobs(M, 13, 60, 3, 0.7).X;
  const poly = d => Wv.map(([x]) => powers(x, d)), wy = Wv.map(p => p[1]);
  const wide = (() => { const u = mulberry32(21), g = M.normal(u); return Array.from({ length: 150 }, () => { const a = g(), b = g(); return Array.from({ length: 8 }, (_, j) => a * (j + 1) / 4 + b * (8 - j) / 5 + g() * 0.3); }); })();
  const docs = Array.from({ length: 40 }, (_, i) => { const u = mulberry32(100 + i); return Array.from({ length: 12 }, () => 'w' + Math.floor(u() * u() * 30 + (i % 2) * 4)); });
  return {
    'data: line, rings, blobs': () => [...L.flat(), ...R.X.flat(), ...Bl.X.flat()],
    'ML05 linear regression, 300 GD steps (n=100)': () => { const r = gd(L, 0.01, 300); return [r.w, r.b, ...r.loss]; },
    'ML06 polynomial fits, degree 1-12 (n=30)': () => { const o = []; for (let d = 1; d <= 12; d++) o.push(...qrSolve(poly(d), wy)); return o; },
    'ML07 ridge + lasso paths, 20 alphas': () => { const o = []; for (let i = 0; i < 20; i++) { let a = 10; for (let k = 0; k < i; k++) a *= 0.6; o.push(...ridge(poly(9), wy, a), ...lasso(poly(9), wy, a / 50, 200)); } return o; },
    'ML08 k-NN boundary 60x60 (n=200)': () => grid(q => knn(R.X, R.y, 7, q, 2)),
    'ML09 logistic regression, 500 steps + boundary': () => { const r = logreg(M, B2.X, B2.y, 0.3, 500); return [...r.w, r.b, ...r.loss, ...grid(q => r.w[0] * q[0] + r.w[1] * q[1] + r.b > 0 ? 1 : 0)]; },
    'ML10 naive Bayes, 40 documents': () => { const o = []; for (let i = 0; i < 40; i++) o.push(...naiveBayes(M, docs, docs.map((_, j) => j % 2), docs[i])); return o; },
    'ML11 decision tree depth 6 + boundary': () => { const t = tree(R.X, R.y, 6, 2, n => [...Array(n).keys()]); return grid(q => treeP(t, q)); },
    'ML12 random forest, 50 trees + boundary': () => { const f = forest(R.X, R.y, 50, 6, 17); return grid(q => { let s = 0; for (const t of f) s += treeP(t, q); return s / f.length; }); },
    'ML13 boosting, 100 rounds + boundary': () => { const b = boost(M, R.X, R.y, 100, 0.2, 3); return [...b.loss, ...grid(b.score)]; },
    'ML14 RBF SVM (n=120) + boundary': () => { const s = svm(M, R.X.slice(0, 120), R.y.slice(0, 120), 1, 0.8, 3); return [...s.al, s.b, ...grid(s.score)]; },
    'ML16 k-means elbow k=1-8 x10 + silhouette': () => { const o = []; for (let k = 1; k <= 8; k++) { let best = null; for (let s = 0; s < 10; s++) { const r = kmeans(Bl.X, k, 1000 * k + s, true); const v = r.steps[r.steps.length - 1]; if (!best || v < best.v) best = { v, r }; } o.push(best.v); if (k > 1) o.push(silhouette(Bl.X, best.r.a, k)); } return o; },
    'ML17 linkage x3 (n=60) + DBSCAN (n=200)': () => [...linkage(small, 'single'), ...linkage(small, 'complete'), ...linkage(small, 'average'), ...dbscan(R.X, 0.5, 5)],
    'ML18 PCA, 8 features (n=150)': () => pca(wide),
    'ML19 ROC-AUC (n=200)': () => { const r = logreg(M, B2.X, B2.y, 0.3, 100); return [roc(B2.X.map(q => r.w[0] * q[0] + r.w[1] * q[1] + r.b), B2.y)]; },
    'ML20/22 5-fold CV x 20 settings (k-NN)': () => { const o = []; for (let k = 1; k <= 39; k += 2) { let ok = 0; for (let f = 0; f < 5; f++) { const tr = R.X.map((_, i) => i).filter(i => i % 5 !== f); const tx = tr.map(i => R.X[i]), ty = tr.map(i => R.y[i]); R.X.forEach((q, i) => { if (i % 5 === f && knn(tx, ty, k, q, 2) === R.y[i]) ok++; }); } o.push(ok / R.X.length); } return o; },
    'ML24 exact Shapley, 8 features, boosted trees': () => { const b = boost(M, wide, wide.map(r => r[0] + r[7] > 0 ? 1 : 0), 40, 0.2, 3); return shapley(b.score, wide[0], wide[1]); },
    'DL MLP 2-8-8-1, 500 epochs (n=200) + boundary': () => { const r = mlp(M, R.X, R.y, [8, 8], 500, 0.5, 23); return [...r.loss, ...grid(r.p)]; },
  };
}
const buf = new DataView(new ArrayBuffer(8));
export function digest(nums) { let h = 0x811c9dc5; for (const x of nums) { buf.setFloat64(0, x); for (let i = 0; i < 8; i++) { h ^= buf.getUint8(i); h = Math.imul(h, 0x01000193) >>> 0; } } return h.toString(16).padStart(8, '0'); }
/** What a learner sees: numbers to 4 decimals. */
const shown = nums => digest(nums.map(x => Number(x.toFixed(4)) + 0));
export function probe(now, rounds = 3) {
  const out = {};
  for (const [variant, M] of [['naive', naive], ['strict', strict]]) { const cs = cases(M); for (const [name, fn] of Object.entries(cs)) { let best = Infinity, first = 0, nums; for (let r = 0; r < rounds; r++) { const t = now(); nums = fn(); const ms = now() - t; if (r === 0) first = ms; best = Math.min(best, ms); } (out[name] ??= {})[variant] = { bits: digest(nums), shown: shown(nums), first: +first.toFixed(2), best: +best.toFixed(2), values: nums.length }; } }
  return out;
}
/** Math.* on 20,000 fixed inputs. */
export function mathBits() { const u = mulberry32(4242), xs = Array.from({ length: 20000 }, () => u() * 20 - 10), out = {}; const fns = { exp: Math.exp, log: x => Math.log(Math.abs(x) + 1e-9), sin: Math.sin, cos: Math.cos, tanh: Math.tanh, pow: x => Math.pow(Math.abs(x), 1.7), 'x**3': x => x ** 3, log2: x => Math.log2(Math.abs(x) + 1e-9), log1p: x => Math.log1p(Math.abs(x)), expm1: Math.expm1, cbrt: Math.cbrt, hypot: x => Math.hypot(x, 3.3), sqrt: x => Math.sqrt(Math.abs(x)), strictExp: sExp, strictLog: x => sLog(Math.abs(x) + 1e-9) }; for (const [k, f] of Object.entries(fns)) out[k] = digest(xs.map(f)); return out; }
