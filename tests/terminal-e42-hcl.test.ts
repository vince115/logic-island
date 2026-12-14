import { describe, expect, it } from 'vitest';
import { parseHcl, type Body, type Expr } from '@/lib/terminal/hcl-parse';
import { evaluate, isUnknown, refsOf, UNKNOWN, type Scope, type Value } from '@/lib/terminal/hcl-eval';
import { formatHcl } from '@/lib/terminal/hcl-fmt';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §3): the HCL subset — its syntax tree with line numbers, its
 * values (with "not known until apply"), the functions, and terraform fmt. Error summaries and details are Terraform's own
 * (hashicorp/hcl hclsyntax, hashicorp/terraform v1.17.3; the spec lists where each was read).
 */
const body = (text: string): Body => { const r = parseHcl('main.tf', text); if ('error' in r) throw new Error(`${r.error.summary}: ${r.error.detail}`); return r.body; };
const fault = (text: string) => { const r = parseHcl('main.tf', text); return 'error' in r ? { summary: r.error.summary, line: r.error.at?.line, detail: r.error.detail } : null; };
const expr = (text: string): Expr => body(`x = ${text}\n`).attrs[0].expr;
const scope = (over: Partial<Scope> = {}): Scope => ({
  ref: path => ({ value: ({ 'var.env': 'dev', 'var.size': 20, 'var.on': true, 'var.zones': ['a', 'b'], 'egret_vm.web.id': UNKNOWN } as Record<string, Value>)[path.join('.')] ?? null }),
  file: name => name === 'hello.txt' ? { text: 'hi\n' } : { error: `no file exists at "${name}"` }, ...over,
});
const value = (text: string, over?: Partial<Scope>) => { const r = evaluate(expr(text), scope(over)); return 'error' in r ? `${r.error.summary}: ${r.error.detail}` : r.value; };

describe('the syntax tree', () => {
  it('reads blocks, labels, arguments and nested blocks with their lines', () => {
    const b = body('# 註解\nresource "egret_vm" "web" {\n  name = "web"   // 名稱\n\n  type = var.type /* 機型 */\n}\n\nvariable "type" {\n  validation {\n    condition = true\n  }\n}\n');
    expect(b.blocks.map(x => [x.type, x.labels, x.at.line])).toEqual([['resource', ['egret_vm', 'web'], 2], ['variable', ['type'], 8]]);
    expect(b.blocks[0].attrs.map(a => [a.name, a.at.line])).toEqual([['name', 3], ['type', 5]]);
    expect(b.blocks[1].blocks[0]).toMatchObject({ type: 'validation', at: { line: 9, col: 3 } });
  });
  it('reads every kind of value', () => {
    expect(value('"a"')).toBe('a');
    expect(value('-1.5')).toBe(-1.5);
    expect(value('true')).toBe(true);
    expect(value('null')).toBe(null);
    expect(value('["a", 2,\n  "c",\n]')).toEqual(['a', 2, 'c']);
    expect(value('{\n  env = "dev"\n  "cost-center" = "a1"\n}')).toEqual({ env: 'dev', 'cost-center': 'a1' });
    expect(value('{ a = 1, b : 2 }')).toEqual({ a: 1, b: 2 });
    expect(value('"line\\n\\"q\\" \\\\ $${x}"')).toBe('line\n"q" \\ ${x}');
  });
  it('reads heredocs, and <<- removes the common indentation', () => {
    expect(body('x = <<EOT\n  a\n b ${var.env}\nEOT\n').attrs).toHaveLength(1);
    expect(value('<<EOT\n  a\n b ${var.env}\nEOT')).toBe('  a\n b dev\n');
    expect(value('<<-EOT\n    #!/bin/bash\n      echo ${var.env}\n\n    EOT')).toBe('#!/bin/bash\n  echo dev\n\n');
  });
  it('names the line of a syntax error, with HCL\'s own words', () => {
    expect(fault('resource "a" "b" {\n  name = "web"\n')).toMatchObject({ summary: 'Unclosed configuration block', line: 1 });
    expect(fault('resource "a" "b" {\n  name "web"\n}\n')).toMatchObject({ summary: 'Invalid block definition', line: 2 });
    expect(fault('resource "a" "b" {\n  name = \n}\n')).toMatchObject({ summary: 'Invalid expression', line: 2 });
    expect(fault('resource "a" "b" {\n  name = "web\n}\n')).toMatchObject({ summary: 'Invalid multi-line string', line: 2 });
    expect(fault('x = ["a" "b"]\n')).toMatchObject({ summary: 'Missing item separator', line: 1 });
    expect(fault('x = 1 y = 2\n')).toMatchObject({ summary: 'Missing newline after argument', line: 1 });
    expect(fault('x = 1\nx = 2\n')).toMatchObject({ summary: 'Attribute redefined', line: 2 });
    expect(fault('x = <<EOT\n  a\nEOT\ny = [1 2]\n')).toMatchObject({ summary: 'Missing item separator', line: 4 });
    expect(refsOf(expr('<<-EOT\n    a\n    ${var.env}\n  EOT'))[0].at).toMatchObject({ line: 3, col: 7 });
    expect(fault('= 3\n')).toMatchObject({ summary: 'Argument or block definition required', line: 1 });
  });
  it('says which syntax the simulation does not have, and where', () => {
    expect(fault('x = 1 + 2\n')).toEqual({ summary: '模擬環境不支援算術運算（+、-、*、/、%）', line: 1, detail: undefined });
    expect(fault('x = [for z in var.zones : z]\n')).toMatchObject({ summary: '模擬環境不支援 for 運算式', line: 1 });
    expect(fault('x = "%{ if var.on }a%{ endif }"\n')).toMatchObject({ summary: '模擬環境不支援 %{ … } 樣板指令', line: 1 });
    expect(fault('x = egret_vm.web[*].id\n')).toMatchObject({ summary: '模擬環境不支援 [*] 與 .* 展開', line: 1 });
  });
});

describe('values', () => {
  it('fills in templates and converts numbers and booleans', () => {
    expect(value('"web-${var.env}"')).toBe('web-dev');
    expect(value('"${var.size} GB ${var.on}"')).toBe('20 GB true');
    expect(value('"${var.size}"')).toBe(20);
    expect(value('"a ${var.zones}"')).toMatch(/^Invalid template interpolation value: /);
  });
  it('compares, combines and chooses', () => {
    expect(value('var.env == "dev" || var.env == "prod"')).toBe(true);
    expect(value('!(var.size >= 20 && var.size < 30)')).toBe(false);
    expect(value('var.env != "dev" ? "std-4" : "std-2"')).toBe('std-2');
    expect(value('var.size ? 1 : 2')).toMatch(/^Incorrect condition type: /);
    expect(value('var.env > 3')).toMatch(/^Invalid operand: /);
  });
  it('reads an item or a key', () => {
    expect(value('var.zones[1]')).toBe('b');
    expect(value('var.zones[5]')).toMatch(/^Invalid index: /);
    expect(value('{ a = { b = 3 } }["a"].b')).toBe(3);
  });
  it('has file, upper, lower, join and length, and no other function', () => {
    expect(value('upper("ab")')).toBe('AB');
    expect(value('lower("AB")')).toBe('ab');
    expect(value('join(", ", ["a", "b"])')).toBe('a, b');
    expect(value('length(var.zones)')).toBe(2);
    expect(value('length("白鷺")')).toBe(2);
    expect(value('length({ a = 1 })')).toBe(1);
    expect(value('file("hello.txt")')).toBe('hi\n');
    expect(value('file("nope.txt")')).toMatch(/^Invalid function argument: .*no file exists at "nope.txt"/);
    expect(value('contains(var.zones, "a")')).toBe('模擬環境不支援函式 contains（只有 file、join、length、lower、upper）: undefined');
    expect(value('upper()')).toMatch(/^Not enough function arguments: /);
    expect(value('upper("a", "b")')).toMatch(/^Too many function arguments: /);
  });
  it('keeps what is not known until apply unknown', () => {
    for (const x of ['egret_vm.web.id', '"${egret_vm.web.id}"', '"vm ${egret_vm.web.id}"', 'upper(egret_vm.web.id)', 'egret_vm.web.id == "a"', 'join(",", [egret_vm.web.id])']) expect(isUnknown(value(x) as Value), x).toBe(true);
    expect(value('["a", egret_vm.web.id]')).toEqual(['a', UNKNOWN]);
    expect(value('length(["a", egret_vm.web.id])')).toBe(2);
    expect(value('var.on ? "a" : egret_vm.web.id')).toBe('a');
  });
  it('lists the references of an expression with their lines', () => {
    expect(refsOf(expr('{\n  a = "${var.env}-${local.name}"\n  b = egret_vm.web.id\n  c = [upper(var.env)]\n}')).map(r => [r.path.join('.'), r.at.line])).toEqual([['var.env', 2], ['local.name', 2], ['egret_vm.web.id', 3], ['var.env', 4]]);
  });
});

describe('terraform fmt', () => {
  const ugly = 'resource   "egret_vm"   "web"{\nname="web"\n    image   = "ubuntu-24.04" # 映像\n  type = var.type   # 機型\n\n  key=egret_keypair.me.name\n  tags = {\n  env="dev"\n      owner = "mei"\n  }\n  user_data = <<-EOT\n    #!/bin/bash\n      a=b\n  EOT\n  zones=["a","b" , upper( "c" )]\n}\n';
  const neat = 'resource "egret_vm" "web" {\n  name  = "web"\n  image = "ubuntu-24.04" # 映像\n  type  = var.type       # 機型\n\n  key = egret_keypair.me.name\n  tags = {\n    env   = "dev"\n    owner = "mei"\n  }\n  user_data = <<-EOT\n    #!/bin/bash\n      a=b\n  EOT\n  zones     = ["a", "b", upper("c")]\n}\n';
  it('indents by two, aligns the equals signs of a group and leaves heredocs alone', () => {
    expect(formatHcl(ugly)).toBe(neat);
  });
  it('does not change what is already formatted, nor what it means', () => {
    expect(formatHcl(neat)).toBe(neat);
    const strip = (b: unknown): unknown => JSON.parse(JSON.stringify(b, (k, v) => k === 'at' ? undefined : v));
    expect(strip(body(formatHcl(ugly)))).toEqual(strip(body(ugly)));
  });
  it('keeps strings, comments and blank lines', () => {
    const text = '// a  b\nlocals {\n  note = "a  =  b"\n\n\n  /* 多行\n     註解 */\n  on = !var.off && var.size >= 3 ? true : false\n}\n';
    expect(formatHcl(text)).toBe(text);
  });
});
