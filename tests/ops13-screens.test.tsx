// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { LogViewer } from '@/components/curriculum/log-viewer';
import { TracesExplorerView } from '@/components/curriculum/trace-view';
import { CICD12 } from '@/content/curriculum/content/CICD12';
import { KUB13 } from '@/content/curriculum/content/KUB13';
import { KUB15 } from '@/content/curriculum/content/KUB15';
import { OPS13 } from '@/content/curriculum/content/OPS13';
import { groupCounts, groupSums } from '@/lib/devops/log-query';
import { logRecords, type LogSet } from '@/lib/devops/logs';
import { logsExplorerProblems } from '@/lib/devops/logs-check';
import type { DevopsLessonContent, LogsExplorer, TracesExplorer } from '@/lib/devops/types';

/*
 * OPS13's two additions to the logs (D4) and traces (D5): the totals of a number beside the group counts, for an explorer that
 * asks for them, and the attributes of the chosen span. The lessons that had these screens before keep theirs element by
 * element, recorded before the change (2026-12-16), except for the attributes, which KUB13 and KUB15 already told students to
 * read. When one of them is changed on purpose, look at the difference, then record it again.
 */
afterEach(cleanup);
const plain = (html: string) => html.replace(/\b_([A-Za-z]+)_[a-z0-9]+\b/g, '$1').replaceAll('><', '>\n<');
const logs: [string, LogsExplorer][] = [...CICD12.devops!.logs!, ...KUB13.devops!.logs!].map(x => [x.id, x]);
it.each(logs)('%s: the same log viewer as before the totals', (_, x) => { expect(x).not.toHaveProperty('sums'); expect(plain(renderToStaticMarkup(<LogViewer explorer={x}/>))).toMatchSnapshot(); });
const traces: [string, TracesExplorer, DevopsLessonContent][] = [KUB13, KUB15].flatMap(l => l.devops!.traces!.map(x => [x.id, x, l.devops!] as [string, TracesExplorer, DevopsLessonContent]));
it.each(traces)('%s: the same traces as before, but for the attributes of the chosen span', (_, x, c) => {
  expect(plain(renderToStaticMarkup(<TracesExplorerView explorer={x} content={c}/>).replace(/<div data-span-attributes.*?<\/dl><\/div>/, ''))).toMatchSnapshot();
});

const set: LogSet = { correlationField: 'trace_id', records: [
  { ts: 0, service: 'gateway', host: 'gw-1', level: 'info', message: 'done', fields: { trace_id: 'a', version: 'v1', tokens: 1200 } }, { ts: 1, service: 'gateway', host: 'gw-1', level: 'info', message: 'done', fields: { trace_id: 'b', version: 'v2', tokens: 300 } },
  { ts: 2, service: 'gateway', host: 'gw-1', level: 'info', message: 'done', fields: { trace_id: 'c', version: 'v1', tokens: 34 } }, { ts: 3, service: 'gateway', host: 'gw-1', level: 'error', message: 'refused', fields: { trace_id: 'd' } },
] };
const explorer: LogsExplorer = { id: 'calls', title: '呼叫', description: '示意資料。', logs: set, sums: [{ field: 'tokens', label: '輸出 token' }] };
const cells = (name: RegExp) => within(screen.getByRole('table', { name })).getAllByRole('row').map(r => [...r.children].map(e => e.textContent));

describe('totals beside the group counts', () => {
  const r = logRecords(set);
  it('adds up a number in each group, and what the records without the group have', () => {
    expect([...groupSums(r, 'version', 'tokens')]).toEqual([['v1', 1234], ['v2', 300], [undefined, 0]]); expect([...groupSums(r, 'service', 'tokens')]).toEqual([['gateway', 1534]]); expect(groupCounts(r, 'version')).toEqual({ groups: [{ key: 'v1', count: 2 }, { key: 'v2', count: 1 }], missing: 1 });
  });
  it('a column for each, for the records that match', () => {
    render(<LogViewer explorer={explorer}/>); expect(cells(/分組/)).toEqual([['值', '筆數', '比例', '輸出 token 加總'], ['gateway', '4', '100%', '1,534']]);
    fireEvent.change(screen.getByLabelText('分組依據'), { target: { value: 'version' } }); expect(cells(/分組/).slice(1)).toEqual([['v1', '2', '50%', '1,234'], ['v2', '1', '25%', '300'], ['（沒有這個欄位）', '1', '25%', '0']]);
    fireEvent.change(screen.getByLabelText('最低等級'), { target: { value: 'error' } }); expect(cells(/分組/).slice(1)).toEqual([['（沒有這個欄位）', '1', '100%', '0']]);
  });
  it('is for a whole number that the records have, named once', () => {
    const problems = (sums: LogsExplorer['sums']) => logsExplorerProblems({ ...explorer, sums }); expect(problems(explorer.sums)).toEqual([]); expect(problems([{ field: 'cost', label: '費用' }])).toEqual(['sums: no record has the field cost']);
    expect(problems([{ field: 'version', label: '版本' }])).toEqual(['sums: version is not a whole number in every record that has it']); expect(problems([{ field: 'tokens', label: ' ' }])).toEqual(['sums: tokens needs a label']); expect(problems([...explorer.sums!, ...explorer.sums!])).toEqual(['sums: tokens is there twice']);
  });
});

describe('a record with many fields', () => {
  const widths = (x: LogsExplorer) => { const { unmount } = render(<LogViewer explorer={x}/>); const found = [...document.querySelectorAll('tbody td:last-child')].filter(c => c.querySelector('code')).map(c => /_long_/.test(c.className)); unmount(); return new Set(found); };
  it('gets a wider column, so that a row is not 290 px high on a phone; OPS13 has such records, the lessons before do not', () => {
    for (const x of OPS13.devops!.logs!) expect([...widths(x)], x.id).toEqual([true]);
    for (const [id, x] of logs) expect([...widths(x)], id).toEqual([false]);
  });
});

describe('the attributes of the chosen span', () => {
  const list = () => [...document.querySelectorAll('[data-span-attributes] dl > div')].map(d => [...d.children].map(e => e.textContent));
  it('follows the span; a span without any has no list', () => {
    const x = KUB13.devops!.traces![0]; render(<TracesExplorerView explorer={x} content={KUB13.devops!}/>); const rows = () => within(screen.getByRole('list', { name: /^瀑布圖/ })).getAllByRole('button');
    const spans = x.traces.traces!.find(t => t.id.startsWith(screen.getByText(/^trace id：/).textContent!.slice(9, 17)))!.spans; expect(list()[0]).toEqual(Object.entries(spans[0].attributes!)[0].map(String));
    expect(list()).toHaveLength(Object.keys(spans[0].attributes!).length); const bare = rows().findIndex((_, i) => { fireEvent.click(rows()[i]); return !list().length; }); expect(bare).toBeGreaterThan(0); expect(document.querySelector('[data-span-attributes]')).toBeNull();
  });
  it('stands under the chart, with the span\'s name: the chart does not move when another span is chosen', () => {
    render(<TracesExplorerView explorer={KUB15.devops!.traces![0]} content={KUB15.devops!}/>); const box = document.querySelector('[data-span-attributes]')!, chart = screen.getByRole('list', { name: /^瀑布圖/ });
    expect(chart.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); expect(document.getElementById(box.querySelector('dl')!.getAttribute('aria-labelledby')!)!.textContent).toBe('「ingress-nginx：GET /api/items」的屬性');
  });
});
