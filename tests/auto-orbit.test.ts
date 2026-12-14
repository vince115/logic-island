import { describe, expect, test } from 'vitest';
import { orbitStep } from '@/components/islands/hex-world/hex-camera';

/**
 * Issue #36: Auto Orbit's speed without a graphics card. Frame times go in, degrees come out; the expected angles are
 * written out here, not computed from the product's own constants. What a visitor sees in real time: perf/orbit.perf.ts.
 */
const degrees = (radians: number) => radians * 180 / Math.PI;
const total = (frames: number[]) => frames.reduce((sum, seconds) => sum + degrees(orbitStep(seconds)), 0);
const times = (count: number, seconds: number) => Array.from({ length: count }, () => seconds);

describe('自動旋轉每一格轉的角度', () => {
  test.each([
    ['每秒 60 格', 1 / 60, .1],
    ['每秒 30 格', 1 / 30, .2],
    ['每秒 120 格的短格', 1 / 120, .05],
    ['1 毫秒的短格', .001, .006],
    ['沒有經過時間', 0, 0],
  ])('%s：照經過的時間轉', (_, seconds, expected) => {
    expect(degrees(orbitStep(seconds))).toBeCloseTo(expected, 9);
  });

  test.each([
    ['剛好 50 毫秒', .05],
    ['51 毫秒', .051],
    ['每秒 8 格', .125],
    ['停頓 1 秒', 1],
    ['分頁隱藏 5 分鐘', 300],
  ])('%s：一格最多轉 0.3°，地圖不會跳', (_, seconds) => {
    expect(degrees(orbitStep(seconds))).toBeCloseTo(.3, 9);
  });
});

describe('自動旋轉累積多格', () => {
  test.each([
    ['每秒 60 格', times(60, 1 / 60)],
    ['每秒 30 格', times(30, 1 / 30)],
    ['每秒 20 格', times(20, .05)],
    ['快慢交錯，都在 50 毫秒內', [...times(20, .01), ...times(20, .04)]],
  ])('%s：1 秒轉 6°', (_, frames) => {
    expect(frames.reduce((sum, seconds) => sum + seconds, 0)).toBeCloseTo(1, 9);
    expect(total(frames)).toBeCloseTo(6, 9);
  });

  test('一圈是 60 秒', () => {
    expect(total(times(3600, 1 / 60))).toBeCloseTo(360, 6);
  });

  test('每秒 8 格的慢裝置：1 秒只轉 2.4°，比 6° 慢', () => {
    expect(total(times(8, .125))).toBeCloseTo(2.4, 9);
  });

  test('中間停頓 2 秒：只多轉 0.3°', () => {
    expect(total([...times(60, 1 / 60), 2, ...times(60, 1 / 60)])).toBeCloseTo(12.3, 9);
  });
});
