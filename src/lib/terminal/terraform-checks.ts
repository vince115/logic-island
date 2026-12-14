import { can, groupsOf, resolvePath, type FsState } from './fs';
import { isList, isMap, isUnknown, refsOf, same, type Value } from './hcl-eval';
import { HclFault, type Diag } from './hcl-lex';
import type { Attr } from './hcl-parse';
import { isConfigFile, loadConfig, type Config } from './tf-config';
import { isEmpty, type Action } from './tf-plan';
import { RESOURCES } from './tf-provider';
import { readState } from './tf-state';
import { Stop, Workspace } from './tf-workspace';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md §6): the checks of a folder with .tf files.
 *   tf-plan      terraform plan with the learner's last files (and a .tfvars file) wants exactly these changes; none named:
 *                nothing is left to do. Values typed with -var or TF_VAR_ do not count: they are in no file. planned: what
 *                the plan would make of one resource (the values of an environment that nobody applies here);
 *   tf-resource  the state has (or has not) a resource, with these attributes;
 *   tf-config    an argument refers to something (directly or through a local value) instead of repeating its value.
 */
type Wanted = string | number | boolean | Readonly<Record<string, string>>;
type Attributes = Readonly<Record<string, Wanted>>;
export type TerraformCheck =
  | { kind: 'tf-plan'; dir: string; varFile?: string; add?: number; change?: number; replace?: number; destroy?: number; planned?: { address: string; attributes: Attributes } }
  | { kind: 'tf-resource'; dir: string; address: string; absent?: true; attributes?: Attributes }
  | { kind: 'tf-config'; dir: string; address: string; argument: string; uses: string };

const COUNTS = ['add', 'change', 'replace', 'destroy'] as const;
const WORD = { create: '新增', update: '修改', replace: '重建', delete: '刪除', noop: '' } as const satisfies Record<Action, string>;
const TFVARS = /^[\w.-]+\.tfvars$/, REFERENCE = /^(?:var|local|egret_[a-z_]+)\.[A-Za-z_][\w-]*(?:\.[a-z_]+)*$/;
const specOf = (address: string) => { const m = /^(egret_[a-z_]+)\.[A-Za-z_][\w-]*$/.exec(address); return m && Object.hasOwn(RESOURCES, m[1]) ? { type: m[1], spec: RESOURCES[m[1]] } : undefined; };
const isText = (v: unknown) => typeof v === 'string' && v.length <= 200;

export function terraformCheckProblems(c: TerraformCheck, terraform: boolean): string | null {
  const a = `a ${c.kind} check`;
  if (!terraform) return `${a} needs a terraform machine (engine stage E42)`;
  if (typeof c.dir !== 'string' || !c.dir.startsWith('/') || c.dir.length > 200 || c.dir.split('/').includes('..')) return `${a} needs dir: the absolute path of the folder with the .tf files`;
  const good = (v: unknown) => isText(v) || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every(isText));
  const wrong = (of: NonNullable<ReturnType<typeof specOf>>, attributes: Attributes = {}) =>
    Object.entries(attributes).every(([k, v]) => Object.hasOwn(of.spec.attributes, k) && good(v)) ? null : `${a}'s attributes are attributes of ${of.type} with a text, a number, true, false or a map of texts`;
  switch (c.kind) {
    case 'tf-plan': {
      if (c.varFile !== undefined && !TFVARS.test(c.varFile)) return `${a}'s varFile is a .tfvars file of the folder`;
      if (!COUNTS.every(k => c[k] === undefined || (Number.isInteger(c[k]) && c[k]! >= 0))) return `${a}'s add, change, replace and destroy are whole numbers`;
      const of = c.planned && specOf(c.planned.address);
      return !c.planned ? null : of ? wrong(of, c.planned.attributes) : `${a}'s planned needs the address of a resource, like egret_vm.web`;
    }
    case 'tf-resource': {
      const of = specOf(c.address);
      if (!of) return `${a} needs the address of a resource, like egret_vm.web`;
      if (c.absent && c.attributes !== undefined) return `${a} with absent checks nothing else`;
      return wrong(of, c.attributes);
    }
    case 'tf-config': {
      const of = specOf(c.address), output = /^output\.[A-Za-z_][\w-]*$/.test(c.address);
      if (!of && !output) return `${a} needs the address of a resource or an output, like egret_vm.web or output.ip`;
      if (of ? !Object.hasOwn(of.spec.attributes, c.argument) || of.spec.attributes[c.argument].use === 'computed' : c.argument !== 'value') return `${a} needs an argument of the resource (value for an output)`;
      return REFERENCE.test(c.uses) ? null : `${a}'s uses is a reference, like var.type, local.name or egret_keypair.me.name`;
    }
  }
}

const planCommand = (c: { varFile?: string }) => `terraform plan${c.varFile ? ` -var-file=${c.varFile}` : ''}`;
const shown = (v: Value | undefined): string => v === undefined || v === null ? '沒有值' : JSON.stringify(v);
const listed = (attributes: Attributes = {}) =>
  Object.entries(attributes).map(([k, v]) => typeof v === 'object' ? `${k} 有 ${Object.entries(v).map(([n, x]) => `${n} = ${JSON.stringify(x)}`).join('、')}` : `${k} 是 ${JSON.stringify(v)}`).join('、');
/** The first attribute that is not the wanted one, as 「type 是 "std-2"」 (null: they all are). */
function differs(attrs: Readonly<Record<string, Value>>, attributes: Attributes = {}): string | null {
  for (const [k, want] of Object.entries(attributes)) {
    const got = attrs[k] ?? null;
    if (isUnknown(got)) return `${k} 要套用之後才知道`;
    if (typeof want !== 'object') { if (!same(got, want)) return `${k} 是 ${shown(got)}`; continue; }
    for (const [n, x] of Object.entries(want)) {
      const has = isMap(got) && !isList(got) && Object.hasOwn(got, n) ? got[n] : undefined;
      if (has !== x) return has === undefined ? `${k} 沒有 ${n}` : `${k} 的 ${n} 是 ${shown(has)}`;
    }
  }
  return null;
}
export function describeTerraformCheck(c: TerraformCheck): string {
  switch (c.kind) {
    case 'tf-plan': return `在 ${c.dir} 執行 ${planCommand(c)}，應該${COUNTS.some(k => c[k]) ? `是新增 ${c.add ?? 0}、修改 ${c.change ?? 0}、重建 ${c.replace ?? 0}、刪除 ${c.destroy ?? 0}` : '沒有變更'}${c.planned ? `，${c.planned.address} 的 ${listed(c.planned.attributes)}` : ''}`;
    case 'tf-resource': return `${c.dir} 的 state 應該${c.absent ? '沒有' : '有'} ${c.address}${listed(c.attributes) && `（${listed(c.attributes)}）`}`;
    case 'tf-config': return `${c.dir} 的設定裡，${c.address} 的 ${c.argument} 應該用 ${c.uses}，不是把值寫死`;
  }
}

const where = (d: Diag) => `${d.summary}${d.at ? `（${d.at.file} 第 ${d.at.line} 行）` : ''}`;
/** A file as the learner reads it (the folder's own files; links are not followed). */
function reader(s: FsState, name: string): { text: string } | { error: string } {
  const node = s.nodes.get(resolvePath(s, name));
  return !node ? { error: 'ENOENT' } : node.kind === 'dir' ? { error: 'EISDIR' } : !can(node, s.user, 'r', groupsOf(s)) ? { error: 'EACCES' } : { text: node.content ?? '' };
}

export function terraformCheckFailure(c: TerraformCheck, end: FsState): string | null {
  if (end.nodes.get(c.dir)?.kind !== 'dir') return `沒有 ${c.dir} 這個資料夾`;
  const s: FsState = { ...end, cwd: c.dir }, read = (name: string) => reader(s, name);
  switch (c.kind) {
    case 'tf-plan': {
      let plan;
      try { plan = new Workspace(s, { env: {}, vars: c.varFile ? [{ kind: 'file', name: c.varFile }] : [], read: reader, warn: () => {} }).plan(false).plan; } catch (e) {
        if (!(e instanceof Stop) && !(e instanceof HclFault)) throw e;
        return `${planCommand(c)} 失敗：${where(e instanceof Stop ? e.diags.find(d => d.severity === 'error')! : e.diag)}`;
      }
      const todo = plan.changes.filter(x => x.action !== 'noop'), each = todo.map(x => `${x.address} 要${WORD[x.action]}`).join('、'), n = (a: Action) => todo.filter(x => x.action === a).length;
      const got = { add: n('create'), change: n('update'), replace: n('replace'), destroy: n('delete') };
      if (!COUNTS.some(k => c[k])) { if (!isEmpty(plan)) return each ? `${planCommand(c)} 還有變更：${each}` : `輸出值還沒有套用：${plan.outputs.map(o => o.name).join('、')}`; }
      else if (!COUNTS.every(k => got[k] === (c[k] ?? 0))) return `計畫是新增 ${got.add}、修改 ${got.change}、重建 ${got.replace}、刪除 ${got.destroy}${each ? `（${each}）` : ''}`;
      if (!c.planned) return null;
      const after = plan.changes.find(x => x.address === c.planned!.address)?.after, no = after && differs(after, c.planned.attributes);
      return !after ? `計畫裡沒有 ${c.planned.address}` : no ? `計畫裡 ${c.planned.address} 的 ${no}` : null;
    }
    case 'tf-resource': {
      const r = readState(read);
      if ('error' in r) return 'state 檔案壞了，讀不出來';
      if (!r.state) return c.absent ? null : '還沒有 state（沒有執行過 terraform apply）';
      const of = r.state.resources.find(x => x.address === c.address);
      if (c.absent) return of ? 'state 裡還有它' : null;
      if (!of) return 'state 裡沒有它';
      const no = differs(of.attrs, c.attributes);
      return no && `它的 ${no}`;
    }
    case 'tf-config': {
      const files = new Map([...end.nodes.keys()].filter(p => p.startsWith(`${c.dir}/`) && isConfigFile(p) && !p.slice(c.dir.length + 1).includes('/')).sort().map(p => { const r = read(p); return [p.slice(c.dir.length + 1), 'text' in r ? r.text : ''] as const; }));
      const { config, diags } = loadConfig(files), bad = diags.find(d => d.severity === 'error');
      if (bad) return `設定檔有錯誤：${where(bad)}`;
      const output = c.address.startsWith('output.') ? config.outputs.get(c.address.slice(7)) : undefined, of = config.resources.get(c.address);
      if (!output && !of) return `設定裡沒有 ${c.address}`;
      const expr = output ? output.value : of!.attrs.find(a => a.name === c.argument)?.expr;
      if (!expr) return `它沒有寫 ${c.argument}`;
      return uses(config, { name: c.argument, expr, at: expr.at }, c.uses.split('.')) ? null : `它的 ${c.argument} 沒有用到 ${c.uses}`;
    }
  }
}
function uses(c: Config, a: Attr, path: readonly string[], seen = new Set<string>()): boolean {
  return refsOf(a.expr).some(r => {
    if (path.every((p, i) => r.path[i] === p)) return true;
    const local = r.path[0] === 'local' && !seen.has(r.path[1]) ? c.locals.get(r.path[1]) : undefined;
    return !!local && uses(c, local, path, seen.add(r.path[1]));
  });
}
