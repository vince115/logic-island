import { describe, expect, it } from 'vitest';
import { LLM12 } from '@/content/curriculum/content/LLM12';
import { LLM13 } from '@/content/curriculum/content/LLM13';
import { jsonText } from '@/lib/llm/json-text';
import type { Json } from '@/lib/llm/schema-check';

describe('JSON that is easy to read (LLM12, LLM13)', () => {
  it('keeps on one line what fits, and gives every other entry a line of its own', () => {
    expect(jsonText({ a: 1, b: ['x', null, true] })).toBe('{"a": 1, "b": ["x", null, true]}');
    expect(jsonText({ a: 1, b: ['x', 'y'] }, 20)).toBe('{\n  "a": 1,\n  "b": ["x", "y"]\n}');
    expect(jsonText({ a: {}, b: [] })).toBe('{"a": {}, "b": []}');
  });
  it('counts a Chinese character as two', () => {
    expect(jsonText(['中文', '中文'], 16)).toBe('["中文", "中文"]'); expect(jsonText(['中文', '中文'], 15)).toBe('[\n  "中文",\n  "中文"\n]');
  });
  it('says the same as the schemas the two lessons show, in far fewer lines', () => {
    const shown: unknown[] = [...[LLM12.llm!.structured!].flat().flatMap(x => x.view === 'schema' ? [x.schema] : []), ...[LLM13.llm!.tools!].flat().map(x => x.tool)];
    expect(shown).toHaveLength(2);
    // One field, one line.
    expect(jsonText(shown[0] as Json)).toContain('\n    "year": {"type": "integer", "description": "出版年份", "minimum": 1900, "maximum": 2026},\n');
    for (const s of shown) { expect(JSON.parse(jsonText(s as Json))).toEqual(s); expect(jsonText(s as Json).split('\n').length).toBeLessThan(JSON.stringify(s, null, 2).split('\n').length * 0.6); }
  });
});
