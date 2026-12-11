import { execFileSync } from 'node:child_process';
import { catalogLessons, contentStatusOf } from '@/content/world/catalog';
import { islandsInRegion, orderedRegions } from '@/content/world';

/*
 * The coordinator's progress report (2026-12-12): what is published, by region and island, and the live state of main,
 * its CI, Production and the open pull requests. Counts come from the checkout it runs in, so run it on main:
 *   node --experimental-transform-types --no-warnings --import ./scripts/trials/register.mjs scripts/status-report.ts [--offline]
 * Read-only. It writes nothing; what cannot be read is reported as unknown, never as good.
 */
const open = (l: (typeof catalogLessons)[number]) => contentStatusOf(l) === 'published';
const share = (own: readonly (typeof catalogLessons)[number][]) => { const n = own.filter(open).length; return `${n}／${own.length} | ${(n / own.length * 100).toFixed(1)}%`; };
const row = (name: string, own: readonly (typeof catalogLessons)[number][]) => `| ${name} | ${share(own)} |`;
const inIsland = (id: string) => catalogLessons.filter(l => l.islandId === id);

const out = ['| 範圍 | 已發布／規劃 | 完成率 |', '|---|---|---|', row('**全站**', catalogLessons)];
for (const r of orderedRegions) out.push(row(`**${r.name}**`, islandsInRegion(r.id).flatMap(i => inIsland(i.id))));
for (const r of orderedRegions) for (const i of islandsInRegion(r.id)) { const own = inIsland(i.id); if (own.length) out.push(row(`${r.name}・${i.name}（${i.code}）`, own)); }
console.log(out.join('\n'));

if (!process.argv.includes('--offline')) {
  const gh = <T>(args: string[]): T | undefined => {
    try { return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as T; } catch { return undefined; }
  };
  type Run = { headSha: string; status: string; conclusion: string; createdAt: string; updatedAt: string };
  const prs = gh<{ number: number; title: string; isDraft: boolean }[]>(['pr', 'list', '--limit', '100', '--json', 'number,title,isDraft']);
  const main = gh<Run[]>(['run', 'list', '--workflow', 'trials-ci', '--branch', 'main', '--limit', '1', '--json', 'headSha,status,conclusion,createdAt,updatedAt'])?.[0];
  const e2e = gh<Run[]>(['run', 'list', '--workflow', 'e2e', '--branch', 'main', '--limit', '1', '--json', 'headSha,status,conclusion,createdAt,updatedAt'])?.[0];
  const passed = gh<Run[]>(['run', 'list', '--workflow', 'trials-ci', '--status', 'success', '--limit', '10', '--json', 'headSha,status,conclusion,createdAt,updatedAt']);
  const deploy = main && gh<{ state: string }>(['api', `repos/{owner}/{repo}/commits/${main.headSha}/status`]);
  // A re-run keeps the first createdAt: a run longer than two hours is not one run's time.
  const minutes = passed?.map(r => (Date.parse(r.updatedAt) - Date.parse(r.createdAt)) / 60_000).filter(m => m < 120);
  console.log(['', `- main：${main ? `\`${main.headSha.slice(0, 7)}\`，CI ${main.conclusion || main.status}` : '無法讀取'}`,
    `- 完整瀏覽器測試（不含在 gates）：${e2e ? `\`${e2e.headSha.slice(0, 7)}\` ${e2e.conclusion || e2e.status}${e2e.headSha === main?.headSha ? '' : '，不是最新的 main'}` : '無法讀取'}`,
    `- Vercel 部署：${deploy?.state ?? '無法讀取'}`,
    `- CI 平均時間（最近 ${minutes?.length ?? 0} 次成功）：${minutes?.length ? `${(minutes.reduce((a, b) => a + b, 0) / minutes.length).toFixed(1)} 分鐘` : '無法讀取'}`,
    `- 開啟中的 PR：${prs ? prs.length : '無法讀取'}`, ...(prs ?? []).map(p => `  - #${p.number} ${p.title}${p.isDraft ? '（草稿）' : ''}`)].join('\n'));
}
