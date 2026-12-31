import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { orderedRegions, islandsInRegion } from '@/content/world';
import { hexCorner, hexKey } from '@/lib/islands/hex';
import { homeMap } from '@/lib/islands/home-map';
import { LAND_TOP, tileHeight, worldCenter } from '@/lib/islands/hex-world';
import { MAP_VIEW } from '@/lib/islands/map-view';
import { pickSites } from '@/lib/p9/island-sites';
import { regionScene } from '@/lib/p9/region-scene';

/*
 * pnpm island-covers --base-url http://127.0.0.1:3197 [--out <dir>] [--all | --home] [<island id> …]
 *
 * Takes the cover pictures of /curriculum (public/images/islands/<id>.webp, 960 × 540) from the region maps' own 3D
 * scene: the map's default view direction (MAP_VIEW, as the home map's pictures), noon light, the island alone filling
 * the frame, with every label and control over the canvas hidden. The server must be a build of these files made with
 * LOGIC_ISLAND_P9_PROTOTYPE=1, the only build that has the region maps:
 *
 *   LOGIC_ISLAND_P9_PROTOTYPE=1 pnpm build && pnpm start --hostname 127.0.0.1 --port 3197
 *
 * Without ids or --all it takes the islands that are not on the home map. The home map's islands keep the pictures of
 * the map their 3D link opens, which draws them differently. With them come the lab island and `overview`, the whole
 * map, which the sidebar shows (2026-12-31: aimed with the home page's own layout, `homeMap`, which moved the islands):
 *
 *   pnpm island-covers --home --base-url <a site whose / is the home map: a build without that flag, or the public site> [<island id> | labs | overview …]
 *
 * Chromium writes the WebP files; nothing else has to be installed.
 */
const HOME = ['foundations', 'structures', 'algorithms', 'databases'], HOME_ONLY = ['labs', 'overview'];
const homeWorld = homeMap('wide').layout.world;
const W = 960, H = 540, LANDMARK = 2.7;
/** What stays free around an island (px) and how high its trees are. Tall woods and wide beaches reach past the tiles: on the home map, and on two islands of the region maps. */
const roomOf = (id: string) => id === 'labs' ? { x: 34, top: 20, bottom: 66, trees: 2 } : [...HOME, ...HOME_ONLY].includes(id) || ['programming-languages', 'networks'].includes(id) ? { x: 34, top: 20, bottom: 46, trees: 2 } : { x: 26, top: 22, bottom: 22, trees: 1.2 };
/** The islands whose main landmark is taller than LANDMARK. */
const TALL: Record<string, number> = { 'network-servers': 7, 'cloud-infrastructure': 3.5, 'devops-cicd': 3.1, structures: 5 };
/** The tiles of the home map whose landmark is taller than the trees. */
const HOME_TALL: Record<string, { q: number; r: number }[]> = { foundations: [{ q: 0, r: -4 }], structures: [{ q: 9, r: -11 }] };
const args = process.argv.slice(2), take = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const base = take('--base-url')?.replace(/\/$/, ''), out = take('--out') ?? 'public/images/islands';
const all = args.includes('--all'), home = args.includes('--home'), ids = args.filter(a => !['--all', '--home'].includes(a));
const known = [...orderedRegions.flatMap(r => islandsInRegion(r.id).map(i => i.id)), ...home ? HOME_ONLY : []], wrong = ids.filter(i => !known.includes(i));
const fail = (why: string): never => { console.error(why); process.exit(1); };
if (!base) fail('用法：pnpm island-covers --base-url <已啟動的網站> [島嶼 id …]');
if (wrong.length) fail(`沒有這座島：${wrong.join('、')}`);
if (home && ids.some(i => ![...HOME, ...HOME_ONLY].includes(i))) fail(`--home 只拍首頁地圖上的島：${[...HOME, ...HOME_ONLY].join('、')}`);
const wanted = (id: string) => ids.length ? ids.includes(id) : all || home === [...HOME, ...HOME_ONLY].includes(id);
mkdirSync(out, { recursive: true });

type Probe = HTMLCanvasElement & { __hexProject(x: number, y: number, z: number): [number, number]; __hexView(x: number, y: number, z: number, zoom: number): void; __hexZoom(): number };
/**
 * The public home map never loads the measurement hooks of the region maps, so this gives its canvas the same three from
 * outside: three.js announces its renderer to `__THREE_DEVTOOLS__`, and from the first `__hexView` on every frame is drawn
 * with the asked view instead of the map's own camera. Runs in the page.
 */
function homeHooks({ center: [ox, oz], view: [vx, vy, vz] }: { center: readonly [number, number]; view: readonly [number, number, number] }) {
  type Vec = { x: number; y: number; z: number; set(x: number, y: number, z: number): Vec; clone(): Vec; project(c: Camera): Vec };
  type Camera = { isOrthographicCamera?: boolean; position: Vec; zoom: number; lookAt(x: number, y: number, z: number): void; updateProjectionMatrix(): void; updateMatrixWorld(): void };
  type Renderer = { domElement: HTMLCanvasElement; render(scene: unknown, camera: Camera): void };
  const announced = new EventTarget();
  Object.assign(window, { __THREE_DEVTOOLS__: announced });
  announced.addEventListener('observe', event => {
    const gl = (event as CustomEvent<Renderer>).detail;
    if (!gl.domElement) return;
    const draw = gl.render.bind(gl), length = 40 / Math.hypot(vx, vy, vz);
    let asked: { x: number; y: number; z: number; zoom: number } | null = null, last: { scene: unknown; camera: Camera } | null = null;
    gl.render = (scene, camera) => {
      if (camera.isOrthographicCamera) {
        last = { scene, camera };
        if (asked) {
          camera.position.set(asked.x - ox + vx * length, asked.y + vy * length, asked.z - oz + vz * length);
          camera.lookAt(asked.x - ox, asked.y, asked.z - oz);
          camera.zoom = asked.zoom; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
          Object.assign(gl.domElement, {
            __hexZoom: () => asked!.zoom,
            __hexProject: (x: number, y: number, z: number) => { const v = camera.position.clone().set(x - ox, y, z - oz).project(camera); return [(v.x + 1) / 2 * gl.domElement.clientWidth, (1 - v.y) / 2 * gl.domElement.clientHeight]; },
          });
        }
      }
      draw(scene, camera);
      Object.assign(gl.domElement, { __hexView: (x: number, y: number, z: number, zoom: number) => { asked = { x, y, z, zoom }; if (last) gl.render(last.scene, last.camera); } });
    };
  });
}
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu'] });
const writer = await browser.newPage();
try {
  // Opened on one island the home map draws its trees in full; from the overview it would draw the distant ones.
  const maps = home ? [{ id: `?island=${HOME[0]}`, islands: [...HOME, ...HOME_ONLY].map(id => ({ id })), world: () => homeWorld }]
    : orderedRegions.map(r => ({ id: r.id as string, islands: islandsInRegion(r.id), world: () => regionScene(r.id).region.layout.world }));
  for (const region of maps) {
    const islands = region.islands.filter(i => wanted(i.id));
    if (!islands.length) continue;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: 'light' });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    if (home) await page.addInitScript(homeHooks, { center: worldCenter(homeWorld), view: MAP_VIEW });
    const answer = await page.goto(`${base}/${region.id}`);
    if (answer?.status() !== 200) fail(`/${region.id} 回應 ${answer?.status()}：網站要用 LOGIC_ISLAND_P9_PROTOTYPE=1 建置。`);
    if (home && (await page.request.get(`${base}/cs`)).status() === 200) fail('這個網站的首頁是 P9 的世界總覽，不是首頁地圖：--home 要用沒有 LOGIC_ISLAND_P9_PROTOTYPE 的建置。');
    // The canvas fills the window, and nothing is drawn over it.
    await page.addStyleTag({ content: `body *{visibility:hidden!important}canvas{visibility:visible!important}
      :has(> canvas),:has(canvas){position:static!important;transform:none!important;margin:0!important;padding:0!important;overflow:visible!important}
      :has(> canvas){position:fixed!important;inset:0!important;width:${W}px!important;height:${H}px!important}` });
    await page.waitForFunction(([w]) => { const c = document.querySelector('canvas') as Probe | null; return Boolean(c?.__hexView) && c!.clientWidth === w; }, [W], { timeout: 60_000 });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    const world = region.world();
    for (const island of islands) {
      const room = roomOf(island.id), s = world.settlements.find(x => x.islandId === island.id)!, tiles = island.id === 'overview' ? world.settlements.flatMap(x => x.tiles) : s.tiles;
      // Every corner of every tile at the sea and at its own ground, and the height a landmark reaches over it.
      const points = tiles.flatMap(t => [0, 1, 2, 3, 4, 5].flatMap(i => { const [x, z] = hexCorner(t, world.size, i), top = LAND_TOP + tileHeight(t); return [[x, 0, z], [x, top, z]]; }));
      const sites = new Set((home ? HOME_TALL[island.id] ?? [] : pickSites(world, s)).map(hexKey));
      const high = tiles.map(t => { const [x, z] = hexCorner(t, world.size, 0), [x2] = hexCorner(t, world.size, 3); return [(x + x2) / 2, LAND_TOP + tileHeight(t) + (sites.has(hexKey(t)) ? TALL[island.id] ?? LANDMARK : room.trees), z]; });
      const xs = points.map(p => p[0]), zs = points.map(p => p[2]), mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
      let at: [number, number] = [mid(xs), mid(zs)], zoom = 30;
      // The camera is orthographic: two passes settle the zoom, then the centre.
      for (let pass = 0; pass < 4; pass++) {
        const box = await page.evaluate(async ({ at, zoom, points }) => {
          const c = document.querySelector('canvas') as Probe;
          c.__hexView(at[0], 0, at[1], zoom);
          await new Promise(r => setTimeout(r, 250));
          const seen = points.map(p => c.__hexProject(p[0], p[1], p[2])), x = seen.map(p => p[0]), y = seen.map(p => p[1]);
          const o = c.__hexProject(at[0], 0, at[1]), ex = c.__hexProject(at[0] + 1, 0, at[1]), ez = c.__hexProject(at[0], 0, at[1] + 1);
          return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y), zoom: c.__hexZoom(), ex: [ex[0] - o[0], ex[1] - o[1]], ez: [ez[0] - o[0], ez[1] - o[1]] };
        }, { at, zoom, points: [...points, ...high] });
        // Move the ground point under the frame's middle by the box's offset, solved in the two ground axes.
        const dx = (box.l + box.r) / 2 - W / 2, dy = (box.t + box.b) / 2 - (H + room.top - room.bottom) / 2, det = box.ex[0] * box.ez[1] - box.ez[0] * box.ex[1];
        at = [at[0] + (dx * box.ez[1] - box.ez[0] * dy) / det, at[1] + (box.ex[0] * dy - dx * box.ex[1]) / det];
        zoom = box.zoom * Math.min((W - 2 * room.x) / (box.r - box.l), (H - room.top - room.bottom) / (box.b - box.t));
      }
      await page.evaluate(({ at, zoom }) => (document.querySelector('canvas') as Probe).__hexView(at[0], 0, at[1], zoom), { at, zoom });
      await page.waitForTimeout(700);
      const png = (await page.screenshot({ scale: 'device' })).toString('base64');
      const webp = await writer.evaluate(async ({ png, W, H }) => {
        const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), draw = canvas.getContext('2d')!;
        draw.imageSmoothingQuality = 'high'; draw.drawImage(image, 0, 0, W, H);
        return canvas.toDataURL('image/webp', .86).split(',')[1];
      }, { png, W, H });
      writeFileSync(path.join(out, `${island.id}.webp`), Buffer.from(webp, 'base64'));
      console.log(`${region.id}/${island.id} zoom ${zoom.toFixed(1)}`);
    }
    if (errors.length) fail(`/${region.id} 有頁面錯誤：${errors.join('；')}`);
    await page.close();
  }
} finally { await browser.close(); }
