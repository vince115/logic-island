import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WEB_VIEWPORT, type WebFiles, type WebRun, type WebStep } from '@/lib/webcode/lesson';
import { openWebBrowser, type WebBrowser } from './support/webcode-browser';

/*
 * FIX-FOCUS (2026-12-12): a page in a frame that the learner is not in (a check, or a preview running its tests) must not
 * take the keyboard focus from the lesson page. focus() in a frame moves the focus of the whole window, and in Chromium
 * scrolls the page around the frame too; so do showModal, closing a dialog, reporting an invalid form, a label's click
 * and select(). What the page itself sees must stay what a browser does.
 *
 * Each scenario therefore runs twice in Chromium: in a frame that has the window's focus (the browser's own behaviour,
 * the reference) and in one that has not, as on a lesson page. Both must log the same active element and the same events
 * in the same order, and in the second run the host page's focus must never move.
 */
let browser: WebBrowser | null = null;
beforeAll(async () => { browser = await openWebBrowser(); }, 60_000);
afterAll(async () => { await browser?.close(); });
const inBrowser = (name: string, fn: () => Promise<void>, timeout = 30_000) => it(name, async ctx => { if (!browser) return ctx.skip(); await fn(); }, timeout);
const run = (files: WebFiles, steps: WebStep[]): Promise<WebRun> => browser!.run({ files, steps, viewport: WEB_VIEWPORT });
const go = (event: string): WebStep => ({ do: 'dispatch', selector: 'body', event });
const logged = (r: WebRun) => r.console.map(l => l.text);

/** The host page: focus on its button, and every time it loses the focus to a frame counted: the window's blur, or the
 *  button's own where the browser sends the window none (Playwright's Firefox). */
const HOST = `(() => {
  if (!window.__host) { window.__host = { window: 0, button: 0 }; window.addEventListener('blur', e => { window.__host[e.target === window ? 'window' : 'button']++; }, true); }
  if (!document.getElementById('next')) { const next = document.createElement('button'); next.id = 'next'; next.textContent = 'next'; document.body.append(next); }
  document.getElementById('parent').focus(); window.__host.window = window.__host.button = 0;
})()`;
const host = () => browser!.evaluate<{ active: string; blurs: number }>("({ active: document.activeElement.id || document.activeElement.nodeName, blurs: window.__host.window || window.__host.button })");
beforeEach(async () => { await browser?.evaluate(HOST); });
/** Runs with the window's focus in the frame, as when the learner has clicked into it. */
async function focused<T>(fn: () => Promise<T>): Promise<T> {
  await browser!.evaluate(`window.__into = new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === 'IFRAME') { n.focus(); n.addEventListener('load', () => n.focus()); } }))); window.__into.observe(document.body, { childList: true });`);
  try { return await fn(); } finally { await browser!.evaluate('window.__into.disconnect()'); }
}

const HTML = `<button id="a">a</button><button id="b">b</button><button id="x" disabled>x</button><button id="h" hidden>h</button>
<button id="v" style="visibility:hidden">v</button><p id="p">p</p><div id="d" tabindex="0">d</div><div id="m" tabindex="-1">m</div>
<a id="link" href="#p">link</a><a id="plain">no address</a><div id="edit" contenteditable>edit</div><details><summary id="sum">s</summary>more</details>
<svg width="20" height="20"><circle id="dot" tabindex="0" r="5" cx="9" cy="9"/></svg><fieldset disabled><button id="infs">in</button></fieldset><div inert><button id="ininert">in</button></div>
<dialog id="dl"><p>t</p><button id="di">i</button><button id="di2">i2</button><form method="dialog"><button id="dsub">s</button></form></dialog>
<dialog id="de"><p>text</p></dialog><dialog id="da"><button>1</button><input autofocus id="dai"></dialog><dialog id="dn"><div id="dnd" tabindex="-1">not by Tab</div><button id="dni">i</button></dialog>
<form id="f" onsubmit="return false"><input id="r1" required><input id="r2" required><button id="fs">send</button></form><label id="lb" for="r1"><span id="ls">l</span></label>
<label id="lc">check <input type="checkbox" id="c"></label>`;
const page = (code: string): WebFiles => ({ html: HTML, js: `const g = {}; document.querySelectorAll('[id]').forEach(e => { g[e.id] = e; });
const { a, b, x, h, v, p, d, m, link, plain, edit, sum, dot, infs, ininert, dl, di, di2, dsub, de, da, dai, dn, dni, f, r1, r2, fs, lb, ls, lc, c } = g;
const ev = [], name = n => n.id || n.nodeName, at = () => name(document.activeElement);
['blur', 'focusout', 'focus', 'focusin', 'invalid', 'click', 'close'].forEach(t => document.addEventListener(t, e => ev.push(t + ':' + name(e.target) + (e.relatedTarget ? '>' + name(e.relatedTarget) : '')), true));
document.addEventListener('start', () => { console.log('the window has its focus in the frame: ' + document.hasFocus()); a.focus(); console.log('start: ' + at() + ' [' + ev.splice(0).join(' ') + ']'); });
document.addEventListener('act', () => { ${code}; console.log('then: ' + at() + ' [' + ev.splice(0).join(' ') + ']'); });
document.addEventListener('look', () => { console.log('once drawn: ' + at() + ' [' + ev.splice(0).join(' ') + ']'); });` });
const STEPS = [go('start'), go('act'), go('look'), go('look')];

/** What the page did with the focus in each case; `[name, code]`. */
const SAME: [string, string][] = [
  ['focus on another element', 'b.focus()'], ['focus where it is', 'a.focus()'], ['blur', 'a.blur()'], ['blur of an element without it', 'b.blur()'],
  ['a disabled button', 'x.focus()'], ['a hidden button', 'h.focus()'], ['an invisible button', 'v.focus()'], ['a paragraph', 'p.focus()'], ['an element not in the page', "document.createElement('button').focus()"],
  ['a button of a disabled fieldset', 'infs.focus()'], ['a button of an inert part', 'ininert.focus()'], ['tabindex 0', 'd.focus()'], ['tabindex -1', 'm.focus()'], ['a link', 'link.focus()'],
  ['an a without an address', 'plain.focus()'], ['an editable element', 'edit.focus()'], ['a summary', 'sum.focus()'], ['an SVG shape with tabindex', 'dot.focus()'], ['a field', 'r1.focus()'],
  ['a blur handler that moves the focus', "a.addEventListener('blur', () => d.focus(), { once: true }); b.focus()"], ['a focus handler that moves it on', "b.addEventListener('focus', () => d.focus(), { once: true }); b.focus()"],
  ['showModal: the first control', 'dl.showModal()'], ['showModal: nothing to focus', 'de.showModal()'], ['showModal: autofocus', 'da.showModal()'], ['showModal: tabindex -1 comes first', 'dn.showModal()'],
  ['showModal and close', 'dl.showModal(); dl.close()'], ['show and close', 'dl.show(); dl.close()'], ['close after the focus moved inside', 'dl.showModal(); di2.focus(); dl.close()'],
  ['show, focus outside, close', 'dl.show(); b.focus(); dl.close()'],
  ['behind a modal dialog nothing takes it', 'dl.showModal(); b.focus()'], ['a dialog over a dialog', 'dl.showModal(); da.showModal(); da.close()'], ['after a dialog the page is free again', 'dl.showModal(); dl.close(); b.focus()'],
  ['an invalid form that is sent', 'f.requestSubmit()'], ['sent with its button', 'fs.click()'], ['reportValidity of a form', 'f.reportValidity()'], ['reportValidity of a field', 'r2.reportValidity()'],
  ['checkValidity moves nothing', 'f.checkValidity(); r2.checkValidity()'], ['the first field handles invalid itself', "r1.addEventListener('invalid', e => e.preventDefault(), { once: true }); f.requestSubmit()"],
  ['both handle it', "[r1, r2].forEach(r => r.addEventListener('invalid', e => e.preventDefault(), { once: true })); f.requestSubmit()"],
  ['a label', 'lb.click()'], ['something in a label', 'ls.click()'], ['the label of a disabled field', 'r1.disabled = true; lb.click()'], ['a label around a checkbox', 'lc.click(); console.log("checked " + c.checked)'],
  ['a label whose click is cancelled', "lb.addEventListener('click', e => e.preventDefault()); lb.click()"], ['select', "r2.value = 'abc'; r2.select(); console.log(r2.selectionStart + '-' + r2.selectionEnd)"],
];
/** An element that can no longer have the focus loses it once the page is drawn again: the browser decides at which draw. */
const DRAWN: [string, string][] = [['the focused button becomes disabled', 'a.disabled = true'], ['becomes hidden', 'a.hidden = true'], ['becomes inert', 'a.inert = true'], ['its parent is hidden', 'document.body.hidden = true'],
  ['close when the opener is gone', 'dl.showModal(); a.hidden = true; dl.close()'], ['a form in the dialog closes it', 'dl.showModal(); dsub.click()'], ['disabled for a moment', 'a.disabled = true; a.disabled = false'], ['no longer of a kind that takes it', "d.focus(); d.removeAttribute('tabindex')"]];

describe('a page in a frame without the window\'s focus (FIX-FOCUS)', () => {
  inBrowser('sees the focus move as a browser moves it, and the host page keeps its own', async () => {
    const wrong: string[] = [], took: string[] = [];
    for (const [name, code] of SAME) {
      const reference = logged(await focused(() => run(page(code), STEPS)));
      expect(reference.slice(0, 2), `${name}: the reference run has the focus`).toEqual(['the window has its focus in the frame: true', 'start: a [focus:a focusin:a]']);
      await browser!.evaluate(HOST);
      const seen = logged(await run(page(code), STEPS)), after = await host();
      if (JSON.stringify(seen.slice(1)) !== JSON.stringify(reference.slice(1))) wrong.push(`${name}\n  browser: ${reference.slice(2).join(' | ')}\n  frame:   ${seen.slice(1).join(' | ')}`);
      if (seen[0] !== 'the window has its focus in the frame: false' || after.active !== 'parent' || after.blurs) took.push(`${name}: focus on ${after.active}, taken ${after.blurs}x`);
    }
    expect(wrong.join('\n'), 'differs from the browser').toBe('');
    expect(took.join('\n'), 'took the focus').toBe('');
  }, 180_000);
  inBrowser('an element that can no longer have it loses the focus, with the same events, once the page is drawn', async () => {
    /** Every event after the start, whichever draw it came with, and where the focus ended. */
    const sum = (r: WebRun) => { const lines = logged(r).slice(2); return { events: lines.flatMap(l => l.slice(l.indexOf('[') + 1, -1).split(' ').filter(Boolean)).sort(), end: lines.at(-1)!.split(' [')[0] }; };
    for (const [name, code] of DRAWN) {
      const steps = [...STEPS, go('look'), go('look')], reference = sum(await focused(() => run(page(code), steps)));
      await browser!.evaluate(HOST);
      expect(sum(await run(page(code), steps)), name).toEqual(reference);
      expect(await host(), name).toEqual({ active: 'parent', blurs: 0 });
    }
  });
  inBrowser('a focused element that leaves the page leaves the focus on the body', async () => {
    for (const code of ['a.remove()', 'a.parentNode.append(a)'])
      expect(logged(await run(page(code), STEPS)).at(-1), code).toBe('once drawn: BODY []');
    expect(await host()).toEqual({ active: 'parent', blurs: 0 });
  });
  // MOB11: a row is moved in its list (taken out, put back), and the script gives the focus back to its button at once.
  inBrowser('an element moved in the page and focused again in the same script has the focus', async () => {
    const code = 'document.body.append(a); console.log("moved: " + at()); a.focus()';
    /** Without the blur Chromium sends for an element taken out of the page (known limit). */
    const sum = (r: WebRun) => logged(r).slice(2).map(l => l.replace('blur:a focusout:a ', ''));
    const reference = sum(await focused(() => run(page(code), STEPS)));
    expect(reference.slice(0, 2)).toEqual(['moved: BODY', 'then: a [focus:a focusin:a]']);
    await browser!.evaluate(HOST);
    expect(sum(await run(page(code), STEPS))).toEqual(reference);
    expect(await host()).toEqual({ active: 'parent', blurs: 0 });
  });
  // MOB05: a page's own :focus rules hold for the element that has the focus, wherever the window's focus is.
  inBrowser('the page\'s :focus, :focus-visible and :focus-within rules hold as in a browser', async () => {
    const files: WebFiles = { html: '<main id="m"><input id="i"><button id="b">b</button></main><p id="k">k</p><button id="o">o</button>',
      css: `#i, #b, #k, #o, #m { outline: 0 solid black; border: 0 solid black; color: rgb(0, 0, 0); }
#i:focus { color: rgb(1, 0, 0); } @media all { #b:focus-visible { color: rgb(2, 0, 0); } } main:focus-within ~ #k { color: rgb(3, 0, 0); } #m { &:focus-within { color: rgb(4, 0, 0); } }
#b:not(:focus), #o:not(:focus) { border-width: 2px; } #o:FOCUS { color: rgb(5, 0, 0); } [title=":focus"] { color: rgb(6, 0, 0); } .a\\:focus { color: rgb(7, 0, 0); } input.low { color: rgb(8, 0, 0); } body #i.high { color: rgb(9, 0, 0); }`,
      js: `const g = id => document.getElementById(id), i = g('i'), b = g('b'), o = g('o');
const look = t => console.log(t + ' ' + ['m', 'i', 'b', 'k', 'o'].map(id => getComputedStyle(g(id)).color.match(/\\d+/)[0] + '/' + getComputedStyle(g(id)).borderTopWidth).join(' '));
i.addEventListener('focus', () => look('in focus'), { once: true }); i.addEventListener('blur', () => look('in blur'), { once: true });
document.addEventListener('go', () => { console.log('own ' + document.hasFocus()); look('start'); i.focus(); look('field'); i.className = 'low'; look('a weaker rule'); i.className = 'high'; look('a stronger rule'); b.focus(); look('button'); o.focus(); look('outside'); o.blur(); look('none');
  b.focus(); g('m').remove(); document.body.prepend(Object.assign(document.createElement('main'), { id: 'm' })); g('m').append(i, b); console.log(document.activeElement.nodeName); look('moved'); b.focus(); look('again'); });
document.addEventListener('late', () => { const s = document.createElement('style'); s.textContent = '#b:focus { border-width: 7px; }'; document.head.append(s); });
document.addEventListener('then', () => look('a style sheet added later'));` };
    const steps = [go('go'), go('late'), go('then')], reference = logged(await focused(() => run(files, steps)));
    expect(reference).toContain('own true');
    expect(reference.find(l => l.startsWith('field'))).toBe('field 4/0px 1/0px 0/2px 3/0px 0/2px');
    expect(reference.at(-1)).toContain('2/7px');
    await browser!.evaluate(HOST);
    const seen = logged(await run(files, steps));
    expect(seen).toContain('own false');
    expect(seen.slice(1)).toEqual(reference.slice(1));
    expect(await host()).toEqual({ active: 'parent', blurs: 0 });
  });
  inBrowser('a page without a :focus rule gets no attribute, and the outline never shows one', async () => {
    const files = (css: string): WebFiles => ({ html: '<main><button id="b">b</button></main>', css, js: "document.addEventListener('go', () => { document.getElementById('b').focus(); console.log([...document.querySelectorAll('*')].map(e => e.getAttributeNames().filter(n => n !== 'id').length).reduce((x, y) => x + y)); });" });
    const plain = await run(files('button { color: red; }'), [go('go')]), styled = await run(files('button:focus { color: red; }'), [go('go')]);
    expect(Number(logged(styled)[0])).toBeGreaterThan(Number(logged(plain)[0]));
    expect(logged(await run({ ...files('button { color: red; }'), js: "document.addEventListener('go', () => console.log([...document.querySelectorAll('*')].map(e => e.getAttributeNames().filter(n => n !== 'id').length).reduce((x, y) => x + y)));" }, [go('go')]))).toEqual(logged(plain));
    expect(plain.tree.length).toBeGreaterThan(1);
    expect(styled.tree).toEqual(plain.tree);
    expect(JSON.stringify(styled.tree)).not.toContain('data-li');
  });
  inBrowser('scrolls the focused element into view in the frame, as a browser does', async () => {
    const files: WebFiles = { html: '<div style="height:1500px"></div><button id="far">far</button><div id="box" style="height:80px;overflow:auto"><div style="height:400px"></div><button id="in">in</button></div><div style="height:1500px"></div>', css: 'body { margin: 0; }',
      js: "const at = () => console.log(Math.round(scrollY) + ' ' + Math.round(document.getElementById('box').scrollTop)), on = (t, fn) => document.addEventListener(t, () => { scrollTo(0, 0); fn(); at(); });\non('far', () => document.getElementById('far').focus()); on('off', () => document.getElementById('far').blur()); on('in', () => document.getElementById('in').focus()); on('still', () => document.getElementById('far').focus({ preventScroll: true })); on('part', () => { document.getElementById('far').blur(); scrollTo(0, document.getElementById('far').offsetTop - innerHeight + 5); document.getElementById('far').focus(); });" };
    const steps = [go('far'), go('off'), go('still'), go('in'), go('part')], numbers = (r: WebRun) => logged(r).map(t => t.split(' ').map(Number));
    const reference = numbers(await focused(() => run(files, steps)));
    expect(reference[0][0]).toBeGreaterThan(500);
    expect(reference[2]).toEqual([0, 0]);
    expect(reference[3][1]).toBeGreaterThan(200);
    const seen = numbers(await run(files, steps));
    expect(seen).toHaveLength(5);
    seen.forEach((pair, i) => pair.forEach((n, k) => expect(Math.abs(n - reference[i][k]), `step ${i + 1}: ${n}, a browser ${reference[i][k]}`).toBeLessThanOrEqual(2)));
  });
  inBrowser('once the learner comes into the frame, the focus is the browser\'s own again', async () => {
    await browser!.evaluate("window.addEventListener('message', function into(e) { if (e.data !== 'into') return; window.removeEventListener('message', into); document.querySelector('iframe').focus(); })");
    const r = logged(await run(page("parent.postMessage('into', '*')"), [go('start'), go('act'), go('look'), go('look'), go('look'), go('start')]));
    expect(r.slice(0, 2)).toEqual(['the window has its focus in the frame: false', 'start: a [focus:a focusin:a]']);
    // Left when the learner comes in (they have not pressed anything in it yet); from then on focus() is the browser's.
    expect(r.slice(2, 6).join(' ')).toContain('blur:a focusout:a');
    expect(r.slice(6)).toEqual(['the window has its focus in the frame: true', 'start: a [focus:a focusin:a]']);
    expect((await host()).blurs).toBe(1);
  });
  inBrowser('and its :focus style is no longer on the element the page had focused', async () => {
    await browser!.evaluate("window.addEventListener('message', function into(e) { if (e.data !== 'into') return; window.removeEventListener('message', into); document.querySelector('iframe').focus(); })");
    const r = logged(await run({ html: '<button id="a">a</button>', css: '#a { border-width: 1px; } #a:focus { border-width: 5px; }', js: "const a = document.getElementById('a'), look = () => console.log(document.activeElement.nodeName + ' ' + getComputedStyle(a).borderTopWidth + ' ' + document.querySelectorAll('[data-li-focus], [data-li-focus-within]').length);\ndocument.addEventListener('start', () => { a.focus(); look(); parent.postMessage('into', '*'); }); document.addEventListener('look', look);" }, [go('start'), go('look'), go('look'), go('look')]));
    expect([r[0], r.at(-1)]).toEqual(['BUTTON 5px 3', 'BODY 1px 0']);
  });
  inBrowser('the tests of a page (userEvent: click, type, Tab, select) leave the host page its focus', async () => {
    const r = await run({ html: '', modules: {
      'Page.tsx': "import { useState } from 'react';\nexport function Page() { const [log, setLog] = useState(''); return <form onSubmit={e => e.preventDefault()}><label>名字<input onFocus={() => setLog(l => l + 'in ')} onBlur={() => setLog(l => l + 'out ')} /></label><select aria-label=\"顏色\"><option>紅</option><option>藍</option></select><button>送出</button><output>{log}</output></form>; }",
      'Page.test.tsx': ["import { expect, it } from 'vitest';", "import { render, screen } from '@testing-library/react';", "import userEvent from '@testing-library/user-event';", "import { Page } from './Page';",
        "it('keyboard', async () => {", '  const user = userEvent.setup();', '  render(<Page />);', "  await user.type(screen.getByLabelText('名字'), '小島');", "  expect(screen.getByLabelText('名字')).toHaveValue('小島');", "  expect(screen.getByLabelText('名字')).toHaveFocus();",
        '  await user.tab();', "  expect(screen.getByLabelText('顏色')).toHaveFocus();", "  await user.selectOptions(screen.getByLabelText('顏色'), '藍');", "  await user.click(screen.getByRole('button'));", "  expect(screen.getByRole('button')).toHaveFocus();", "  expect(screen.getByText('in out')).toBeInTheDocument();", '});'].join('\n'),
    } }, [{ check: 'tests', pass: true, label: 'the tests pass' }]);
    expect(r.tests!.files.map(f => [f.error ?? '', f.tests.map(t => [t.name, t.state, t.message ?? ''])])).toEqual([['', [['keyboard', 'pass', '']]]]);
    expect(await host()).toEqual({ active: 'parent', blurs: 0 });
  });
});

describe('the host page while a frame runs (FIX-FOCUS)', () => {
  inBrowser('a learner who moved on during a check stays where they went', async () => {
    await browser!.evaluate("window.addEventListener('message', () => document.getElementById('next').focus(), { once: true })");
    await run({ html: '<button id="b">b</button>' }, [{ do: 'click', selector: '#b' }, { check: 'focus', selector: '#b', label: 'b' }]);
    expect((await host()).active).toBe('next');
  });
  inBrowser('a page that takes the focus all the same (a fragment address) gives it back at the end', async () => {
    await run({ html: '<p id="p" tabindex="-1">p</p>', js: "document.addEventListener('jump', () => { location.hash = 'p'; });" }, [go('jump')]);
    const after = await host();
    expect(after.blurs, 'the frame took the focus').toBeGreaterThan(0);
    expect(after.active).toBe('parent');
  });
});
