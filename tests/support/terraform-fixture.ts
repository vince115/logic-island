import type { TerminalMachine } from '@/lib/terminal/lesson';
import { TERRAFORM_PROFILE } from '@/lib/terminal/shell';
import type { FsState } from '@/lib/terminal/fs';
import { cloudLab, NGINX_INIT, session } from './cloud-fixture';

/*
 * Engine stage E42 (docs/curriculum/CLD0_E42_TERRAFORM.md): the E41 laptop and 白鷺雲 account with a folder ~/infra that
 * holds a small configuration (a key pair, a VM and, in some tests, a static IP), and a session helper.
 */
export const PROVIDER = `terraform {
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
export const VM = `resource "egret_vm" "web" {
  name      = "web-1"
  image     = "ubuntu-24.04"
  type      = var.type
  key       = egret_keypair.me.name
  user_data = file("init.sh")
  tags = {
    env = var.env
  }
}
`;
export const STATIC_IP = `resource "egret_static_ip" "web" {
  vm = egret_vm.web.id
}
`;
export const VARIABLES = `variable "type" {
  type        = string
  default     = "std-2"
  description = "虛擬機的機型"
}

variable "env" {
  type    = string
  default = "dev"
}
`;
export const OUTPUTS = `output "ip" {
  value       = egret_vm.web.public_ip
  description = "網站的公有 IP"
}
`;
export const FILES: Readonly<Record<string, string>> = { 'main.tf': `${PROVIDER}\n${KEYPAIR}\n${VM}`, 'variables.tf': VARIABLES, 'outputs.tf': OUTPUTS, 'init.sh': NGINX_INIT };

const DIR = '/home/mei/infra';
/** The laptop with these files in ~/infra (the session starts there). */
export const tfLab = (files: Readonly<Record<string, string>> = FILES, cloud: TerminalMachine['cloud'] = cloudLab.cloud): TerminalMachine => ({
  ...cloudLab, id: 'cld-42', profile: 'terraform', cwd: DIR, cloud,
  files: [...cloudLab.files!, { path: DIR, kind: 'dir', mode: 0o755, owner: 'mei' }, ...Object.entries(files).map(([name, content]) => ({ path: `${DIR}/${name}`, kind: 'file' as const, mode: 0o644, owner: 'mei', content }))],
});
/** Runs commands in ~/infra of the default lab, of other files, or from a state. */
export const tf = (from: Readonly<Record<string, string>> | TerminalMachine | FsState, ...commands: string[]) =>
  session('nodes' in from || 'files' in from ? from as FsState | TerminalMachine : tfLab(from as Readonly<Record<string, string>>), TERRAFORM_PROFILE, ...commands);
export const APPLY = 'terraform apply -auto-approve';
/** A state with one more or changed file of ~/infra. */
export function edit(state: FsState, name: string, content: string): FsState {
  const nodes = new Map(state.nodes), path = `${DIR}/${name}`, old = nodes.get(path);
  nodes.set(path, { kind: 'file', mode: 0o644, owner: 'mei', ...old, content });
  return { ...state, nodes };
}
/** The lines of a diagnostic box without its frame. */
export const unbox = (err: readonly string[]) => err.filter(l => l.startsWith('│')).map(l => l.slice(2).trimEnd());
