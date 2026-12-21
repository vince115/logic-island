import { describe, expect, it } from 'vitest';
import { asFloat, bitsEach, factorOf, FLOATS, FP16, gridRun, modelGb, packingOf, quantizeProblems, storedAs, toEven, topOf, weightsOf, WEIGHTS, wholeOf, type FormatExplorer, type GridExplorer } from '@/lib/llm/quantize';
import { FOUR_BITS } from '@/lib/llm/memory';
import { mulberry32 } from '@/lib/llm/prng';

/** Every finite positive number of a format, read from its bits: the sign is left out, then the exponent, then the fraction. */
const everyNumber = ({ exponent, fraction }: { exponent: number; fraction: number }) => Array.from({ length: (2 ** exponent - 1) * 2 ** fraction }, (_, bits) => { const e = Math.floor(bits / 2 ** fraction), f = bits % 2 ** fraction / 2 ** fraction, bias = 2 ** (exponent - 1) - 1; return e ? (1 + f) * 2 ** (e - bias) : f * 2 ** (1 - bias); });
describe('floating-point formats (ENG-LLM-M, LLM23)', () => {
  it('keeps every number the format has, and rounds the others to the nearest, ties to the even bit pattern', () => {
    for (const f of ['fp16', 'bf16'] as const) { const all = everyNumber(FLOATS[f]); for (let i = 0; i < all.length; i += 7) expect(asFloat(all[i], f)).toBe(all[i]);
      const u = mulberry32(4); for (let n = 0; n < 4000; n++) { const i = Math.floor(u() * (all.length - 1)), a = all[i], b = all[i + 1], t = n % 4 ? u() : 0.5, x = a + (b - a) * t, d = x - a, e = b - x; expect(asFloat(x, f), `${f} ${x}`).toBe(d < e ? a : d > e ? b : i % 2 ? b : a); expect(asFloat(-x, f)).toBe(-(d < e ? a : d > e ? b : i % 2 ? b : a)); } }
  });
  it("what Python's struct gives for half precision, and the top 16 bits of a 32-bit float", () => {
    // python3 -c "import struct; print([struct.unpack('<e', struct.pack('<e', x))[0] for x in (0.1, 3.14159, 1000.5, 65504, 1e-7, 2049, 2051)])"
    expect([0.1, 3.14159, 1000.5, 65504, 1e-7, 2049, 2051].map(x => asFloat(x, 'fp16'))).toEqual([0.0999755859375, 3.140625, 1000.5, 65504, 1.1920928955078125e-07, 2048, 2052]);
    const view = new DataView(new ArrayBuffer(4)), u = mulberry32(9); for (let i = 0; i < 2000; i++) { const x = Math.fround((u() - 0.5) * 10 ** (Math.floor(u() * 30) - 15)); view.setFloat32(0, x); const bits = view.getUint32(0), low = bits & 0xffff, up = low > 0x8000 || low === 0x8000 && (bits >>> 16 & 1) === 1; view.setUint32(0, ((bits >>> 16) + (up ? 1 : 0)) * 65536); expect(asFloat(x, 'bf16'), `${x}`).toBe(view.getFloat32(0)); }
  });
  it('says so when a number is too large, and does not make it infinite', () => { expect(asFloat(65519, 'fp16')).toBe(65504); expect(asFloat(65520, 'fp16')).toBeUndefined(); expect(asFloat(-70000, 'fp16')).toBeUndefined(); expect(asFloat(70000, 'bf16')).toBe(70144); expect(asFloat(0, 'fp16')).toBe(0); });
});
const list: FormatExplorer = { view: 'format', id: 'f', title: 't', description: 'd', numbers: [0.1, -0.73, 3.14159, 70000], number: 0.1, format: 'fp16' };
describe('whole numbers and their factor', () => {
  it('the largest lands on the largest whole number, and nothing is off by more than half a step', () => {
    expect([topOf(8), topOf(4)]).toEqual([127, 7]); expect([0.5, 1.5, 2.5, -0.5, -1.5].map(v => toEven(v) || 0)).toEqual([0, 2, 2, 0, -2]); const u = mulberry32(2);
    for (let i = 0; i < 300; i++) { const xs = Array.from({ length: 8 }, () => (u() - 0.5) * 4); for (const bits of [4, 8]) { const factor = factorOf(xs, bits); for (const x of xs) { const n = wholeOf(x, factor); expect(Math.abs(n)).toBeLessThanOrEqual(topOf(bits)); expect(Math.abs(n * factor - x)).toBeLessThanOrEqual(factor / 2 * (1 + 1e-12)); } } }
  });
  it('one large number takes the small ones with it', () => { expect(storedAs(list, 0.1, 'int8')).toMatchObject({ whole: 0, value: 0 }); expect(storedAs({ numbers: [0.1, -0.73] }, 0.1, 'int8')).toMatchObject({ whole: 17 }); expect(storedAs(list, 70000, 'fp16')).toEqual({}); expect(storedAs(list, 70000, 'bf16').value).toBe(70144); });
});
const grid: GridExplorer = { view: 'grid', id: 'g', title: 't', description: 'd', seed: 3, spread: 0.02, odd: { at: 20, value: 0.6 }, withOdd: false, bits: [4, 8], bit: 4, groups: [8, 32, 64], group: 64, params: 7e9 };
describe('64 weights on a grid', () => {
  it('groups hold every weight once, each on its own grid', () => { for (const g of grid.groups) { const r = gridRun(grid, 4, g, true); expect(r.groups).toHaveLength(WEIGHTS / g); expect(r.groups.flatMap(p => p.weights)).toEqual(weightsOf(grid, true)); for (const p of r.groups) { expect(Math.max(...p.whole.map(Math.abs))).toBe(7); p.stored.forEach((v, i) => expect(v).toBe(p.whole[i] * p.factor)); } } });
  it('a very large weight makes the others coarse; small groups keep the harm to one of them; more bits help', () => {
    const off = (bits: number, g: number, on: boolean) => gridRun(grid, bits, g, on).off; expect(off(4, 64, true)).toBeGreaterThan(3 * off(4, 64, false)); expect(off(4, 8, true)).toBeLessThan(off(4, 64, true)); expect(off(4, 8, false)).toBeLessThan(off(4, 64, false)); expect(off(8, 64, true)).toBeLessThan(off(4, 64, true));
    expect(gridRun(grid, 4, 64, true).used).toBeLessThan(gridRun(grid, 4, 64, false).used); expect(weightsOf(grid, true).filter((w, i) => w !== weightsOf(grid, false)[i])).toEqual([0.6]);
  });
  it('the room is the sum that LLM21 uses', () => { expect(modelGb(7e9, FP16)).toBe(14); expect(modelGb(7e9, packingOf(4, 32))).toBe(modelGb(7e9, FOUR_BITS)); expect(modelGb(7e9, FOUR_BITS)).toBe(3.9375); expect(bitsEach(packingOf(4, 8))).toBe(6); });
  it('a lesson that cannot be', () => { expect(quantizeProblems(grid)).toEqual([]); expect(quantizeProblems(list)).toEqual([]); expect(quantizeProblems({ ...grid, odd: { at: 20, value: 0.1 } })).toEqual(['the large weight is not much larger than the others']); expect(quantizeProblems({ ...grid, groups: [7, 64] })).toHaveLength(1); expect(quantizeProblems({ ...grid, bit: 5 })).toHaveLength(1); expect(quantizeProblems({ ...list, number: 2 })).toHaveLength(1); expect(quantizeProblems({ ...list, numbers: [0.1, 0.1, 2] })).toHaveLength(1); expect(quantizeProblems({ ...list, numbers: [0.1, 0.2, 0] })).toHaveLength(1); });
});
