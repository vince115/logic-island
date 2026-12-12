# Diagnosis only, not for main: what the renderer's threads did during the slowest run of a check.
import json, sys, collections
ev = json.load(open(sys.argv[1])); ev = ev.get('traceEvents', ev)
marks = sorted([e for e in ev if e.get('name', '').startswith('zz-')], key=lambda e: e['ts'])
pid, tid = marks[0]['pid'], marks[0]['tid']; press = marks[0]['ts']
A = [e['ts'] for e in marks if e['name'] == 'zz-ADDED-check']; B = [e['ts'] for e in marks if e['name'] == 'zz-REMOVED-check']
runs = list(zip(A, B)); print('press to first frame', round((A[0] - press) / 1000), 'runs', [round((b - a) / 1000) for a, b in runs])
names = {(e['pid'], e['tid']): e['args']['name'] for e in ev if e.get('name') == 'thread_name'}
X = [e for e in ev if e.get('ph') == 'X' and e.get('dur')]
main = sorted([e for e in X if e['pid'] == pid and e['tid'] == tid], key=lambda e: (e['ts'], -e['dur']))
def union(sel, lo, hi):
    t, end = 0, lo
    for e in sorted(sel, key=lambda e: e['ts']):
        a, b = max(e['ts'], end), min(e['ts'] + e['dur'], hi)
        if b > a: t += b - a; end = b
    return t
def self_times(lo, hi):
    out, stack = collections.Counter(), []
    for e in main:
        if e['ts'] >= hi or e['ts'] + e['dur'] <= lo: continue
        while stack and stack[-1][1] <= e['ts']: stack.pop()
        d = (min(e['ts'] + e['dur'], hi) - max(e['ts'], lo)) / 1000
        a = e.get('args', {}); dd = a.get('data') or a.get('beginData') or {}; u = dd.get('url', '') if isinstance(dd, dict) else ''
        who = 'page' if '/_next/' in u else 'frame' if 'srcdoc' in u else stack[-1][2] if stack else ''
        key = (e['name'], who)
        if stack: out[stack[-1][0]] -= d
        out[key] += d; stack.append((key, e['ts'] + e['dur'], who))
    return out
order = sorted(range(len(runs)), key=lambda i: runs[i][0] - runs[i][1])
for i in [order[0], order[-1]]:
    lo, hi = runs[i]; print(f'run {i + 1}: {round((hi - lo) / 1000)} ms, main thread busy', round(union(main, lo, hi) / 1000))
    for (n, w), d in self_times(lo, hi).most_common(14): print(f'   {d:7.0f} {n} {w}')
    other = collections.Counter()
    for k in {(e['pid'], e['tid']) for e in X}:
        if k != (pid, tid): other[(names.get(k, '?'), 'same' if k[0] == pid else 'other')] += union([e for e in X if (e['pid'], e['tid']) == k], lo, hi) / 1000
    print('   other threads', [(k, round(v)) for k, v in other.most_common(7)])
lo, hi = runs[order[0]]; step = 500000; t = lo
while t < hi:
    c = self_times(t, min(t + step, hi)); print(f'   {round((t - lo) / 1000):6} busy {round(union(main, t, min(t + step, hi)) / 1000):4}', [(n, w, round(d)) for (n, w), d in c.most_common(4)]); t += step
