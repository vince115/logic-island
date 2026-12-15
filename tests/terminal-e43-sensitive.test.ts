import { describe, expect, it } from 'vitest';
import { unbox } from './support/terraform-fixture';
import { APPLY, FILES, INIT, KEYPAIR, put, ROOT, stateOf, summary, textOf, tfs } from './support/terraform-state-fixture';

/*
 * Engine stage E43a (docs/curriculum/CLD0_E43_STATE.md §3): sensitive — what plan, apply, show and output hide, and what the
 * state, its backup, state pull and output -json still say in plain text. Texts: hashicorp/terraform v1.17.3.
 */
const SECRET = 'FAKE-db-password-for-class';
const VARIABLE = (sensitive = true) => `variable "db_password" {\n  type = string\n${sensitive ? '  sensitive = true\n' : ''}}\n`;
const VM = `resource "egret_vm" "web" {
  name      = "web-1"
  image     = "ubuntu-24.04"
  type      = "std-2"
  user_data = "#!/bin/bash\\necho \${var.db_password} > /root/db\\n"
}
`;
const OUTPUT = (sensitive = true) => `output "db_password" {\n  value = var.db_password\n${sensitive ? '  sensitive = true\n' : ''}}\n`;
const lab = (o: { variable?: boolean; output?: boolean } = {}) => ({ 'dev/main.tf': `${ROOT}\n${VM}`, 'dev/variables.tf': VARIABLE(o.variable), 'dev/outputs.tf': OUTPUT(o.output), 'dev/terraform.tfvars': `db_password = "${SECRET}"\n` });
const up = tfs(lab(), INIT, APPLY);

describe('what sensitive hides', () => {
  it('in a plan and an apply: every value made from it, whole', () => {
    const plan = tfs(lab(), INIT, 'terraform plan').last;
    expect(plan.out).toContain('      + user_data  = (sensitive value)');
    expect(plan.out).toContain('  + db_password = (sensitive value)');
    expect(up.last.out.slice(-4)).toEqual(['', 'Outputs:', '', 'db_password = <sensitive>']);
    expect([plan, up.last].flatMap(l => [...l.out, ...l.err]).join('\n')).not.toContain(SECRET);
  });
  it('in show and output; naming the output, -raw and -json print it', () => {
    const s = tfs(up.state, 'terraform show', 'terraform output', 'terraform output db_password', 'terraform output -raw db_password', 'terraform output -json');
    expect(s.log[0].out).toContain('    user_data  = (sensitive value)');
    expect(s.log[0].out.at(-1)).toBe('db_password = (sensitive value)');
    expect(s.log[1].out).toEqual(['db_password = <sensitive>']);
    expect(s.log[2].out).toEqual([`"${SECRET}"`]);
    expect(s.log[3].out).toEqual([SECRET]);
    expect(JSON.parse(s.log[4].out.join('\n'))).toEqual({ db_password: { sensitive: true, type: 'string', value: SECRET } });
  });
  it('through local values, templates, functions, resources and modules', () => {
    const files = {
      ...FILES, 'dev/variables.tf': VARIABLE(), 'dev/terraform.tfvars': `db_password = "${SECRET}"\n`,
      'dev/main.tf': `${ROOT}\n${KEYPAIR}\nlocals {\n  tag = upper("\${var.db_password}")\n}\n\nmodule "web" {\n  source = "../modules/web"\n  env    = local.tag\n  key    = egret_keypair.me.name\n}\n\nresource "egret_vm" "copy" {\n  name  = module.web.name\n  image = "ubuntu-24.04"\n  type  = "std-2"\n}\n`,
      'modules/web/more.tf': 'output "name" {\n  value = egret_vm.main.name\n}\n',
    };
    const { out } = tfs(files, INIT, 'terraform plan').last;
    expect(out.filter(l => l.includes('(sensitive value)')).map(l => l.trim())).toEqual(['+ name       = (sensitive value)', '+ name       = (sensitive value)', '+ tags       = (sensitive value)']);
    expect(out.join('\n')).not.toContain(SECRET.toUpperCase());
  });
  it('a module\'s output that says so is sensitive outside, whatever it is made from', () => {
    const files = { ...FILES, 'modules/web/outputs.tf': 'output "site_ip" {\n  value = egret_static_ip.main.address\n  sensitive = true\n}\n' };
    expect(unbox(tfs(files, INIT, 'terraform validate').last.err)[0]).toBe('Error: Output refers to sensitive values');
    expect(tfs({ ...files, 'dev/outputs.tf': 'output "ip" {\n  value = module.web.site_ip\n  sensitive = true\n}\n' }, INIT, APPLY).last.out.at(-1)).toBe('ip = <sensitive>');
  });
  it('a root output made from it must say so too', () => {
    const s = tfs(lab({ output: false }), INIT, 'terraform validate', 'terraform plan');
    for (const l of s.log.slice(1)) {
      expect(l.status).toBe(1);
      expect(unbox(l.err)).toEqual([
        'Error: Output refers to sensitive values', '', '  on outputs.tf line 1:', '   1: output "db_password" {', '',
        'To reduce the risk of accidentally exporting sensitive data that was', 'intended to be only internal, Terraform requires that any root module', 'output containing sensitive data be explicitly marked as sensitive, to', 'confirm your intent.', '',
        'If you do intend to export this data, annotate the output value as', 'sensitive by adding the following argument:', '    sensitive = true',
      ]);
    }
  });
  it('an attribute that the state marks makes an output sensitive as well', () => {
    const s = tfs(put(up.state, 'dev/outputs.tf', `${OUTPUT()}\noutput "script" {\n  value = egret_vm.web.user_data\n}\n`), 'terraform plan');
    expect(unbox(s.last.err)[0]).toBe('Error: Output refers to sensitive values');
  });
  it('a broken rule does not show the value', () => {
    const rule = VARIABLE().replace('sensitive = true\n', 'sensitive = true\n\n  validation {\n    condition     = length(var.db_password) > 40\n    error_message = "密碼太短。"\n  }\n');
    const s = tfs({ ...lab(), 'dev/variables.tf': rule }, INIT, 'terraform plan');
    expect(unbox(s.last.err)).toContain('密碼太短。');
    expect(s.last.err.join('\n')).not.toMatch(/FAKE|var\.db_password is/);
  });
});

describe('what sensitive does not hide', () => {
  it('the state, its backup, state pull and the saved plan have the plain text, with a mark', () => {
    const state = stateOf(up.state);
    expect(state.outputs).toEqual({ db_password: { value: SECRET, type: 'string', sensitive: true } });
    expect(state.resources[0].instances[0]).toMatchObject({ attributes: { user_data: `#!/bin/bash\necho ${SECRET} > /root/db\n` }, sensitive_attributes: [[{ type: 'get_attr', value: 'user_data' }]] });
    const s = tfs(up.state, 'terraform state pull', 'terraform destroy -auto-approve', 'cat terraform.tfstate.backup', 'terraform plan -out=p', 'cat p');
    for (const i of [0, 2, 4]) expect(s.log[i].out.join('\n')).toContain(SECRET);
    expect(s.log[1].out.join('\n')).not.toContain(SECRET);
  });
  it('a replacement still hides both values', () => {
    const s = tfs(up.state, 'terraform plan -var db_password=FAKE-second');
    expect(s.last.out).toContain('      ~ user_data  = (sensitive value) # forces replacement');
    expect(s.last.out).toContain('  ~ db_password = (sensitive value)');
    expect(s.last.out.join('\n')).not.toContain('FAKE');
  });
});

describe('marking a value after the first apply', () => {
  const open = tfs(lab({ variable: false, output: false }), INIT, APPLY);
  it('the first state says nothing about it; the plan warns and changes only the mark', () => {
    expect(open.last.out.at(-1)).toBe(`db_password = "${SECRET}"`);
    const s = tfs(put(put(open.state, 'dev/variables.tf', VARIABLE()), 'dev/outputs.tf', OUTPUT()), 'terraform plan', APPLY, 'terraform plan');
    const at = s.log[0].out.indexOf('  ~ resource "egret_vm" "web" {');
    expect(s.log[0].out.slice(at, at + 8)).toEqual([
      '  ~ resource "egret_vm" "web" {', '        id         = "vm-0001"', '        name       = "web-1"', '      # Warning: this attribute value will be marked as sensitive and will not',
      '      # display in UI output after applying this change. The value is unchanged.', '      ~ user_data  = (sensitive value)', '        # (7 unchanged attributes hidden)', '    }',
    ]);
    expect(summary(s.log[0].out)).toBe('Plan: 0 to add, 1 to change, 0 to destroy.');
    expect(s.log[0].out).not.toContain('Changes to Outputs:'); // the plan knows only that the output is or was sensitive, not that this changed
    expect(s.log[1].out).toContain('egret_vm.web: Modifications complete after 0s [id=vm-0001]');
    expect(summary(s.log[2].out)).toBe('No changes. Your infrastructure matches the configuration.');
    expect(s.state.cloud!.vms.map(v => v.id)).toEqual(['vm-0001']);
    expect(textOf(s.state, 'dev/terraform.tfstate.backup')).toContain(SECRET);
  });
  it('taking the mark off warns as well', () => {
    const s = tfs(put(put(up.state, 'dev/variables.tf', VARIABLE(false)), 'dev/outputs.tf', OUTPUT(false)), 'terraform plan');
    expect(s.last.out.join('\n')).toContain('      # Warning: this attribute value will no longer be marked as sensitive\n      # after applying this change. The value is unchanged.\n      ~ user_data  = (sensitive value)');
  });
});

describe('the argument itself', () => {
  it('takes only true and false', () => {
    const first = (value: string) => unbox(tfs({ ...lab(), 'dev/variables.tf': VARIABLE().replace('= true', `= ${value}`) }, INIT).last.err);
    expect(first('"yes"')[0]).toBe('Error: Unsuitable value type');
    expect(first('var.x')[0]).toBe('Error: Variables not allowed');
    expect(tfs({ ...lab({ output: false }), 'dev/variables.tf': VARIABLE().replace('= true', '= false') }, INIT, 'terraform validate').last.status).toBe(0);
  });
  it('a value of the wrong type is not repeated in the error', () => {
    const s = tfs({ ...lab(), 'dev/variables.tf': VARIABLE().replace('string', 'number') }, INIT, 'terraform plan');
    expect(unbox(s.last.err).join(' ')).toContain('The given value is not suitable for var.db_password, which is sensitive: a number is required. Invalid value defined at terraform.tfvars:1,15-43.');
    expect(unbox(s.last.err)).toContain('  on variables.tf line 1:');
    expect(s.last.err.join('\n')).not.toContain(SECRET);
  });
});
