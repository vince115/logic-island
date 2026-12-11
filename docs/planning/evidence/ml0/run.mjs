/*
 * ENG-ML0: runs probe.mjs in Node and in the Playwright browsers, and writes results.json beside this file. Run it from
 * a project directory with its packages installed. A browser that is missing or does not start is reported, not hidden.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { mathBits, probe } from './probe.mjs';
const pw = createRequire(`${process.cwd()}/package.json`)('@playwright/test');
const src = readFileSync(new URL('./probe.mjs', import.meta.url), 'utf8').replace(/^export /gm, '');
const res = { node: { ua: `node ${process.version}`, probe: probe(() => performance.now()), math: mathBits() } };
async function run(name, type, rate) {
  let b;
  try {
    b = await type.launch(); const page = await b.newPage(); await page.setContent('<!doctype html><title>probe</title>'); await page.addScriptTag({ content: src });
    if (rate) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate });
    res[name] = await page.evaluate('({ ua: navigator.userAgent, probe: probe(() => performance.now()), math: mathBits() })');
  } catch (e) { console.error(`${name}: not measured (${e.message.split('\n')[0]})`); } finally { await b?.close(); }
}
await run('chromium', pw.chromium); await run('chromium 6x', pw.chromium, 6); await run('chromium 20x', pw.chromium, 20); await run('firefox', pw.firefox); await run('webkit', pw.webkit);
const eng = Object.keys(res), kinds = f => new Set(eng.map(e => f(res[e]))).size;
console.log(eng.join(' | '));
for (const k of Object.keys(res.node.probe)) console.log(k.padEnd(50), `naive: ${kinds(r => r.probe[k].naive.bits)} bit patterns, ${kinds(r => r.probe[k].naive.shown)} shown | strict: ${kinds(r => r.probe[k].strict.bits)}, ${kinds(r => r.probe[k].strict.shown)} | strict first run, ms: ${eng.map(e => res[e].probe[k].strict.first).join(' / ')}`);
for (const k of Object.keys(res.node.math)) console.log(`Math ${k}: ${kinds(r => r.math[k])} bit patterns`);
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(res));
