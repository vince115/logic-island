import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { curriculum, lessons } from '@/content/curriculum';
import { PREVIEW_WIDTHS } from '@/lib/webcode/preview-heights';
import { changedLessons, heightAt, HEIGHTS_FILE, previewsOf, QUICK_LOOK, sameWidths, sharedMark, slowestAnswer, slowestTimer, staleMessage, type HeightsFile } from './marks';
import { measure, type Measured } from './measure';
import { combine, engineDifferences, fontDifferences, heightsText } from './combine';

/*
 * pnpm preview-heights WEB03 [WEB04 …]   measures these lessons' previews again
 * pnpm preview-heights --all             after a change of the code that draws the previews (tests/preview-heights.test.ts)
 *
 * Builds the site, serves it on this computer alone, measures the previews in Chromium and WebKit (each must be installed:
 * pnpm exec playwright install chromium webkit) and in Chromium with fonts as wide as Linux's (linux-fonts.ts, which needs
 * a Mac's), and writes preview-heights.json. With --all it first looks at three widths:
 * when no preview is another height there, the code changed nothing that one sees, and only its mark is written. `--full`
 * measures every width whatever the three say. `--base-url http://127.0.0.1:3000` measures a site that is already running,
 * which must be a build of these files.
 */
const PORT = 3197, LOOK = QUICK_LOOK;
const args = process.argv.slice(2), take = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const flag = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const running = take('--base-url'), out = take('--raw'), all = flag('--all'), full = flag('--full');
const web = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode), wrong = args.filter(a => !web.some(l => l.lessonId === a));
const fail = (why: string): never => { console.error(why); process.exit(1); };
if (wrong.length) fail(`沒有這個網頁課程：${wrong.join('、')}`);
if (all === args.length > 0) fail('用法：pnpm preview-heights WEB03 [WEB04 …]，或 pnpm preview-heights --all');

const kept: HeightsFile = existsSync(HEIGHTS_FILE) ? JSON.parse(readFileSync(HEIGHTS_FILE, 'utf8')) as HeightsFile : { shared: '', widths: [...PREVIEW_WIDTHS], previews: {} };
if (!all && !sameWidths(kept)) fail(staleMessage('widths'));
const now = web.flatMap(l => previewsOf(curriculum.contents[l.lessonId]!.webCode!).map(p => ({ lesson: l.lessonId as string, ...p })));
const chosen = new Set(now.filter(p => p.widths?.length).map(p => p.id)), drawn = (id: string) => chosen.has(id);
const pages = (ids: ReadonlySet<string>) => web.filter(l => ids.has(l.lessonId)).map(l => ({ id: l.lessonId as string, path: `/curriculum/${l.slug}`, answers: slowestAnswer(curriculum.contents[l.lessonId]!.webCode!) + slowestTimer(curriculum.contents[l.lessonId]!.webCode!) }));

async function withSite<T>(work: (base: string) => Promise<T>): Promise<T> {
  if (running) return work(running.replace(/\/$/, ''));
  const next = 'node_modules/next/dist/bin/next', env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
  console.log('建置網站…');
  if (spawnSync(process.execPath, [next, 'build'], { stdio: ['ignore', 'ignore', 'inherit'], env }).status !== 0) fail('建置失敗，沒有量測。');
  const base = `http://127.0.0.1:${PORT}`, server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '--port', String(PORT)], { stdio: ['ignore', 'ignore', 'inherit'], env });
  try {
    for (const end = Date.now() + 60_000; ;) {
      if (server.exitCode !== null || Date.now() > end) throw new Error(`網站沒有在 ${base} 啟動。`);
      if (await fetch(base).then(r => r.ok, () => false)) break;
      await new Promise(r => setTimeout(r, 200));
    }
    return await work(base);
  } finally { server.kill(); }
}

await withSite(async base => {
  const changed = changedLessons(kept, now);
  let todo = all ? new Set(web.map(l => l.lessonId as string)) : new Set(args);
  if (all && !full) {
    const same = new Set([...todo].filter(id => !changed.has(id)));
    if (same.size) {
      console.log(`先用三種寬度看 ${same.size} 課有沒有變高或變矮…`);
      const seen = await measure({ base, lessons: pages(same), widths: LOOK, drawn, log: console.log }), looks = LOOK.map(w => [w, combine(seen.filter(r => r.width === w), [w])] as const);
      const other = now.filter(p => same.has(p.lesson) && looks.some(([w, at]) => Math.abs(heightAt(at[p.id], w) - heightAt(kept.previews[p.id], w)) > 2));
      todo = other.length ? todo : changed;
      console.log(other.length ? `${other.length} 個預覽的高度變了（例如 ${other[0].id}），全部重新量。` : '高度都一樣，不必全部重新量。');
    }
  }
  const rows: Measured[] = todo.size ? await measure({ base, lessons: pages(todo), drawn, log: console.log }) : [], fresh = combine(rows, PREVIEW_WIDTHS);
  if (out) writeFileSync(out, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  // In the lessons' order, so that a change of one lesson is a change of its lines; nothing of a preview that is gone.
  const previews = Object.fromEntries(now.filter(p => fresh[p.id] ?? kept.previews[p.id]).map(p => [p.id, fresh[p.id] ? { mark: p.mark, ...fresh[p.id] } : kept.previews[p.id]]));
  writeFileSync(HEIGHTS_FILE, heightsText({ shared: all || !kept.shared ? sharedMark() : kept.shared, widths: [...PREVIEW_WIDTHS], previews }));
  console.log(`寫好 ${HEIGHTS_FILE}：重新量了 ${todo.size} 課。`);
  for (const d of engineDifferences(rows))
    console.log(`兩種瀏覽器最多差 ${d.most} px，請看是不是預覽本身有問題：${d.id}（${d.widths.map(w => `寬 ${w.width}：Chromium ${w.chromium}、WebKit ${w.webkit}`).join('；')}）`);
  for (const d of fontDifferences(rows))
    console.log(`Linux 的字型讓預覽最多高 ${d.most} px，請先看版面（沒有寬度的文字欄位、剛好放得下一行的文字），再留空間：${d.id}（${d.widths.map(w => `寬 ${w.width}：這台 ${w.here}、Linux ${w.linux}`).join('；')}）`);
});
