import type { TerminalMachine } from '@/lib/terminal/lesson';
import { TF_STATE_PROFILE } from '@/lib/terminal/shell';
import type { FsState } from '@/lib/terminal/fs';
import { cloudLab, NGINX_INIT, session } from './cloud-fixture';

/*
 * Engine stage E43 (docs/curriculum/CLD0_E43_STATE.md): the E41 laptop with ~/infra — a module modules/web and the folders
 * dev and prod that use it, each with its own state — and session helpers that start in one of the folders.
 */
export const INFRA = '/home/mei/infra';
const SOURCE = `    egret = {
      source = "registry.example/shirasagi/egret"
    }
`;
export const REQUIRED = `terraform {
  required_providers {
${SOURCE}  }
}
`;
export const ROOT = `terraform {
  required_providers {
    egret = {
      source  = "registry.example/shirasagi/egret"
      version = "~> 1.4.0"
    }
  }
}

provider "egret" {
  region = "egret-north-1"
}
`;
export const KEYPAIR = `resource "egret_keypair" "me" {
  name       = "mei-laptop"
  public_key = file("~/.ssh/id_ed25519.pub")
}
`;
const call = (env: string, type: string) => `module "web" {
  source = "../modules/web"
  env    = "${env}"
  type   = "${type}"
  key    = egret_keypair.me.name
}
`;
export const MODULE: Readonly<Record<string, string>> = {
  'modules/web/main.tf': `${REQUIRED}
resource "egret_vm" "main" {
  name      = "\${var.env}-web"
  image     = "ubuntu-24.04"
  type      = var.type
  key       = var.key
  user_data = file("\${path.module}/init-web.sh")
  tags = {
    env = var.env
  }
}

resource "egret_static_ip" "main" {
  vm = egret_vm.main.id
}
`,
  'modules/web/variables.tf': `variable "env" {
  type = string
}

variable "type" {
  type    = string
  default = "std-2"
}

variable "key" {
  type = string
}
`,
  'modules/web/outputs.tf': `output "site_ip" {
  value = egret_static_ip.main.address
}
`,
  'modules/web/init-web.sh': NGINX_INIT,
};
export const DEV: Readonly<Record<string, string>> = { 'dev/main.tf': `${ROOT}\n${KEYPAIR}\n${call('dev', 'std-2')}`, 'dev/outputs.tf': 'output "ip" {\n  value = module.web.site_ip\n}\n' };
export const PROD: Readonly<Record<string, string>> = { 'prod/main.tf': `${ROOT}\n${call('prod', 'std-4').replace('egret_keypair.me.name', '"mei-laptop"')}`, 'prod/outputs.tf': DEV['dev/outputs.tf'] };
export const FILES: Readonly<Record<string, string>> = { ...MODULE, ...DEV, ...PROD };

/** The laptop with these files under ~/infra; the session starts in one of its folders. */
export function stateLab(files: Readonly<Record<string, string>> = FILES, folder = 'dev', cloud: TerminalMachine['cloud'] = cloudLab.cloud): TerminalMachine {
  const dirs = new Set([folder, ...Object.keys(files).flatMap(f => f.split('/').slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join('/')))]);
  return {
    ...cloudLab, id: 'cld-43', profile: 'tf-state', cwd: `${INFRA}/${folder}`, cloud,
    files: [...cloudLab.files!, ...[INFRA, ...[...dirs].sort().map(d => `${INFRA}/${d}`)].map(path => ({ path, kind: 'dir' as const, mode: 0o755, owner: 'mei' })),
      ...Object.entries(files).map(([name, content]) => ({ path: `${INFRA}/${name}`, kind: 'file' as const, mode: 0o644, owner: 'mei', content }))],
  };
}
/** Runs commands in ~/infra/dev of the default lab, of other files, or from a state. */
export const tfs = (from: Readonly<Record<string, string>> | TerminalMachine | FsState, ...commands: string[]) =>
  session('nodes' in from || 'files' in from ? from as FsState | TerminalMachine : stateLab(from as Readonly<Record<string, string>>), TF_STATE_PROFILE, ...commands);
export const INIT = 'terraform init', APPLY = 'terraform apply -auto-approve';
/** A state with one more or changed file of ~/infra. */
export function put(state: FsState, name: string, content: string): FsState {
  const nodes = new Map(state.nodes), path = `${INFRA}/${name}`, old = nodes.get(path);
  nodes.set(path, { kind: 'file', mode: 0o644, owner: 'mei', ...old, content });
  return { ...state, nodes };
}
export const textOf = (s: FsState, name: string) => s.nodes.get(`${INFRA}/${name}`)?.content;
export const stateOf = (s: FsState, folder = 'dev') => JSON.parse(textOf(s, `${folder}/terraform.tfstate`)!);
/** The state's resources by address, with their ids. */
export const idsOf = (s: FsState, folder = 'dev'): Record<string, string> => Object.fromEntries(stateOf(s, folder).resources.map((r: { module?: string; type: string; name: string; instances: { attributes: { id: string } }[] }) => [[r.module, r.type, r.name].filter(Boolean).join('.'), r.instances[0].attributes.id]));
export const summary = (out: readonly string[]) => out.find(l => l.startsWith('Plan: ') || l.startsWith('No changes.'));
