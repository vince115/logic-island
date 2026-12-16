import { baseName, childrenOf, resolvePath, type FsState } from './fs';
import type { Diag } from './hcl-lex';
import { attr, isConfigFile, loadConfig, type Config, type ModuleCall } from './tf-config';
import { configsOf } from './tf-graph';
import { PROVIDER_SOURCE } from './tf-provider';
import type { Reader } from './tf-state';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md §3): local modules — the manifest that terraform init writes, the
 * configuration of a called folder, and what the modules together want from the provider. Like Terraform, a local module
 * is read where it is, so a change in it needs no new init; a new call or another source does.
 */
export const MODULES_FILE = '.terraform/modules/modules.json';
interface Installed { Key: string; Source: string; Dir: string }
const callsOf = (c: Config) => [...c.modules?.values() ?? []].sort((a, b) => a.name < b.name ? -1 : 1);

/** A relative path without the detours (./web → web, ../a/../b → ../b). */
export function cleaned(path: string): string {
  const out: string[] = [];
  for (const p of path.split('/')) if (p === '..' && out.length && out.at(-1) !== '..') out.pop(); else if (p && p !== '.') out.push(p);
  return out.join('/') || '.';
}
/** What init writes about the modules; for lessons whose folder was set up before, too. */
export const manifest = (calls: readonly Pick<ModuleCall, 'name' | 'source'>[]) => JSON.stringify({ Modules: [{ Key: '', Source: '', Dir: '.' }, ...calls.map((m): Installed => ({ Key: m.name, Source: m.source, Dir: cleaned(m.source) }))] });
function installed(read: Reader): Map<string, Installed> {
  const r = read(MODULES_FILE);
  try { return new Map('text' in r ? (JSON.parse(r.text).Modules as Installed[]).map(m => [m.Key, m]) : []); } catch { return new Map(); }
}

/** Reads the folder of a module into its call; the problems are those of its files. */
function readModule(s: FsState, read: Reader, parent: Config, call: ModuleCall, dir: string): Diag[] {
  const path = resolvePath(s, dir), files = new Map<string, string>();
  for (const n of childrenOf(s.nodes, path).filter(p => s.nodes.get(p)!.kind !== 'dir').map(baseName).filter(isConfigFile).sort()) {
    const r = read(`${dir}/${n}`);
    if ('error' in r) return [{ severity: 'error', summary: 'Failed to read file', detail: `The file "${dir}/${n}" could not be read.` }];
    files.set(`${dir}/${n}`, r.text);
  }
  const { config, diags } = loadConfig(files, { modules: true, networks: parent.networks, within: { parent, call, dir } });
  call.child = config;
  return diags;
}
/** Reads the modules that init has installed. */
export function openModules(s: FsState, read: Reader, c: Config): Diag[] {
  const have = installed(read);
  return callsOf(c).flatMap((call): Diag[] => {
    const m = have.get(call.name), again = 'Run "terraform init" to install all modules required by this configuration.';
    const missing = (why: string): Diag[] => [{ severity: 'error', summary: 'Module not installed', detail: `${why} ${again}`, at: call.block.at }];
    if (!m) return missing('This module is not yet installed.');
    if (s.nodes.get(resolvePath(s, m.Dir))?.kind !== 'dir') return missing(`This module's local cache directory ${m.Dir} could not be read.`);
    if (m.Source !== call.source) return [{ severity: 'error', summary: 'Module source has changed', detail: `The source address was changed since this module was installed. ${again}`, at: attr(call.block, 'source')!.expr.at }];
    return readModule(s, read, c, call, m.Dir);
  });
}
/** What terraform init does for the modules: the lines it prints, the manifest it writes, and what is wrong. */
export function installModules(s: FsState, read: Reader, c: Config, upgrade: boolean, out: (line: string) => void): { files: [string, string][]; diags: Diag[] } {
  const calls = callsOf(c), have = installed(read), text = manifest(calls), old = read(MODULES_FILE), diags: Diag[] = [];
  if (calls.length) out(upgrade ? 'Upgrading modules...' : 'Initializing modules...');
  for (const call of calls) {
    const dir = cleaned(call.source), steps = dir.split('/').map((_, i, all) => all.slice(0, i + 1).join('/')), gone = steps.find(p => s.nodes.get(resolvePath(s, p))?.kind !== 'dir');
    if (gone) {
      diags.push(...[`Unable to evaluate directory symlink: lstat ${gone}: no such file or directory`, `The directory  could not be read for module "${call.name}" at ${call.block.at.file}:${call.block.at.line}.`].map((detail): Diag => ({ severity: 'error', summary: 'Unreadable module directory', detail })));
      continue;
    }
    if (upgrade || have.get(call.name)?.Source !== call.source) out(`- ${call.name} in ${dir}`);
    diags.push(...readModule(s, read, c, call, dir));
  }
  return { files: (calls.length || 'text' in old) && !('text' in old && old.text === text) ? [[MODULES_FILE, text]] : [], diags };
}

/** A configuration and its modules as one, for the source lines of an error. */
export const sourcesOf = (c: Config): Pick<Config, 'files' | 'bodies'> => ({ files: new Map(configsOf(c).flatMap(x => [...x.files])), bodies: new Map(configsOf(c).flatMap(x => [...x.bodies])) });

/* ---- the provider that all of them use ---- */

const PRIORITY = ['>', '>=', '=', '~>', '<=', '<', '!='];
/** Version constraints from several modules as Terraform writes them: each once, by version and then by operator (getproviders/providerreqs/version.go). */
function together(constraints: readonly string[]): string | undefined {
  if (constraints.length < 2) return constraints[0];
  const parts = constraints.flatMap(c => c.split(',')).map(x => x.trim()).filter(Boolean).map(x => /^(=|!=|>=|<=|~>|>|<)?\s*(\d+(?:\.\d+){0,2})$/.exec(x));
  if (parts.some(m => !m)) return constraints.join(', ');
  const all = parts.map(m => { const op = m![1] ?? '=', v = m![2].split('.').map(Number), full = [v[0], v[1] ?? 0, v[2] ?? 0]; return { op, full, minor: op === '~>' && v.length < 3, text: `${op === '=' ? '' : `${op} `}${(op === '~>' && v.length < 3 ? full.slice(0, 2) : full).join('.')}` }; });
  all.sort((a, b) => a.full[0] - b.full[0] || a.full[1] - b.full[1] || a.full[2] - b.full[2] || PRIORITY.indexOf(a.op) - PRIORITY.indexOf(b.op) || Number(a.minor) - Number(b.minor));
  return [...new Set(all.map(x => x.text))].join(', ');
}
/** Where the configurations that use the provider get it from (undefined: none uses one); silent: the one that does not say. */
export function providerOf(root: Config): { source: string; constraint?: string; silent?: Config } | undefined {
  const users = configsOf(root).filter(c => c.resources.size || c.region || c.provider), silent = users.find(c => !c.provider);
  if (!users.length) return undefined;
  if (silent) return { source: 'hashicorp/egret', silent };
  const named = users.flatMap(c => c.provider ? [c.provider] : []), constraint = together([...new Set(named.flatMap(p => p.constraint ? [p.constraint] : []))]);
  return { source: named.find(p => p.source !== PROVIDER_SOURCE)?.source ?? PROVIDER_SOURCE, ...constraint ? { constraint } : {} };
}
