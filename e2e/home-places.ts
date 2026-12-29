import { expect, test, type Page } from '@playwright/test';
import { Vector3 } from 'three';
import { hexToWorld, type Axial } from '../src/lib/islands/hex';
import { VIEW, CAPTION_ASIDE, captionBelow } from '../src/lib/islands/hex-framing';
import { LAND_TOP, WATER_LEVEL, tileHeight } from '../src/lib/islands/hex-world';
import { homeMap } from '../src/lib/islands/home-map';

/* The ten places of the home map (World Redesign P1) and where a point of it is on the screen. */
const phone = () => test.info().project.name.startsWith('mobile');
const label = (page: Page, name: string) => page.getByRole('button', { name: `聚焦${name}`, exact: true });

/**
 * Waits until what `read` gives is the same after a few more frames have been drawn. A time alone is not enough: without a
 * graphics card one frame can take longer than it, and a map on its way back to the whole view seems to stand still.
 */
export async function untilStill<T>(page: Page, read: () => Promise<T>): Promise<T> {
  let now = await read();
  await expect.poll(async () => {
    await page.evaluate(async () => { for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve)); });
    const before = JSON.stringify(now);
    now = await read();
    return JSON.stringify(now) === before;
  }, { message: '名牌停在定位', intervals: [100], timeout: 15_000 }).toBe(true);
  return now;
}
/** The label of each island on the home map, written out here so that a label on the wrong island is noticed. */
export const LABEL_OF: Record<string, string> = { foundations: '基礎程式島', structures: '資料結構島', algorithms: '演算法島', labs: '互動實驗島', databases: '資料庫應用島',
  'region-cs': '程式與資訊群島', 'region-ai': 'AI 人工智慧群島', 'region-design': '數位設計群島', 'region-web': '網頁與應用開發群島', 'region-sys': '系統與雲端工程群島' };
// The project decides the arrangement: a phone held upright shows the tall one.
export const worldHere = () => homeMap(phone() ? 'tall' : 'wide').layout.world;
export type Settlement = ReturnType<typeof worldHere>['settlements'][number];
const captionOf = (world: ReturnType<typeof worldHere>, s: Settlement) => captionBelow(world, s, undefined, CAPTION_ASIDE[s.islandId]);
/**
 * Where a point of the map is on the screen. The camera looks along VIEW without perspective, so two labels give the
 * scale and the position; the others must agree. A label hangs off its point by a CSS transform, taken off here.
 */
export async function mapOnScreen(page: Page) {
  const world = worldHere();
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), VIEW).normalize(), up = new Vector3().crossVectors(VIEW, right);
  const flat = (x: number, y: number, z: number) => { const p = new Vector3(x, y, z); return [p.dot(right), -p.dot(up)]; };
  const read = () => Promise.all(world.settlements.map(s => label(page, LABEL_OF[s.islandId]).evaluate(button => {
    const box = button.getBoundingClientRect(), own = new DOMMatrix(getComputedStyle(button).transform);
    return [box.x + box.width / 2 - own.e, box.y + box.height / 2 - own.f];
  })));
  const shown = await untilStill(page, read);
  const points = world.settlements.map(s => { const [x, z] = captionOf(world, s).point; return flat(x, WATER_LEVEL, z); });
  const scale = Math.hypot(shown[1][0] - shown[0][0], shown[1][1] - shown[0][1]) / Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]);
  const onScreen = (x: number, y: number, z: number) => flat(x, y, z).map((v, i) => shown[0][i] + scale * (v - points[0][i]));
  for (const [i, s] of world.settlements.entries()) {
    const [x, z] = captionOf(world, s).point, [px, py] = onScreen(x, WATER_LEVEL, z);
    expect(Math.hypot(px - shown[i][0], py - shown[i][1]), `${LABEL_OF[s.islandId]}的名牌在它的島旁邊`).toBeLessThan(2);
  }
  return { shown, onScreen };
}
/** The land of an island nearest to its name, on the screen: the middle of the tile closest to where the name hangs. */
export async function landByName(page: Page, name: string) {
  const world = worldHere(), { onScreen } = await mapOnScreen(page), s = world.settlements.find(at => LABEL_OF[at.islandId] === name)!;
  const [cx, cz] = captionOf(world, s).point, far = (tile: Axial) => { const [x, z] = hexToWorld(tile, world.size); return Math.hypot(x - cx, z - cz); };
  const tile = [...s.tiles].sort((a, b) => far(a) - far(b))[0], [x, z] = hexToWorld(tile, world.size), at = onScreen(x, LAND_TOP + tileHeight(tile), z);
  return { x: at[0], y: at[1] };
}
