// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MelodyExplorerView } from '@/components/curriculum/melody-explorer';
import { GEN15 } from '@/content/curriculum/content/GEN15';
import { isMelody } from '@/lib/ml/sequence';

/* ENG-GEN6: the melody's sound. Nothing plays by itself; another melody stops the one playing, and the button says so. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const x = GEN15.ml!.explorers.find(isMelody)!;
let root: Root, box: HTMLElement, opened: { closed: boolean; notes: number }[];
class FakeAudio {
  currentTime = 0; destination = {}; kept = { closed: false, notes: 0 };
  constructor() { opened.push(this.kept); }
  close() { this.kept.closed = true; return Promise.resolve(); }
  createOscillator() { this.kept.notes++; return { type: '', frequency: { value: 0 }, connect: (next: unknown) => next, start() {}, stop() {} }; }
  createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (next: unknown) => next }; }
}
const button = (name: string) => [...box.querySelectorAll('button')].find(b => b.textContent === name);
beforeEach(() => {
  opened = []; vi.useFakeTimers(); vi.stubGlobal('AudioContext', FakeAudio);
  box = document.createElement('div'); document.body.append(box); root = createRoot(box);
  act(() => root.render(<MelodyExplorerView explorer={x}/>));
});
afterEach(() => { act(() => root.unmount()); box.remove(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('the melody\'s sound', () => {
  it('plays only when pressed, one sound for each note, and stops by itself', () => {
    expect(opened).toEqual([]);
    act(() => button('播放這段')!.click());
    expect(opened).toHaveLength(1);
    expect(opened[0].notes).toBeGreaterThan(0);
    expect(button('停止')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(60_000); });
    expect([opened[0].closed, !!button('播放這段')]).toEqual([true, true]);
  });
  it('another melody stops the one playing, and the button offers to play again', () => {
    act(() => button('播放這段')!.click());
    const select = box.querySelector('select')!;
    act(() => { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, '4'); select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect([opened[0].closed, !!button('播放這段'), !!button('停止')]).toEqual([true, true, false]);
  });
});
