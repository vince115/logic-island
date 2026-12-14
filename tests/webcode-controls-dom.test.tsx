// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebDesignView } from '@/components/curriculum/webcode-controls';
import { WebDesignSolution } from '@/components/curriculum/webcode-design-solution';
import { WEB_DESIGN_SHELL, WebExampleView, WebExerciseBox } from '@/components/curriculum/webcode-lesson';
import { designCss } from '@/lib/webcode/controls';
import { HARNESS_LIVE_CSS } from '@/lib/webcode/live-css';
import type { WebDesignPanel, WebExercise, WebReport, WebRun, WebRunner } from '@/lib/webcode/lesson';
import { aliasExercise, breakExercise, challengeExercise, fontExercise, hierarchyExample, hierarchyExercise, htmlFragmentExercise, spacingExercise, tokenExercise } from './support/webcode-design-fixture';
import { headingExercise, styledExample } from './support/webcode-fixture';

/*
 * UI-0 (W18): the design view on the lesson page (components/curriculum/webcode-controls.tsx). jsdom does not run the
 * frame (tests/webcode-runner.test.ts does, in Chromium): here the panel is a set of labelled native fields; its state is
 * the one source of truth, the CSS is derived from it and posted to the preview once per change (no reload, no loop);
 * the CSS is read-only, collapsible and copyable; out-of-range values are not applied; reset returns to the initial
 * state in every mode; in the advanced mode hand-written CSS disables the controls; each check shows its category.
 */
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

/** The design view as the lesson page hands it its shell (webcode-lesson.tsx). */
const View = (props: Omit<Parameters<typeof WebDesignView>[0], 'shell'>) => <WebDesignView shell={WEB_DESIGN_SHELL} {...props}/>;

const frameOf = (root: HTMLElement) => root.querySelector('iframe') as HTMLIFrameElement;
const nonceOf = (frame: HTMLIFrameElement) => /var NONCE = '([^']+)'/.exec(frame.getAttribute('srcdoc') ?? '')![1];
const report = (patch: Partial<WebReport> = {}): WebReport => ({ console: [], tree: [], height: 200, navigations: [], submissions: [], title: '', standards: true, requests: [], storage: { local: {}, session: {}, cookies: {} },
  worker: { active: '', waiting: false, installing: false, next: '', controlling: false, offline: false, version: '' }, caches: {}, ...patch });
function post(frame: HTMLIFrameElement, data: object) {
  act(() => { window.dispatchEvent(new MessageEvent('message', { data, source: frame.contentWindow as MessageEventSource })); });
}
const panelOf = (x: WebExercise) => x.design as WebDesignPanel & { solution: Record<string, string | number> };
const shownCss = (root: HTMLElement) => root.querySelector('pre[tabindex="0"]')!.textContent;
/** The frame, its css posts (spied), after it reported that it loaded. */
async function loadedFrame(root: HTMLElement) {
  const frame = await waitFor(() => { const f = frameOf(root); expect(f).toBeTruthy(); return f; });
  const posted = vi.spyOn(frame.contentWindow!, 'postMessage');
  post(frame, { li: nonceOf(frame), kind: 'ready', ...report() });
  const css = () => posted.mock.calls.filter(([m]) => (m as { kind: string }).kind === 'css').map(([m]) => (m as { css: string }).css);
  return { frame, css };
}

describe('a beginner panel exercise', () => {
  it('puts labelled native controls next to the preview, no editor; the CSS they make read-only, open and collapsible; the mode said in words', () => {
    const x = hierarchyExercise();
    const { container } = render(<View exercise={x}/>);
    expect(container.querySelector('[data-design-mode]')!.getAttribute('data-design-mode')).toBe('beginner');
    expect(screen.getByText('入門').parentElement!.textContent).toBe('入門用控制項調整設計，不需要寫 CSS。控制項產生的 CSS 顯示在旁邊（唯讀），可以收合。');
    const group = screen.getByRole('group', { name: '設計控制項' });
    expect(group.tagName).toBe('FIELDSET');
    expect((screen.getByRole('spinbutton', { name: '標題的字級（px）' }) as HTMLInputElement).value).toBe('16');
    const slider = screen.getByRole('slider', { name: '標題的字級（滑桿）' }) as HTMLInputElement;
    expect([slider.value, slider.min, slider.max, slider.step, slider.getAttribute('aria-valuetext')]).toEqual(['16', '14', '40', '2', '16px']);
    expect(screen.getByText('範圍：14–40px，每次 2px').id).toBe(slider.getAttribute('aria-describedby'));
    const weight = screen.getByRole('combobox', { name: '標題的字重' }) as HTMLSelectElement;
    expect([weight.value, [...weight.options].map(o => o.textContent)]).toEqual(['400', ['400（一般）', '700（粗）']]);
    expect((screen.getByRole('textbox', { name: '說明文字的顏色' }) as HTMLInputElement).value).toBe('#9e9e9e');
    expect((screen.getByLabelText('說明文字的顏色（色彩選擇器）') as HTMLInputElement).type).toBe('color');
    // No file to edit: the learner writes no CSS.
    expect(container.querySelector('textarea')).toBeNull();
    const details = screen.getByText('控制項產生的 CSS（style.css，唯讀）').closest('details')!;
    expect(details.open).toBe(true);
    const pre = within(details).getByLabelText(`${x.title}：控制項產生的 CSS`);
    expect([pre.tagName, pre.getAttribute('tabindex'), pre.textContent, pre.closest('[aria-live]')]).toEqual(['PRE', '0', x.starter.css, null]);
    // Collapsible: a details element the learner can close (its summary is a native toggle).
    details.open = false;
    expect(details.open).toBe(false);
    // The page's own HTML is there, collapsed.
    expect(screen.getByText('頁面的 HTML（固定，不用修改）').closest('details')!.open).toBe(false);
  });
  it('can be operated from the keyboard: every control a focusable native field with a name, in the panel\'s order; typing and choosing apply', () => {
    const x = hierarchyExercise();
    const { container } = render(<View exercise={x}/>);
    const fields = [...screen.getByRole('group', { name: '設計控制項' }).querySelectorAll<HTMLElement>('input, select')];
    expect(fields.map(f => `${f.tagName.toLowerCase()}:${(f as HTMLInputElement).type}`)).toEqual(['input:range', 'input:number', 'select:select-one', 'input:color', 'input:text', 'input:color', 'input:text']);
    for (const f of fields) {
      expect(f.tabIndex).toBe(0);
      expect((f as HTMLInputElement).disabled).toBe(false);
      f.focus();
      expect(document.activeElement).toBe(f);
    }
    expect(fields.map(f => f.getAttribute('aria-label') ?? container.querySelector(`label[for="${f.id}"]`)?.textContent)).toEqual(['標題的字級（滑桿）', '標題的字級（px）', '標題的字重', '說明文字的顏色（色彩選擇器）', '說明文字的顏色', '按鈕的背景（色彩選擇器）', '按鈕的背景']);
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '28' } });
    expect((screen.getByRole('slider', { name: '標題的字級（滑桿）' }) as HTMLInputElement).value).toBe('28');
    fireEvent.change(screen.getByRole('combobox', { name: '標題的字重' }), { target: { value: '700' } });
    fireEvent.change(screen.getByRole('textbox', { name: '說明文字的顏色' }), { target: { value: '#4A5' } });
    expect((screen.getByLabelText('說明文字的顏色（色彩選擇器）') as HTMLInputElement).value).toBe('#44aa55');
    fireEvent.change(screen.getByLabelText('按鈕的背景（色彩選擇器）'), { target: { value: '#1e5bb8' } });
    expect(shownCss(container)).toBe(designCss(panelOf(x), { 'title-size': 28, 'title-weight': 700, 'desc-color': '#44aa55', 'buy-bg': '#1e5bb8' }));
  });
  it('posts the CSS to the preview once per change, without reloading it, and nothing more when the frame reports again', async () => {
    const x = hierarchyExercise();
    const { container } = render(<View exercise={x}/>);
    const { frame, css } = await loadedFrame(container);
    // The preview's document has the live part; once it has loaded it is given the CSS of that moment.
    expect(frame.getAttribute('srcdoc')).toContain(HARNESS_LIVE_CSS);
    expect(frame.getAttribute('srcdoc')).toContain('font-size: 16px;');
    expect(css()).toEqual([x.starter.css]);
    const srcdoc = frame.getAttribute('srcdoc');
    fireEvent.change(screen.getByRole('slider', { name: '標題的字級（滑桿）' }), { target: { value: '30' } });
    expect(css()).toHaveLength(2);
    expect(css()[1]).toContain('font-size: 30px;');
    expect(css()[1]).toBe(shownCss(container));
    // Not reloaded: the same frame, the same document.
    expect(frameOf(container)).toBe(frame);
    expect(frame.getAttribute('srcdoc')).toBe(srcdoc);
    // The frame reports the change (its height): no post back, no loop.
    post(frame, { li: nonceOf(frame), kind: 'update', ...report({ height: 260 }) });
    post(frame, { li: nonceOf(frame), kind: 'update', ...report({ height: 262 }) });
    expect(css()).toHaveLength(2);
    // The same value again changes nothing.
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '30' } });
    expect(css()).toHaveLength(2);
    expect(frame.contentWindow!.postMessage).toHaveBeenCalledWith({ li: nonceOf(frame), kind: 'css', css: css()[1] }, '*');
  });
  it('does not apply a value outside a control\'s range or a color that is not one, and says why in the field\'s description', async () => {
    const x = hierarchyExercise();
    const { container } = render(<View exercise={x}/>);
    const { css } = await loadedFrame(container);
    const size = screen.getByRole('spinbutton', { name: '標題的字級（px）' }) as HTMLInputElement;
    for (const typed of ['41', '15', '']) {
      fireEvent.change(size, { target: { value: typed } });
      expect(size.getAttribute('aria-invalid')).toBe('true');
      expect(document.getElementById(size.getAttribute('aria-describedby')!)!.textContent).toBe('不符合範圍：14–40px，每次 2px。這個值還沒有套用。');
    }
    expect(shownCss(container)).toBe(x.starter.css);
    fireEvent.blur(size);
    expect([size.value, size.getAttribute('aria-invalid')]).toEqual(['16', null]);
    const hex = screen.getByRole('textbox', { name: '說明文字的顏色' }) as HTMLInputElement;
    fireEvent.change(hex, { target: { value: 'navy' } });
    expect(hex.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(hex.getAttribute('aria-describedby')!)!.textContent).toBe('請輸入 #rgb 或 #rrggbb，例如 #1e3a5f；這個值還沒有套用。');
    expect(shownCss(container)).toBe(x.starter.css);
    expect(css()).toEqual([x.starter.css]);
  });
  it('copies the CSS as text and says so (or says that the browser refused)', async () => {
    const x = hierarchyExercise();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { container } = render(<View exercise={x}/>);
    const status = within(screen.getByText('控制項產生的 CSS（style.css，唯讀）').closest('details')!).getByRole('status');
    fireEvent.click(screen.getByRole('button', { name: '複製 CSS' }));
    await waitFor(() => expect(status.textContent).toBe('已複製到剪貼簿。'));
    expect(writeText).toHaveBeenCalledWith(x.starter.css);
    // Once the CSS changes, what was copied is no longer what is shown.
    fireEvent.change(screen.getByRole('combobox', { name: '標題的字重' }), { target: { value: '700' } });
    expect(status.textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: '複製 CSS' }));
    await waitFor(() => expect(status.textContent).toBe('瀏覽器沒有允許存取剪貼簿，請直接選取 CSS 複製。'));
    expect(writeText).toHaveBeenLastCalledWith(shownCss(container));
  });
  it('checks the page with the CSS the controls make and shows each result with its category; a result made stale by a change is not shown', async () => {
    const x = hierarchyExercise();
    const pages: Parameters<WebRunner>[0][] = [];
    let finish: (r: WebRun) => void = () => {};
    const run: WebRunner = page => { pages.push(page); return new Promise(r => { finish = r; }); };
    const { container } = render(<View exercise={x} run={run}/>);
    await loadedFrame(container);
    const steps = () => within(container.querySelector('ol[aria-labelledby]') as HTMLElement).getAllByRole('listitem').map(li => li.textContent);
    expect(steps()).toEqual(['檢查：C 設計指引標題、價格、說明依字級分出主次', '檢查：C 設計指引標題的字重比價格重', '檢查：A 標準說明文字達到 AA', '檢查：A 標準按鈕文字達到 AA']);
    expect(screen.getByText(/每一項設計檢查都標出它的性質/).textContent).toBe('每一項設計檢查都標出它的性質：A 標準：客觀的標準或可量測的要求，例如 WCAG 的對比；C 設計指引：常見的做法，不代表唯一正確的設計。通過檢查是好介面的必要條件，不是證明。');
    expect(screen.getByText(/「檢查」會把/).textContent).toBe('「檢查」會把控制項目前產生的 CSS 載入一份全新的頁面（寬 600px、高 400px），依序做下面的事，只看結果，不看寫法。');
    fireEvent.change(screen.getByRole('combobox', { name: '標題的字重' }), { target: { value: '700' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    expect(pages[0].files).toEqual({ html: x.fixed!.html, css: designCss(panelOf(x), { ...panelOf(x).initial, 'title-weight': 700 }) });
    expect(screen.getByRole('button', { name: '檢查中…' }).getAttribute('aria-disabled')).toBe('true');
    await act(async () => finish({ ...report(), results: [{ ok: false, category: 'C', detail: '【設計指引】依字級排，… 這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。' }, { ok: true, category: 'C' }, { ok: false, category: 'A', detail: '【標準】`.desc` 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1。' }, { ok: true, category: 'A' }] }));
    expect(steps()).toEqual(['未通過：C 設計指引標題、價格、說明依字級分出主次　【設計指引】依字級排，… 這是設計指引，用來提醒常見的做法，不代表唯一正確的設計。', '通過：C 設計指引標題的字重比價格重', '未通過：A 標準說明文字達到 AA　【標準】.desc 的文字 #9e9e9e 在背景 #ffffff 上是 2.67:1。', '通過：A 標準按鈕文字達到 AA']);
    expect(container.querySelector('[data-ok="false"] [data-category="C"]')!.textContent).toBe('C 設計指引');
    expect(screen.getByText(/還沒通過/).textContent).toBe('還沒通過：2 項未通過。');
    // A change, or 「重設」, while a check runs stops it at once: its result is not shown.
    for (const overtake of [() => fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '30' } }), () => fireEvent.click(screen.getByRole('button', { name: '重設' }))]) {
      const button = screen.getByRole('button', { name: '檢查' });
      fireEvent.click(button);
      expect([button.textContent, pages.at(-1)!.signal?.aborted]).toEqual(['檢查中…', false]);
      overtake();
      expect([button.textContent, pages.at(-1)!.signal?.aborted]).toEqual(['檢查', true]);
      await act(async () => finish({ ...report(), results: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] }));
      expect(screen.queryByText(/全部通過|還沒通過/)).toBeNull();
    }
    expect(pages).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '30' } });
    await act(async () => finish({ ...report(), results: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] }));
    expect(screen.queryByText(/全部通過|還沒通過/)).toBeNull();
    expect(screen.getByRole('button', { name: '檢查' })).toBeTruthy();
  });
  it('resets to the initial state and reloads the page', async () => {
    const x = hierarchyExercise();
    const { container } = render(<View exercise={x} run={async () => ({ ...report(), results: [{ ok: true }, { ok: true }, { ok: true }, { ok: true }] })}/>);
    const { frame } = await loadedFrame(container);
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '32' } });
    fireEvent.change(screen.getByRole('textbox', { name: '說明文字的顏色' }), { target: { value: '#000000' } });
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText('全部通過。');
    // A value being typed (not applied: outside the range) goes too.
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '41' } });
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect((screen.getByRole('spinbutton', { name: '標題的字級（px）' }) as HTMLInputElement).value).toBe('16');
    expect(screen.getByRole('spinbutton', { name: '標題的字級（px）' }).getAttribute('aria-invalid')).toBeNull();
    expect((screen.getByRole('textbox', { name: '說明文字的顏色' }) as HTMLInputElement).value).toBe('#9e9e9e');
    expect(shownCss(container)).toBe(x.starter.css);
    expect(screen.queryByText('全部通過。')).toBeNull();
    expect(screen.getByText('已重設：控制項回到練習開始時的值，頁面重新載入。')).toBeTruthy();
    const again = await waitFor(() => { const f = frameOf(container); expect(f).not.toBe(frame); return f; });
    expect(again.getAttribute('srcdoc')).toContain(x.starter.css!.split('\n')[1]);
  });
});

describe('the other modes', () => {
  it('intermediate: the CSS names, above each declaration, the control it comes from', () => {
    const x = spacingExercise();
    const { container } = render(<View exercise={x}/>);
    expect(screen.getByText('中階')).toBeTruthy();
    expect(shownCss(container)).toBe('.title {\n  /* 標題下方的間距 */\n  margin-bottom: 16px;\n}\n\n.price {\n  /* 價格下方的間距 */\n  margin-bottom: 16px;\n}\n\n.desc {\n  /* 說明的行高（字級的倍數） */\n  line-height: 1.2;\n}\n\n.card {\n  /* 卡片的內距 */\n  padding: 16px;\n}');
    expect([...(screen.getByRole('combobox', { name: '價格下方的間距' }) as HTMLSelectElement).options].map(o => o.textContent)).toEqual(['0px', '4px', '8px', '12px', '16px', '24px', '32px']);
    expect(screen.getByRole('slider', { name: '說明的行高（字級的倍數）（滑桿）' }).getAttribute('aria-valuetext')).toBe('1.2');
    expect(screen.getByRole('spinbutton', { name: '說明的行高（字級的倍數）' })).toBeTruthy();
    expect(container.querySelector('textarea')).toBeNull();
  });
  it('advanced: CSS edited by hand disables the controls (never parsed back) and is what the preview and Check use; back to the controls, or reset, makes the CSS from the controls again', async () => {
    const x = tokenExercise();
    const pages: Parameters<WebRunner>[0][] = [];
    const run: WebRunner = async page => { pages.push(page); return { ...report(), results: [{ ok: true }, { ok: true }] }; };
    const { container } = render(<View exercise={x} run={run}/>);
    const { css } = await loadedFrame(container);
    const editor = screen.getByRole('textbox', { name: `${x.title}：CSS` }) as HTMLTextAreaElement;
    const group = screen.getByRole('group', { name: '設計控制項' }) as HTMLFieldSetElement;
    expect(editor.value).toBe(x.starter.css);
    // The controls first: the editor follows them.
    fireEvent.change(screen.getByRole('combobox', { name: '附註的字級' }), { target: { value: '14' } });
    expect(editor.value).toContain('font-size: 14px;');
    // By hand: the controls are disabled and keep their values; the preview and Check get the hand-written CSS.
    const hand = ':root { --accent: #1e5bb8; }\n.note { font-size: 16px; }';
    fireEvent.change(editor, { target: { value: hand } });
    expect(group.disabled).toBe(true);
    expect((screen.getByRole('combobox', { name: '附註的字級' }) as HTMLSelectElement).value).toBe('14');
    expect(screen.getByText(/你直接修改了 CSS/).textContent).toBe('你直接修改了 CSS：控制項已停用，顯示的是修改之前的值（不會從你寫的 CSS 反推回控制項）。預覽與檢查用的是你寫的 CSS。');
    expect(screen.getByText(/你直接修改了 CSS/).closest('[aria-live]')).toBeTruthy();
    expect(css().at(-1)).toBe(hand);
    expect(screen.getByText(/「檢查」會把/).textContent).toContain('「檢查」會把你寫的 CSS 載入');
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText('全部通過。');
    expect(pages[0].files.css).toBe(hand);
    // Back to the controls: the CSS is theirs again (the hand-written edit is given up), as they were.
    fireEvent.click(screen.getByRole('button', { name: '回到控制項（放棄手寫的修改）' }));
    expect(group.disabled).toBe(false);
    expect(editor.value).toBe(designCss(panelOf(x), { ...panelOf(x).initial, 'note-size': 14 }));
    expect(screen.getByText('已回到控制項：CSS 再由控制項產生，手寫的修改已放棄。')).toBeTruthy();
    expect(screen.queryByText('全部通過。')).toBeNull();
    // Reset from the hand-written CSS: the initial state, the controls enabled.
    fireEvent.change(editor, { target: { value: '.note { font-size: 20px; }' } });
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect([group.disabled, editor.value, (screen.getByRole('combobox', { name: '附註的字級' }) as HTMLSelectElement).value]).toEqual([false, x.starter.css, '12']);
  });
  it('challenge: the exercise\'s own editors, with the mode and each check\'s category', () => {
    const x = challengeExercise();
    const { container } = render(<View exercise={x}/>);
    expect(screen.getByText('挑戰')).toBeTruthy();
    expect(screen.getByText(/依設計需求自己寫出頁面的 CSS/)).toBeTruthy();
    expect(screen.queryByRole('group', { name: '設計控制項' })).toBeNull();
    expect((screen.getByRole('textbox', { name: `${x.title}：CSS` }) as HTMLTextAreaElement).value).toBe(x.starter.css);
    expect(within(container.querySelector('ol[aria-labelledby]') as HTMLElement).getAllByRole('listitem').map(li => li.textContent)).toEqual(['檢查：A 標準提示文字達到 AA', '檢查：B 本課規範提示文字的明度在 40% 以下']);
    expect(screen.getByText(/每一項設計檢查都標出它的性質/).textContent).toContain('B 本課規範：這一課設定的設計限制，不是業界一律的標準');
  });
  it('challenge on the page\'s markup (W18c, D1): the mode says the learner completes the page, the HTML and CSS in their editors', () => {
    const c = challengeExercise(), x = { ...c, fixed: {}, starter: { html: c.fixed!.html!, css: c.starter.css! } };
    render(<View exercise={x}/>);
    expect(screen.getByText(/依互動需求自己完成頁面/)).toBeTruthy();
    expect(screen.queryByText(/依設計需求自己寫出頁面的 CSS/)).toBeNull();
    expect((screen.getByRole('textbox', { name: `${x.title}：HTML` }) as HTMLTextAreaElement).value).toBe(x.starter.html);
    expect((screen.getByRole('textbox', { name: `${x.title}：CSS` }) as HTMLTextAreaElement).value).toBe(x.starter.css);
  });
  it('advanced on the page\'s markup (W18c, D1): the HTML fragment in an editor, the page\'s styles and script shown fixed, the mode said in words, no panel', () => {
    const x = htmlFragmentExercise();
    const { container } = render(<View exercise={x}/>);
    const box = container.querySelector('[data-design-mode]')!;
    expect(box.getAttribute('data-design-mode')).toBe('advanced');
    expect(box.getAttribute('data-design-edit')).toBe('html');
    expect(screen.getByText('進階')).toBeTruthy();
    expect(screen.getByText(/修改頁面的 HTML 片段/).textContent).toContain('頁面的樣式與指令稿固定，不需要寫完整的文件');
    expect(screen.queryByRole('group', { name: '設計控制項' })).toBeNull();
    // One editor, the page's HTML, as the exercise starts; no CSS or script to edit.
    expect((screen.getByRole('textbox', { name: `${x.title}：HTML` }) as HTMLTextAreaElement).value).toBe(x.starter.html);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect([...container.querySelectorAll('figcaption')].map(f => f.textContent).filter(t => t?.includes('固定'))).toEqual(['style.css（固定，不能修改）', 'script.js（固定，不能修改）']);
    // W5 checks have no category: no tag and no legend.
    expect(within(container.querySelector('ol[aria-labelledby]') as HTMLElement).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      '檢查：欄位的標籤是「電子郵件」（本站簡化的規則）', '檢查：欄位以 aria-describedby 指向錯誤訊息', '操作：送出 #signup', '檢查：送出空白之後，欄位標成 aria-invalid="true"']);
    expect(container.querySelector('[data-category]')).toBeNull();
    expect(screen.queryByText(/每一項設計檢查都標出它的性質/)).toBeNull();
  });
});

describe('keyword controls (W18b)', () => {
  const CJK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei"';
  it('are labelled native selects: each option the value and its name; the generated CSS follows, one post per change to the same preview; reset brings the initial values back', async () => {
    const x = breakExercise(), d = panelOf(x);
    const { container } = render(<View exercise={x}/>);
    const { frame, css } = await loadedFrame(container);
    const fields = [...screen.getByRole('group', { name: '設計控制項' }).querySelectorAll<HTMLElement>('input, select')];
    expect(fields.map(f => [f.tagName, f.tabIndex, container.querySelector(`label[for="${f.id}"]`)?.textContent])).toEqual([['SELECT', 0, '價格的換行'], ['SELECT', 0, '長網址的斷行']]);
    const options = (name: string) => [...(screen.getByRole('combobox', { name }) as HTMLSelectElement).options].map(o => [o.value, o.textContent]);
    expect(options('價格的換行')).toEqual([['normal', 'normal（在空白處換行）'], ['nowrap', 'nowrap（不換行）']]);
    expect(options('長網址的斷行')).toEqual([['normal', 'normal（只在允許斷行的地方）'], ['break-word', 'break-word（放不下時才在任何位置）'], ['anywhere', 'anywhere（任何位置都可以斷行）']]);
    expect(shownCss(container)).toBe(x.starter.css);
    expect(css()).toEqual([x.starter.css]);
    // From the keyboard: the select takes the focus, and choosing an option (as typing its first letters does) applies it.
    const wrap = screen.getByRole('combobox', { name: '長網址的斷行' }) as HTMLSelectElement;
    wrap.focus();
    expect(document.activeElement).toBe(wrap);
    fireEvent.change(wrap, { target: { value: 'anywhere' } });
    expect(wrap.value).toBe('anywhere');
    expect(shownCss(container)).toBe(designCss(d, { ...d.initial, 'url-wrap': 'anywhere' }));
    expect(shownCss(container)).toContain('.url {\n  /* 長網址的斷行 */\n  overflow-wrap: anywhere;\n}');
    // Exactly one more post, of that CSS, to the same frame (not reloaded).
    expect(css()).toEqual([x.starter.css, shownCss(container)]);
    expect(frameOf(container)).toBe(frame);
    fireEvent.change(screen.getByRole('combobox', { name: '價格的換行' }), { target: { value: 'nowrap' } });
    expect(shownCss(container)).toBe(x.solution.css);
    expect(css()).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(['價格的換行', '長網址的斷行'].map(name => (screen.getByRole('combobox', { name }) as HTMLSelectElement).value)).toEqual(['normal', 'normal']);
    expect(shownCss(container)).toBe(x.starter.css);
    await waitFor(() => expect(frameOf(container)).not.toBe(frame));
  });
  it('takes a font stack with its quotes as one option, checks the CSS it makes, and shows the reference solution\'s stack with its name and the start', async () => {
    const x = fontExercise();
    const pages: Parameters<WebRunner>[0][] = [];
    const { container } = render(<View exercise={x} run={async page => { pages.push(page); return { ...report(), results: [{ ok: true }, { ok: true }] }; }}/>);
    await loadedFrame(container);
    const font = screen.getByRole('combobox', { name: '說明文字的字體' }) as HTMLSelectElement;
    expect([...font.options].map(o => o.textContent)).toEqual([`${CJK}（只有中文字體，沒有通用字族）`, `${CJK}, sans-serif（中文黑體，最後是無襯線字族）`, `${CJK}, serif（中文黑體，最後是襯線字族）`, 'sans-serif（只有通用字族）']);
    expect(font.value).toBe(CJK);
    fireEvent.change(font, { target: { value: `${CJK}, sans-serif` } });
    fireEvent.click(screen.getByRole('button', { name: '檢查' }));
    await screen.findByText('全部通過。');
    expect(pages[0].files).toEqual({ html: x.fixed!.html, css: x.solution.css });
    cleanup();
    render(<WebDesignSolution exercise={x}/>);
    expect(within(screen.getByRole('list', { name: `${x.title}：參考解答的控制項設定` })).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      `說明文字的字體：${CJK}, sans-serif（中文黑體，最後是無襯線字族）（一開始是 ${CJK}（只有中文字體，沒有通用字族））`]);
    expect(document.querySelector('pre')!.textContent!.replace(/^ $/gm, '')).toBe(x.solution.css);
  });
});

describe('token references (W18d, DSY-0)', () => {
  it('are labelled native selects of token names; choosing one writes var(--name), one post per change; the reference solution names each choice; reset returns to the start', async () => {
    const x = aliasExercise(), d = panelOf(x);
    const { container } = render(<View exercise={x}/>);
    const { frame, css } = await loadedFrame(container);
    const fields = [...screen.getByRole('group', { name: '設計控制項' }).querySelectorAll<HTMLElement>('input, select')];
    expect(fields.map(f => [f.tagName, container.querySelector(`label[for="${f.id}"]`)?.textContent])).toEqual([
      ['SELECT', '主要動作色（--color-action）'], ['SELECT', '購物車按鈕的背景'], ['SELECT', '深色主題的表面（--color-surface）'], ['SELECT', '深色主題的文字（--color-text）']]);
    const action = screen.getByRole('combobox', { name: '主要動作色（--color-action）' }) as HTMLSelectElement;
    expect([...action.options].map(o => [o.value, o.textContent])).toEqual([
      ['--blue-300', 'var(--blue-300)（品牌淺藍）'], ['--blue-700', 'var(--blue-700)（品牌藍）'], ['--red-700', 'var(--red-700)（危險紅）']]);
    expect(shownCss(container)).toBe(x.starter.css);
    action.focus();
    expect(document.activeElement).toBe(action);
    fireEvent.change(action, { target: { value: '--blue-700' } });
    expect(shownCss(container)).toBe(designCss(d, { ...d.initial, action: '--blue-700' }));
    expect(shownCss(container)).toContain('--color-action: var(--blue-700);');
    expect(css()).toEqual([x.starter.css, shownCss(container)]);
    expect(frameOf(container)).toBe(frame);
    fireEvent.change(screen.getByRole('combobox', { name: '購物車按鈕的背景' }), { target: { value: '--color-action' } });
    fireEvent.change(screen.getByRole('combobox', { name: '深色主題的表面（--color-surface）' }), { target: { value: '--gray-800' } });
    fireEvent.change(screen.getByRole('combobox', { name: '深色主題的文字（--color-text）' }), { target: { value: '--gray-50' } });
    expect(shownCss(container)).toBe(x.solution.css);
    expect(css()).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect((screen.getByRole('combobox', { name: '主要動作色（--color-action）' }) as HTMLSelectElement).value).toBe('--blue-300');
    expect(shownCss(container)).toBe(x.starter.css);
    cleanup();
    render(<WebDesignSolution exercise={x}/>);
    expect(within(screen.getByRole('list', { name: `${x.title}：參考解答的控制項設定` })).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      '主要動作色（--color-action）：var(--blue-700)（品牌藍）（一開始是 var(--blue-300)（品牌淺藍））',
      '購物車按鈕的背景：var(--color-action)（主要動作色）（一開始是 var(--blue-300)（直接用品牌淺藍））',
      '深色主題的表面（--color-surface）：var(--gray-800)（一開始是 var(--gray-50)）',
      '深色主題的文字（--color-text）：var(--gray-50)（一開始是 var(--gray-900)）']);
  });
});

describe('a panel example, and the lesson page\'s components', () => {
  it('an example puts its controls next to its preview, resets, and lists its facts with their categories', async () => {
    const e = hierarchyExample();
    const { container } = render(<View example={e}/>);
    expect(screen.getByRole('heading', { level: 3, name: e.title })).toBeTruthy();
    const { frame, css } = await loadedFrame(container);
    fireEvent.change(screen.getByRole('spinbutton', { name: '標題的字級（px）' }), { target: { value: '24' } });
    expect(css().at(-1)).toContain('font-size: 24px;');
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(shownCss(container)).toBe(e.files.css);
    await waitFor(() => expect(frameOf(container)).not.toBe(frame));
    expect(screen.getByText('已重設：控制項回到範例一開始的值，頁面重新載入。')).toBeTruthy();
    const facts = screen.getByText('這個頁面在瀏覽器裡的事實（2）').closest('details')!;
    expect(within(facts).getAllByRole('listitem').map(li => li.textContent)).toEqual(['標題一開始是 16px', 'A 標準標題文字達到 AA']);
  });
  it('hands a page or exercise with a design to the design view (loaded lazily), and every other one to the files\' view as before', async () => {
    const { container, unmount } = render(<WebExerciseBox exercise={hierarchyExercise()}/>);
    expect(await screen.findByRole('group', { name: '設計控制項' })).toBeTruthy();
    expect(container.querySelector('textarea')).toBeNull();
    unmount();
    render(<WebExerciseBox exercise={headingExercise()}/>);
    // Synchronously, with no design view and no category.
    expect(screen.getByRole('textbox', { name: '加上主標題：HTML' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: '設計控制項' })).toBeNull();
    expect(document.querySelector('[data-category], [data-design-mode]')).toBeNull();
    cleanup();
    render(<WebExampleView example={hierarchyExample()}/>);
    expect(await screen.findByRole('group', { name: '設計控制項' })).toBeTruthy();
    cleanup();
    render(<WebExampleView example={styledExample()}/>);
    expect(screen.getByText('動手改這個範例')).toBeTruthy();
    expect(screen.queryByRole('group', { name: '設計控制項' })).toBeNull();
  });
  it('hands an advanced exercise on the page\'s markup (W18c) to the design view, and shows its reference solution as its HTML', async () => {
    const x = htmlFragmentExercise();
    render(<WebExerciseBox exercise={x}/>);
    expect(await screen.findByText(/修改頁面的 HTML 片段/)).toBeTruthy();
    expect(document.querySelector('[data-design-edit="html"]')).toBeTruthy();
  });
  it('shows a panel exercise\'s reference solution as its controls\' values and the CSS they make', () => {
    const x = hierarchyExercise();
    render(<WebDesignSolution exercise={x}/>);
    expect(within(screen.getByRole('list', { name: `${x.title}：參考解答的控制項設定` })).getAllByRole('listitem').map(li => li.textContent)).toEqual([
      '標題的字級：28px（一開始是 16px）', '標題的字重：700（粗）（一開始是 400（一般））', '說明文字的顏色：#4a5568（一開始是 #9e9e9e）', '按鈕的背景：#1e5bb8（一開始是 #9ec5ff）']);
    expect(screen.getByText('style.css')).toBeTruthy();
    // The file as code, as every web-code solution shows it (an empty line holds a space).
    expect(document.querySelector('pre')!.textContent!.replace(/^ $/gm, '')).toBe(x.solution.css);
  });
});
