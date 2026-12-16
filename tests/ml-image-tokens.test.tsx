// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ImageTokensExplorerView } from '@/components/curriculum/image-tokens-explorer';
import { assembleProblems, assembleQueryValue } from '@/lib/ml/assemble';
import { fillsAfter, fit, imageTokensProblems, lettersAfter, patchesOf, shrunk, type ImageRule, type ImageTokensExplorer } from '@/lib/ml/image-tokens';

/** The rule of the document read on 2026-12-16 (AG0 §10): patches of 28 px, at most 1568 px along the longer side and 1568 patches. */
const rule: ImageRule = { patch: 28, edge: 1568, most: 1568 };
const x: ImageTokensExplorer = { type: 'image-tokens', id: 'i', title: 't', description: 'd', views: ['cut', 'compare'], rule, shrinks: [1, 0.5, 0.25], window: 20000,
  pictures: [{ id: 'photo', label: '照片', width: 1000, height: 1000, letters: 60 }, { id: 'screen', label: '截圖', width: 1920, height: 1080, letters: 16 }, { id: 'tall', label: '收據', width: 900, height: 3000, letters: 30 }] };

describe('how many tokens a picture takes', () => {
  it('counts whole patches: a started one counts', () => {
    expect(patchesOf({ width: 28, height: 28 }, 28)).toEqual({ across: 1, down: 1, tokens: 1 });
    expect(patchesOf({ width: 29, height: 28 }, 28)).toEqual({ across: 2, down: 1, tokens: 2 });
    expect(patchesOf({ width: 1000, height: 1000 }, 28).tokens).toBe(1296);
  });
  it('leaves a picture within both limits as it is, and makes a larger one as large as they allow', () => {
    expect(fit({ width: 1000, height: 1000 }, rule)).toEqual({ width: 1000, height: 1000 }); expect(fit({ width: 1, height: 1 }, rule)).toEqual({ width: 1, height: 1 });
    // The document's own example.
    expect(fit({ width: 1920, height: 1080 }, rule)).toEqual({ width: 1456, height: 819 }); expect(patchesOf(fit({ width: 1920, height: 1080 }, rule), 28).tokens).toBe(1560);
    // Within the number of patches, but too long.
    expect(fit({ width: 3000, height: 100 }, rule)).toEqual({ width: 1568, height: 52 }); expect(fit({ width: 100, height: 3000 }, rule)).toEqual({ width: 52, height: 1568 });
  });
  it('agrees with every worked example of the document, for its two kinds of model', () => {
    // platform.claude.com/docs/en/build-with-claude/vision, read on 2026-12-16: size sent, then size and tokens for the standard and the high-resolution limits.
    const large: ImageRule = { patch: 28, edge: 2576, most: 4784 };
    const rows: [number, number, [number, number, number], [number, number, number]][] = [
      [200, 200, [200, 200, 64], [200, 200, 64]], [1000, 1000, [1000, 1000, 1296], [1000, 1000, 1296]], [1092, 1092, [1092, 1092, 1521], [1092, 1092, 1521]],
      [1920, 1080, [1456, 819, 1560], [1920, 1080, 2691]], [2000, 1500, [1269, 952, 1564], [2000, 1500, 3888]], [3840, 2160, [1456, 819, 1560], [2576, 1449, 4784]],
    ];
    for (const [width, height, ...wanted] of rows) expect([rule, large].map(r => { const f = fit({ width, height }, r); return [f.width, f.height, patchesOf(f, r.patch).tokens]; }), `${width} × ${height}`).toEqual(wanted);
  });
  it('is within both limits for every size, and one pixel more would not be', () => {
    for (let width = 20; width <= 4000; width += 173) for (let height = 20; height <= 4000; height += 211) {
      const size = { width, height }, f = fit(size, rule), long = Math.max(f.width, f.height), whole = Math.max(width, height);
      expect(long).toBeLessThanOrEqual(1568); expect(patchesOf(f, 28).tokens).toBeLessThanOrEqual(1568); expect(Math.min(f.width, f.height)).toBeGreaterThan(0);
      if (long === whole) { expect(f).toEqual(size); continue; }
      const next = { width: Math.max(1, Math.round(width * (long + 1) / whole)), height: Math.max(1, Math.round(height * (long + 1) / whole)) };
      expect(long + 1 > 1568 || patchesOf(next, 28).tokens > 1568, `${width} × ${height}`).toBe(true);
    }
  });
  it('makes the letters smaller with the picture, and counts how many pictures fill the context', () => {
    expect(shrunk({ width: 1920, height: 1080 }, 0.5)).toEqual({ width: 960, height: 540 });
    expect(lettersAfter(x, 'screen', 1)).toBeCloseTo(16 * 1456 / 1920, 10); expect(lettersAfter(x, 'screen', 0.5)).toBe(8); expect(lettersAfter(x, 'photo', 1)).toBe(60);
    expect(fillsAfter(x, 'photo', 1)).toBe(15); expect(fillsAfter(x, 'screen', 0.5)).toBe(Math.floor(20000 / (35 * 20)));
  });
  it('answers an exercise, and refuses what is not in the explorer', () => {
    const ask = (what: 'width' | 'height' | 'tokens' | 'letters' | 'fills', picture = 'screen', shrink = 1) => assembleQueryValue({ of: 'image', explorer: x, picture, shrink, what });
    expect([ask('width'), ask('height'), ask('tokens'), ask('fills')]).toEqual([1456, 819, 1560, 12]); expect(ask('tokens', 'screen', 0.5)).toBe(700);
    expect(() => ask('tokens', 'none')).toThrow('no picture none'); expect(() => ask('tokens', 'photo', 0.3)).toThrow('a picture is shrunk by one of the choices');
  });
});
describe('an explorer that a lesson may have', () => {
  const of = (change: Partial<ImageTokensExplorer>) => imageTokensProblems({ ...x, ...change });
  it('accepts this one, and takes part in the checks of its family', () => { expect(of({})).toEqual([]); expect(assembleProblems(x)).toEqual([]); expect(assembleProblems({ ...x, title: ' ' })).toEqual(['needs a title and a description']); expect(assembleProblems({ ...x, views: [] })).toEqual(['needs distinct views of cut, compare']); });
  it('refuses a rule, a picture, a choice or a window that cannot be', () => {
    expect(of({ rule: { ...rule, patch: 0 } })).toEqual(['the rule is whole numbers above 0']); expect(of({ pictures: [x.pictures[0], x.pictures[0]] })).toContain('needs distinct pictures');
    expect(of({ pictures: [{ ...x.pictures[1], width: 0.5 }, x.pictures[0]] })).toContain('a picture is 1 to 10000 px each way'); expect(of({ pictures: [{ ...x.pictures[1], letters: 0 }, x.pictures[0]] })).toContain('letters are above 0 px and within the picture'); expect(of({ pictures: [{ ...x.pictures[1], letters: 1081 }, x.pictures[0]] })).toContain('letters are above 0 px and within the picture'); expect(of({ pictures: [{ ...x.pictures[1], width: 10_001 }, x.pictures[0]] })).toContain('a picture is 1 to 10000 px each way');
    expect(of({ shrinks: [0.5] })).toContain('a picture is first shown as it is (1), then smaller'); expect(of({ shrinks: [1, 2] })).toContain('a picture is first shown as it is (1), then smaller'); expect(of({ window: 100 })).toContain('every picture fits the window at least once');
  });
  it('needs a picture that the rule makes smaller: without one there is nothing to see', () => { expect(of({ pictures: [x.pictures[0], { ...x.pictures[0], id: 'b', label: 'b' }] })).toEqual(['no picture is too large for the rule']); });
});

describe('the explorer on the page', () => {
  let box: HTMLElement, root: Root;
  beforeEach(() => { box = document.createElement('div'); document.body.append(box); root = createRoot(box); });
  afterEach(() => { act(() => root.unmount()); box.remove(); });
  const press = (name: string) => act(async () => [...box.querySelectorAll('button')].find(b => b.textContent === name)!.click());
  const pick = (label: string, to: string) => act(async () => { const l = [...box.querySelectorAll('label')].find(e => e.textContent === label)!, s = box.querySelector<HTMLSelectElement>(`[id="${l.htmlFor}"]`)!; s.value = [...s.options].find(o => o.text === to)!.value; s.dispatchEvent(new Event('change', { bubbles: true })); });
  const status = () => box.querySelector('[role=status]')!.textContent!, table = () => [...box.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent));
  it('shows one picture cut into patches, and what the limits do to it', async () => {
    await act(async () => root.render(<ImageTokensExplorerView explorer={x}/>));
    expect(status()).toContain('1,296 個 token'); expect(status()).toContain('沒有超過上限');
    await pick('哪一張圖', '截圖'); expect(status()).toContain('1,560 個 token'); expect(status()).toContain('縮成 1,456 × 819'); expect(table()).toContainEqual(['切成幾塊', '橫 52 × 直 30']); expect(table()).toContainEqual(['最小的字有多高', '12.1 px（原來 16 px）']);
    expect(box.querySelector('svg')!.getAttribute('aria-label')).toBe('截圖切成橫 52 塊、直 30 塊');
    await pick('先自己縮小', '縮成 50%'); expect(status()).toContain('700 個 token'); expect(table()).toContainEqual(['最小的字有多高', '8 px（原來 16 px）']); expect(table()).toContainEqual(['20,000 個 token 放得下', '28 張']);
    await press('恢復預設設定'); expect(status()).toContain('1,296 個 token');
  });
  it('puts every picture and every size side by side', async () => {
    await act(async () => root.render(<ImageTokensExplorerView explorer={x}/>)); await press('換大小比較');
    expect(table()).toHaveLength(9); expect(table()).toContainEqual(['截圖', '原來的大小', '1,456 × 819', '1,560', '12.1 px']); expect(table()).toContainEqual(['截圖', '縮成 50%', '960 × 540', '700', '8 px']); expect(box.textContent).not.toContain('…');
  });
});
