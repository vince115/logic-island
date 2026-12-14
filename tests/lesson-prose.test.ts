import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { unsetMarkup } from '@/content/curriculum/prose';
import { validateContent, type LessonContent } from '@/content/curriculum/schema';

/* Lesson text has inline code and no other markup (src/content/curriculum/prose.ts): ML20–ML23 were written with **bold**,
 * which readers saw as asterisks, and no test noticed. */
describe('markup the page would show as it is', () => {
  it.each([
    ['每一筆**剛好當一次考題**。', '**剛好當一次考題**'],
    ['用 **MSE** 比較', '**MSE**'],
    ['**Pipeline**把步驟串起來', '**Pipeline**'],
    ['k**不是**越大越好', '**不是**'],
    ['第一折是 `x` 的 **0.600**', '**0.600**'],
    ['把**整個 `GridSearchCV` 當成一個模型**交給它', '**整個 `…` 當成一個模型**'],
    ['這一步__很重要__。', '__很重要__'],
    ['見[說明](https://example.test/a)', '[說明](https://example.test/a)'],
  ])('finds it in %s', (text, found) => { expect(unsetMarkup(text)).toEqual([found]); });

  it.each([
    'x**2 + y**2 是平方和', '(a + b)**2 等於 a**2 + 2ab + b**2', 'x**2 是平方，y**3 是立方', '2 ** 3 ** 2 是 512', 'f(**a, **b) 展開兩個字典', '呼叫 f(**a)與 g(**b)',
    '`**bold**` 在這裡只是文字', '`x**2` 與 `y**2`', '**kwargs 收下其餘的參數', '忽略 **/build/** 底下的檔案', 'SELECT COUNT(*) / (SELECT COUNT(*) FROM t)',
    '目錄裡有 __pycache__ 與 __init__.py', '# 代表貨架，. 代表走道', 'int x = a[i](y)', '[int]("oops")', '2 * 3 * 4', '我想要__，可是__，因為__', '`x`**2 加 `y`**2',
  ])('leaves %s alone', text => { expect(unsetMarkup(text)).toEqual([]); });

  it('looks in every text of a lesson, and not in its code', () => {
    const lesson = lessons.find(l => l.lessonId === 'ML20')!, content = curriculum.contents.ML20!, ml = content.ml!, bad = '這裡**很重要**。';
    const check = (patch: Partial<LessonContent>) => validateContent(lesson, { ...content, ...patch }, curriculum.visualizations).filter(p => p.includes('would show its marks'));
    const first = <T,>(list: readonly T[], patch: (x: T) => Partial<T>) => list.map((x, i) => i ? x : { ...x, ...patch(x) });
    expect(check({})).toEqual([]);
    const shown: Record<string, Partial<LessonContent>> = {
      motivation: { motivation: bad }, block: { sections: first(content.sections, s => ({ blocks: [...s.blocks, { type: 'p', text: bad }] })) },
      'table cell': { sections: first(content.sections, s => ({ blocks: [...s.blocks, { type: 'table', head: ['一'], rows: [[bad]] }] })) },
      example: { examples: first(content.examples, () => ({ description: bad })) }, 'exercise hint': { exercises: first(content.exercises, e => ({ hints: [...e.hints, bad] })) },
      'sample note': { exercises: first(content.exercises, e => ({ samples: first(e.samples, () => ({ note: bad })) })) },
      'quiz prompt': { quiz: first(content.quiz, () => ({ prompt: bad })) }, 'quiz option': { quiz: first(content.quiz, q => ({ options: first(q.options.map(o => ({ o })), () => ({ o: bad })).map(x => x.o) })) },
      'quiz explanation': { quiz: first(content.quiz, () => ({ explanation: bad })) },
      'explorer text': { ml: { ...ml, explorers: first(ml.explorers, () => ({ description: bad })) } }, 'explorer exercise': { ml: { ...ml, exercises: first(ml.exercises, () => ({ explanation: bad })) } },
      'dataset note': { ml: { ...ml, datasets: first(ml.datasets, () => ({ note: bad })) } },
    };
    for (const [where, patch] of Object.entries(shown)) expect(check(patch), where).toEqual(['ML20: **很重要** would show its marks: lesson text has inline code only']);
    expect(validateContent({ ...lesson, summary: bad }, content, curriculum.visualizations).filter(p => p.includes('marks'))).toHaveLength(1);
    expect(check({ examples: first(content.examples, () => ({ code: { Python: '# **說明**\nprint(f(**a), x**2)' }, output: '**完成**' })) })).toEqual([]);
  });

  it('no lesson has any', () => {
    for (const l of lessons) { const c = curriculum.contents[l.lessonId]; if (c) expect(unsetMarkup([l.title, l.summary, l.learningObjectives, l.concepts, c]), l.lessonId).toEqual([]); }
  });
});
