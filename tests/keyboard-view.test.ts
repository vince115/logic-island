import { afterEach, describe, expect, it, vi } from 'vitest';
import { aboveKeyboard, shortestScroll } from '../src/lib/keyboard-view';

/*
 * What the on-screen keyboard leaves visible. The numbers of the first two cases were read on 2026-12-17 in Safari on the iOS 27.2
 * simulator (iPhone 17) and follow the visual viewport's definition in Chrome on Android: with the keyboard open, iOS counts element
 * positions from the top of what is visible (scrollY moves with it), Chrome from the top of the page's own window (scrollY does not).
 */
function phone(v: { offsetTop: number; pageTop: number; height: number; scale?: number } | null, scrollY: number, clientHeight = 714) {
  vi.stubGlobal('window', { visualViewport: v && { scale: 1, ...v }, scrollY });
  vi.stubGlobal('document', { documentElement: { clientHeight } });
}
afterEach(() => vi.unstubAllGlobals());

describe('aboveKeyboard：鍵盤上方看得見的範圍', () => {
  it('iOS：offsetTop 是 272，元素的位置卻已經從看得見的上緣算起', () => {
    phone({ offsetTop: 272, pageTop: 17905, height: 411 }, 17905);
    expect(aboveKeyboard()).toEqual({ top: 0, bottom: 411 });
  });
  it('Chrome：元素的位置從視窗上緣算起，要加上 offsetTop', () => {
    phone({ offsetTop: 120, pageTop: 5120, height: 400 }, 5000);
    expect(aboveKeyboard()).toEqual({ top: 120, bottom: 520 });
  });
  it('沒有鍵盤就沒有範圍：桌面、沒有 visualViewport 的瀏覽器、只是網址列伸縮、只是放大頁面', () => {
    phone({ offsetTop: 0, pageTop: 900, height: 714 }, 900); expect(aboveKeyboard()).toBeUndefined();
    phone(null, 900); expect(aboveKeyboard()).toBeUndefined();
    phone({ offsetTop: 0, pageTop: 900, height: 620 }, 900); expect(aboveKeyboard()).toBeUndefined();
    phone({ offsetTop: 50, pageTop: 950, height: 357, scale: 2 }, 900); expect(aboveKeyboard()).toBeUndefined();
  });
  it('放大頁面時也認得鍵盤', () => {
    phone({ offsetTop: 10, pageTop: 910, height: 200, scale: 2 }, 900); expect(aboveKeyboard()).toEqual({ top: 10, bottom: 210 });
  });
});

describe('shortestScroll：要捲多少才看得到，捲得最少', () => {
  const view = { top: 57, bottom: 300 };
  it('已經看得到就不動', () => { expect(shortestScroll(view, { top: 57, bottom: 300 })).toBe(0); expect(shortestScroll(view, { top: 100, bottom: 200 })).toBe(0); });
  it('下面被鍵盤遮住，剛好捲到露出來', () => expect(shortestScroll(view, { top: 200, bottom: 340 })).toBe(40));
  it('上面被切掉，剛好捲到露出來', () => expect(shortestScroll(view, { top: 12, bottom: 193 })).toBe(-45));
  it('放不下的時候，以下面的輸入列為先', () => {
    expect(shortestScroll(view, { top: -100, bottom: 280 })).toBe(-20);
    expect(shortestScroll(view, { top: -100, bottom: 320 })).toBe(20);
  });
});
