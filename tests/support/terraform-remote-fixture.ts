import type { TerminalCloud } from '@/lib/terminal/egret-lesson';
import type { FsState } from '@/lib/terminal/fs';
import type { TerminalMachine } from '@/lib/terminal/lesson';
import { cloudLab } from './cloud-fixture';
import { FILES, stateLab } from './terraform-state-fixture';

/*
 * Engine stage E43b (docs/curriculum/CLD0_E43_STATE.md §4): the E43 folders with a backend "http" block, and an account
 * whose state server needs a user name and a password (an obviously made-up one).
 */
export const HOST = 'https://state.shirasagi.example', DEV_URL = `${HOST}/lighthouse/dev`;
export const PASSWORD = 'FAKE-state-password-for-class';
export const LOGIN = `export TF_HTTP_USERNAME=mei TF_HTTP_PASSWORD=${PASSWORD}`;
/** A terraform block with a backend (the folder's required_providers stay where they are: there may be several). */
export const http = (args: Readonly<Record<string, string>> = {}) => `terraform {\n  backend "http" {\n${Object.entries(args).map(([k, v]) => `    ${k} = ${/^(var|local)\.|^"/.test(v) ? v : JSON.stringify(v)}\n`).join('')}  }\n}\n`;
export const LOCKING = { address: DEV_URL, lock_address: `${DEV_URL}/lock`, unlock_address: `${DEV_URL}/lock` };
export const REMOTE: Readonly<Record<string, string>> = { ...FILES, 'dev/backend.tf': http(LOCKING) };

export type Server = NonNullable<TerminalCloud['states']>;
/** The lab whose account has a state server: it needs mei's password and has no states, unless server says otherwise. */
export const remoteLab = (files: Readonly<Record<string, string>> = REMOTE, server: Partial<Server> = {}, cloud: Partial<TerminalCloud> = {}): TerminalMachine =>
  stateLab(files, 'dev', { ...cloudLab.cloud!, ...cloud, states: { username: 'mei', password: PASSWORD, at: [], ...server } });
/** What the server keeps at an address. */
export const keptAt = (s: FsState, address = DEV_URL) => s.cloud!.states!.at.find(x => x.address === address);
export const remoteState = (s: FsState, address = DEV_URL) => JSON.parse(keptAt(s, address)!.text!);
export const remoteIds = (s: FsState, address = DEV_URL): Record<string, string> => Object.fromEntries(remoteState(s, address).resources.map((r: { module?: string; type: string; name: string; instances: { attributes: { id: string } }[] }) =>
  [[r.module, r.type, r.name].filter(Boolean).join('.'), r.instances[0].attributes.id]));
