import { beforeAll, describe, expect, it } from 'vitest';
import { LAB_LANGUAGES, courses } from '../src/content/courses';
import { curriculum } from '../src/content/curriculum';
import { TOKEN_KINDS } from '../src/lib/highlight/kinds';
import { highlight, type HighlightLanguage } from '../src/lib/highlight/server';

/*
 * 2026-11-02 syntax highlighting: the pieces must spell every line exactly (highlighting never changes the code or its
 * line numbers, which the labs' step highlights and the traces rely on), and each language gets real colours.
 */
const programs: [string, HighlightLanguage, string][] = [
  ...courses.flatMap(c => LAB_LANGUAGES.map(l => [`lab ${c.slug} ${l}`, l, c.codeExamples[l].code] as [string, HighlightLanguage, string])),
  ...Object.entries(curriculum.contents).flatMap(([id, content]) => [
    ...content!.examples.flatMap(e => Object.entries(e.code).map(([l, code]) => [`${id} ${e.id} ${l}`, l, code] as [string, HighlightLanguage, string])),
    ...content!.exercises.flatMap(x => [x.solution, x.starter ?? {}].flatMap(code => Object.entries(code).map(([l, c]) => [`${id} ${x.id} ${l}`, l, c] as [string, HighlightLanguage, string]))),
    ...content!.quiz.flatMap(q => q.code ? [[`${id} ${q.id}`, q.code.language, q.code.text] as [string, HighlightLanguage, string]] : []),
    // Phase F.1a: SQL lessons' examples, presets, solutions, alternatives, mistakes and starters.
    ...(content!.sql ? [...content!.sql.examples.map(e => [`${id} ${e.id}`, e.sql]), ...content!.sql.presets.map(p => [`${id} preset ${p.label}`, p.sql]),
      ...content!.sql.exercises.flatMap(x => [x.solution, ...x.alternatives, ...x.mistakes.map(m => m.sql), ...(x.starter ? [x.starter] : [])].map((s, i) => [`${id} ${x.id} ${i}`, s]))]
      .map(([name, code]) => [name, 'SQL', code] as [string, HighlightLanguage, string]) : []),
  ]),
];

describe('syntax highlighting', () => {
  // T.2F: one test per language (the same programs and assertions). As one test the 1904 programs took 2.5–3.8 s of the
  // 5 s limit and timed out once while other suites loaded the machine (docs/exam-system/22 §3.2).
  // MOB-2: one test per 150 programs of a language. The C++ programs alone took 1.8 s on a quiet machine and passed
  // the 5 s limit once on the shared runner (main, 1b0705c); the set grows with every lesson, a test's limit does not.
  // The first call also loads the highlighter, which is not what any of these tests measures: it happens before them.
  const languages = [...new Set(programs.map(p => p[1]))];
  const groups = languages.flatMap(language => {
    const own = programs.filter(p => p[1] === language), out: [string, typeof programs][] = [];
    for (let i = 0; i < own.length; i += 150) out.push([`${language} programs ${i + 1}–${Math.min(i + 150, own.length)}`, own.slice(i, i + 150)]);
    return out;
  });
  beforeAll(() => { for (const language of languages) highlight('x', language); });
  it('checks every program once, whatever the grouping', () => {
    expect(groups.reduce((n, g) => n + g[1].length, 0)).toBe(programs.length);
    expect(Math.max(...groups.map(g => g[1].length))).toBeLessThanOrEqual(150);
  });
  it.each(groups)('spells every line of the %s exactly', (_, group) => {
    for (const [name, language, code] of group) {
      const lines = code.split('\n'), pieces = highlight(code, language);
      expect(pieces.length, name).toBe(lines.length);
      pieces.forEach((line, i) => expect(line.map(p => p[0]).join(''), `${name} line ${i + 1}`).toBe(lines[i]));
    }
  });

  it('colours keywords, types, functions, strings, numbers, comments and operators in each language', () => {
    const kinds = (code: string, language: HighlightLanguage) =>
      new Set(highlight(code, language).flat().filter(p => p[1]).map(p => TOKEN_KINDS[p[1]]));
    // WEB-0: HTML and CSS have no functions or operators; they have their own test below.
    const samples: Record<Exclude<HighlightLanguage, 'HTML' | 'CSS'>, string> = {
      'C++': 'int main() {\n    std::string s = "hi"; // note\n    return s.size() + 1;\n}',
      Java: 'public class Main {\n    static int f(String s) { return s.length() + 1; } // note\n    static String g() { return "hi"; }\n}',
      Python: 'def f(s):\n    return len(s) + 1  # note\nprint(f("hi"), True)',
      JavaScript: 'function f(s) {\n    return s.length + 1; // note\n}\nconsole.log(f("hi"), true);',
      TypeScript: 'interface Named { name: string }\nfunction f(s: Named): number {\n    return s.name.length + 1; // note\n}\nconsole.log(f({ name: "hi" }), true);',
      // W12 (FE-2): the frontend island's .tsx modules.
      TSX: 'interface Named { name: string }\nfunction f(s: Named): number {\n    return s.name.length + 1; // note\n}\nexport const A = () => <b className="x">{f({ name: "hi" })}</b>;',
      SQL: "SELECT name, COUNT(*) + 1 FROM students -- note\nWHERE grade >= 10 AND email = 'x'\nGROUP BY name;",
    };
    for (const [language, code] of Object.entries(samples) as [keyof typeof samples, string][]) {
      const found = kinds(code, language);
      // SQL: COUNT and the other functions are the grammar's built-ins.
      for (const kind of ['keyword', language === 'SQL' ? 'builtin' : 'function', 'string', 'number', 'comment', 'operator']) expect(found, `${language} ${kind}`).toContain(kind);
    }
    expect(kinds(samples['C++'], 'C++')).toContain('type');
    expect(kinds(samples.Python, 'Python')).toContain('builtin');
    expect(kinds(samples.Python, 'Python')).toContain('constant');
    // W12: in TSX a JSX tag is a tag (coloured as HTML's are), not a type or a function as the TypeScript grammar reads it.
    const jsx = 'const x = <button onClick={() => go(n + 1)}>{n}</button>;';
    const tags = highlight(jsx, 'TSX')[0].filter(p => p[0].includes('button'));
    expect(tags.length).toBeGreaterThan(0);
    expect(tags.every(p => TOKEN_KINDS[p[1]] === 'keyword')).toBe(true);
    expect(highlight(jsx, 'TypeScript')[0].filter(p => p[0].includes('button')).every(p => TOKEN_KINDS[p[1]] === 'keyword')).toBe(false);
    highlight(jsx, 'TSX').forEach((line, i) => expect(line.map(p => p[0]).join('')).toBe(jsx.split('\n')[i]));
    // Lower-case identifiers the SQL grammar lists as keywords (name) stay plain; upper-case keywords are coloured.
    expect(highlight('SELECT name FROM students;', 'SQL')[0]).toEqual([['SELECT ', 1], ['name ', 0], ['FROM', 1], [' students;', 0]]);
  });

  it('colours HTML tags, attribute names, values and comments, and CSS selectors, properties, numbers and comments (WEB-0)', () => {
    const kinds = (code: string, language: HighlightLanguage) => new Set(highlight(code, language).flat().filter(p => p[1]).map(p => TOKEN_KINDS[p[1]]));
    const html = '<!DOCTYPE html>\n<main class="page" id="top"> <!-- note -->\n  <a href="#top">連結</a>\n</main>';
    const css = '/* note */\nmain .page > a:hover { color: #336699; margin: 0 auto 12px; content: "x"; }';
    for (const kind of ['keyword', 'type', 'string', 'comment']) expect(kinds(html, 'HTML'), `HTML ${kind}`).toContain(kind);
    for (const kind of ['keyword', 'type', 'variable', 'string', 'number', 'comment']) expect(kinds(css, 'CSS'), `CSS ${kind}`).toContain(kind);
    for (const [code, language] of [[html, 'HTML'], [css, 'CSS']] as const)
      highlight(code, language).forEach((line, i) => expect(line.map(p => p[0]).join(''), `${language} line ${i + 1}`).toBe(code.split('\n')[i]));
    // Text between tags stays plain.
    expect(highlight('<p>while (x) {}</p>', 'HTML')[0].find(p => p[0].includes('while'))![1]).toBe(0);
  });
});
