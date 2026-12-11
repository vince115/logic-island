// ENG-ML0: loads Pyodide from jsDelivr in headless browsers (nothing is written to the project), times it, and checks
// the probe's algorithms against scikit-learn. Run it from a project directory with its packages installed.
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { writeFileSync } from 'node:fs';
import * as P from './probe.mjs';
const pw = createRequire(`${process.cwd()}/package.json`)('@playwright/test');
const BASE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const M = P.strict, L = P.line(M, 7, 100), B = P.blobs(M, 9, 200, 2, 1.1), R = P.rings(M, 5, 200), Bl = P.blobs(M, 3, 200, 3, 0.8), Wv = P.wave(M, 11, 30);
const data = JSON.stringify({ L, B, R, Bl, Wv });
const PY = `
import json, numpy as np
from sklearn.linear_model import LinearRegression, LogisticRegression, Ridge
from sklearn.tree import DecisionTreeClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.cluster import KMeans, DBSCAN
from sklearn.metrics import roc_auc_score, silhouette_score
from sklearn.svm import SVC
d=json.loads(DATA); out={}
L=np.array(d['L']); m=LinearRegression().fit(L[:,:1],L[:,1]); out['linreg']=[float(m.intercept_),float(m.coef_[0])]
X=np.array(d['B']['X']); y=np.array(d['B']['y']); m=LogisticRegression(C=np.inf,tol=1e-10,max_iter=5000).fit(X,y); out['logreg']=[*map(float,m.coef_[0]),float(m.intercept_[0])]; out['auc']=float(roc_auc_score(y,m.decision_function(X)))
W=np.array(d['Wv']); A=np.vander(W[:,0],10,increasing=True); out['ridge']=[*map(float,Ridge(alpha=0.1).fit(A[:,1:],W[:,1]).coef_[:3])]
X=np.array(d['R']['X']); y=np.array(d['R']['y']); g=np.array([[-4+8*j/59,-4+8*i/59] for i in range(60) for j in range(60)])
out['knn']=KNeighborsClassifier(7).fit(X,y).predict(g).tolist()
t=DecisionTreeClassifier(max_depth=3,random_state=0).fit(X,y); out['tree']=[[int(f),float(v)] for f,v in zip(t.tree_.feature,t.tree_.threshold)]; out['treeg']=t.predict(g).tolist()
out['svm']=SVC(C=1,gamma=.8,tol=1e-6).fit(X,y).predict(g).tolist()
db=DBSCAN(eps=.5,min_samples=5).fit(X); out['db']=db.labels_.tolist()
X=np.array(d['Bl']['X']); k=KMeans(3,n_init=10,random_state=0).fit(X); out['km']=float(k.inertia_); out['sil']=float(silhouette_score(X,k.labels_))
json.dumps(out)`;
const s = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>py</title>'); }); await new Promise(f => s.listen(3127, '127.0.0.1', f));
const results = {}; let sk;
const go = async (name, type, opt = {}) => {
  const b = await type.launch(); try { const page = await (await b.newContext()).newPage(); await page.goto('http://127.0.0.1:3127/'); page.setDefaultTimeout(0);
    if (opt.cpu || opt.net) { const c = await page.context().newCDPSession(page); if (opt.cpu) await c.send('Emulation.setCPUThrottlingRate', { rate: opt.cpu }); if (opt.net) { await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: opt.lat, downloadThroughput: opt.net * 1e6 / 8, uploadThroughput: 1e6 / 8 }); } }
    const work = page.evaluate(async ({ BASE, PY, data }) => { const t0 = performance.now(), marks = {}; const at = k => { marks[k] = Math.round(performance.now() - t0); }; performance.setResourceTimingBufferSize(500);
      const { loadPyodide } = await import(BASE + 'pyodide.mjs'); const py = await loadPyodide({ indexURL: BASE }); at('core ready'); const heap = () => +(py._module.HEAP8.length / 1048576).toFixed(0); const mem = { core: heap() };
      await py.loadPackage(['numpy']); py.runPython('import numpy'); at('numpy imported'); mem.numpy = heap();
      await py.loadPackage(['pandas']); py.runPython('import pandas'); at('pandas imported'); mem.pandas = heap();
      await py.loadPackage(['scikit-learn']); at('sklearn fetched'); py.runPython('import sklearn.linear_model'); at('sklearn imported'); mem.sklearn = heap();
      py.globals.set('DATA', data); const out = py.runPython(PY); at('models fitted'); mem.end = heap();
      const res = performance.getEntriesByType('resource').map(e => [e.name.split('/').pop(), e.transferSize || e.encodedBodySize, Math.round(e.responseEnd - e.startTime)]);
      return { marks, mem, transferred: res.reduce((a, x) => a + x[1], 0), res, out: JSON.parse(out) }; }, { BASE, PY, data });
    const r = await Promise.race([work, new Promise((_, j) => setTimeout(() => j(new Error('over ' + (opt.max || 300) + ' s')), (opt.max || 300) * 1000).unref())]); sk ??= r.out; delete r.out; results[name] = r; console.log(name, JSON.stringify(r.marks), 'heap MB', JSON.stringify(r.mem), 'transferred MB', (r.transferred / 1e6).toFixed(2));
  } catch (e) { results[name] = { error: e.message.slice(0, 300) }; console.log(name, 'ERROR', e.message.slice(0, 300)); } finally { await b.close(); } };
await go('chromium', pw.chromium); await go('webkit', pw.webkit); await go('chromium 4x cpu + 9 Mbps', pw.chromium, { cpu: 4, net: 9, lat: 85 }); await go('chromium 6x cpu + 1.6 Mbps', pw.chromium, { cpu: 6, net: 1.6, lat: 150, max: 420 });
s.close(); writeFileSync(new URL('./pyodide.json', import.meta.url), JSON.stringify(results)); console.log(JSON.stringify(results.chromium?.res));
if (sk) { const g = []; for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) g.push([-4 + 8 * j / 59, -4 + 8 * i / 59]); const same = (a, b) => a.filter((v, i) => v === b[i]).length + '/' + a.length;
  console.log('linreg', sk.linreg, P.qrSolve(L.map(([x]) => [1, x]), L.map(p => p[1]))); const lr = P.logreg(M, B.X, B.y, 0.3, 20000); console.log('logreg', sk.logreg, [...lr.w, lr.b]); console.log('auc', sk.auc, P.roc(B.X.map(q => lr.w[0] * q[0] + lr.w[1] * q[1] + lr.b), B.y));
  console.log('ridge', sk.ridge, P.ridge(Wv.map(([x]) => Array.from({ length: 10 }, (_, i) => x ** i)), Wv.map(p => p[1]), 0.1).slice(1, 4));
  console.log('knn grid', same(sk.knn, g.map(q => P.knn(R.X, R.y, 7, q, 2)))); const t = P.tree(R.X, R.y, 3, 2, n => [...Array(n).keys()]); console.log('tree grid', same(sk.treeg, g.map(q => +(P.treeP(t, q) > 0.5))), sk.tree.slice(0, 4), [t.f, t.t]);
  const v = P.svm(M, R.X, R.y, 1, 0.8, 3); console.log('svm grid', same(sk.svm, g.map(q => +(v.score(q) > 0)))); const db = P.dbscan(R.X, 0.5, 5); console.log('dbscan', same(sk.db, db)); let best = Infinity, bk; for (let i = 0; i < 10; i++) { const k = P.kmeans(Bl.X, 3, 1000 * 3 + i, true); if (k.steps.at(-1) < best) { best = k.steps.at(-1); bk = k; } } console.log('kmeans', sk.km, best, 'silhouette', sk.sil, P.silhouette(Bl.X, bk.a, 3)); }
