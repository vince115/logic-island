// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebExampleView, WebExerciseBox } from '@/components/curriculum/webcode-lesson';
import { HARNESS_LIVE_CSS } from '@/lib/webcode/live-css';
import { HARNESS_STATES } from '@/lib/webcode/states-frame';
import type { WebReport } from '@/lib/webcode/lesson';
import { buttonStatesExercise, focusPanelExercise, stateExample } from './support/webcode-design-fixture';
import { styledExample } from './support/webcode-fixture';

/*
 * UI-0 (W17): the preview's state switcher on the lesson page (components/curriculum/webcode-states.tsx, loaded by the
 * preview only for a page that lists `states`). jsdom does not run the frame (tests/webcode-runner.test.ts does, in
 * Chromium, and e2e/webcode-states.spec.ts presses the arrow keys in a real browser; jsdom has no native radio keys):
 * here, one radiogroup per listed element, of native radio buttons (one name per group) labelled in Traditional
 * Chinese; one message to the preview per change, none to a new frame while nothing is chosen, and the choice again
 * to each new frame (a run, a reset); beside a design panel, its CSS posts and the state posts go to the same frame.
 */
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const frameOf = (root: HTMLElement) => root.querySelector('iframe') as HTMLIFrameElement;
const nonceOf = (frame: HTMLIFrameElement) => /var NONCE = '([^']+)'/.exec(frame.getAttribute('srcdoc') ?? '')![1];
const report = (): WebReport => ({ console: [], tree: [], height: 200, navigations: [], submissions: [], title: '', standards: true, requests: [], storage: { local: {}, session: {}, cookies: {} },
  worker: { active: '', waiting: false, installing: false, next: '', controlling: false, offline: false, version: '' }, caches: {} });
function post(frame: HTMLIFrameElement, data: object) {
  act(() => { window.dispatchEvent(new MessageEvent('message', { data, source: frame.contentWindow as MessageEventSource })); });
}
/** A frame (a new one, when `not` is the last), its posts spied, after it reported that it loaded. */
async function loadedFrame(root: HTMLElement, not?: HTMLIFrameElement) {
  const frame = await waitFor(() => { const f = frameOf(root); expect(f).toBeTruthy(); expect(f).not.toBe(not); return f; });
  const posted = vi.spyOn(frame.contentWindow!, 'postMessage');
  post(frame, { li: nonceOf(frame), kind: 'ready', ...report() });
  const of = (kind: string) => posted.mock.calls.filter(([m]) => (m as { kind: string }).kind === kind).map(([m]) => m as { li: string; states?: Record<string, string>; css?: string });
  return { frame, nonce: nonceOf(frame), states: () => of('state').map(m => { expect(m.li).toBe(nonceOf(frame)); return m.states; }), css: () => of('css').map(m => m.css) };
}
const radios = (group: HTMLElement) => within(group).getAllByRole('radio') as HTMLInputElement[];

describe('the preview\'s state switcher', () => {
  it('one radiogroup per listed element above the preview, named for it; native radio buttons labelled 預設、滑過、鍵盤焦點、按下, one name per group, 預設 checked', async () => {
    const e = stateExample();
    const { container } = render(<WebExampleView example={e}/>);
    const groups = await screen.findAllByRole('radiogroup');
    expect(groups.map(g => g.getAttribute('aria-label'))).toEqual(['強制元素狀態：送出按鈕的狀態', '強制元素狀態：唯讀欄位的狀態']);
    for (const g of groups) {
      expect(radios(g).map(r => [r.type, within(g).getByLabelText(r.parentElement!.textContent!) === r, r.checked])).toEqual([['radio', true, true], ['radio', true, false], ['radio', true, false], ['radio', true, false]]);
      expect(radios(g).map(r => r.parentElement!.textContent)).toEqual(['預設', '滑過', '鍵盤焦點', '按下']);
      // One name per group (the browser's arrow keys move within it), a different one for each group.
      expect(new Set(radios(g).map(r => r.name)).size).toBe(1);
      expect(g.getAttribute('aria-describedby')).toBe(screen.getByText('強制元素狀態（只改變預覽，像開發者工具的「強制狀態」；不影響檢查）').id);
    }
    expect(radios(groups[0])[0].name).not.toBe(radios(groups[1])[0].name);
    // Above the preview, inside its figure; the frame's document has the states part.
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    const figure = frame.closest('figure')!;
    expect(figure.contains(groups[0])).toBe(true);
    expect(groups[1].compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(frame.getAttribute('srcdoc')).toContain(HARNESS_STATES);
  });
  it('a page without states has no switcher, and its frame\'s document no states part', async () => {
    const { container } = render(<WebExampleView example={styledExample()}/>);
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    expect(screen.queryAllByRole('radiogroup')).toEqual([]);
    expect(frame.getAttribute('srcdoc')).not.toContain('data-li-state');
  });
  it('sends the frame one message per change (each group\'s choice; 預設 leaves it out), none for a choice that is already made', async () => {
    const { container } = render(<WebExampleView example={stateExample()}/>);
    const { states } = await loadedFrame(container);
    const [button, field] = await screen.findAllByRole('radiogroup');
    expect(states()).toEqual([]);
    fireEvent.click(within(button).getByLabelText('滑過'));
    expect(states()).toEqual([{ '#rest': 'hover' }]);
    expect(radios(button).map(r => r.checked)).toEqual([false, true, false, false]);
    fireEvent.click(within(field).getByLabelText('鍵盤焦點'));
    expect(states()).toEqual([{ '#rest': 'hover' }, { '#rest': 'hover', '#ro': 'focus-visible' }]);
    // The keyboard's way (the arrow keys check the next radio button of the group: a change, as a click is).
    fireEvent.click(within(button).getByLabelText('按下'));
    expect(states().at(-1)).toEqual({ '#rest': 'active', '#ro': 'focus-visible' });
    fireEvent.click(within(button).getByLabelText('按下'));
    expect(states()).toHaveLength(3);
    fireEvent.click(within(button).getByLabelText('預設'));
    fireEvent.click(within(field).getByLabelText('預設'));
    expect(states().slice(3)).toEqual([{ '#ro': 'focus-visible' }, {}]);
  });
  it('waits for the frame to load: a choice made before it reported is sent once it has', async () => {
    const { container } = render(<WebExampleView example={stateExample()}/>);
    const [button] = await screen.findAllByRole('radiogroup');
    const frame = await waitFor(() => { const f = frameOf(container); expect(f).toBeTruthy(); return f; });
    const posted = vi.spyOn(frame.contentWindow!, 'postMessage');
    fireEvent.click(within(button).getByLabelText('滑過'));
    expect(posted).not.toHaveBeenCalled();
    post(frame, { li: nonceOf(frame), kind: 'ready', ...report() });
    expect(posted.mock.calls.map(([m]) => m)).toEqual([{ li: nonceOf(frame), kind: 'state', states: { '#rest': 'hover' } }]);
  });
  it('keeps the choice when the page runs again or is reset: the new frame gets it once it loads; a new frame gets nothing while nothing is chosen', async () => {
    const x = buttonStatesExercise();
    const { container } = render(<WebExerciseBox exercise={x}/>);
    const first = await loadedFrame(container);
    const [group] = await screen.findAllByRole('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('按鈕的狀態：送出按鈕的狀態');
    // Run with nothing chosen: no message to the new frame.
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const second = await loadedFrame(container, first.frame);
    expect(second.states()).toEqual([]);
    fireEvent.click(within(group).getByLabelText('鍵盤焦點'));
    expect(second.states()).toEqual([{ '#rest': 'focus-visible' }]);
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    const third = await loadedFrame(container, second.frame);
    expect(third.states()).toEqual([{ '#rest': 'focus-visible' }]);
    expect(radios(group).map(r => r.checked)).toEqual([false, false, true, false]);
    expect(third.nonce).not.toBe(second.nonce);
    // Back to the default in the reset frame: it is told (it had a state); the next frame is not.
    fireEvent.click(within(group).getByLabelText('預設'));
    expect(third.states()).toEqual([{ '#rest': 'focus-visible' }, {}]);
    fireEvent.click(screen.getByRole('button', { name: '執行' }));
    const fourth = await loadedFrame(container, third.frame);
    expect(fourth.states()).toEqual([]);
  });
  it('beside a design panel: the frame has both parts; a state choice and a control change are each one post to the same frame (no reload), and the state is kept through the CSS updates', async () => {
    const x = focusPanelExercise();
    const { container } = render(<WebExerciseBox exercise={x}/>);
    const { frame, states, css } = await loadedFrame(container);
    const doc = frame.getAttribute('srcdoc')!;
    expect(doc).toContain(HARNESS_LIVE_CSS);
    expect(doc).toContain(HARNESS_STATES);
    expect(doc.indexOf(HARNESS_LIVE_CSS)).toBeLessThan(doc.indexOf(HARNESS_STATES));
    const [group] = await screen.findAllByRole('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('焦點外框的粗細與顏色：第四個按鈕的狀態');
    expect(css()).toEqual([x.starter.css]);
    fireEvent.click(within(group).getByLabelText('鍵盤焦點'));
    expect([states(), css()]).toEqual([[{ '#focus': 'focus-visible' }], [x.starter.css]]);
    fireEvent.change(screen.getByRole('combobox', { name: '焦點外框的粗細' }), { target: { value: '3' } });
    expect(states()).toHaveLength(1);
    expect(css()).toEqual([x.starter.css, '.btn:focus-visible {\n  outline-width: 3px;\n  outline-color: #9ec5ff;\n}']);
    expect(frameOf(container)).toBe(frame);
    // Reset: the controls and the page as they began, the state chosen still (the new frame is told it).
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    const again = await loadedFrame(container, frame);
    expect([again.states(), again.css()]).toEqual([[{ '#focus': 'focus-visible' }], [x.starter.css]]);
  });
});
