import { checkOpsAnswer, expectedOpsAnswer } from '@/lib/ops/check';
import { cheapestPlans, downtime, judgePlan, planRestore, simulateReplication } from '@/lib/ops/sim';
import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, CLD_SHAPES, CLOUD_STAGES_BUILT, cloudFromBlueprint, kubeFromBlueprint, opsFromBlueprint } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, PREPARED_ISLAND_IDS } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { CASE_UNIT, checkCaseAnswer, referenceCaseAnswer, scenarioOf } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { checkTerminalExercise, replay } from '@/lib/terminal/lesson';
import { caseQueryValue } from '@/lib/case/query';
import { getIsland } from '@/content/world';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';

/*
 * CLD-0 (docs/curriculum/CLD0_CLOUD_CAPABILITY.md): the cloud-infrastructure island's per-lesson mapping (cloudFromBlueprint,
 * CLD_SHAPES) onto capabilities that exist (case-analysis, network-protocol, the database island's architecture-diagram,
 * the terminal) and the cloud stages (E41 cloud, E42 terraform, E43 tf-state, E44 tf-network and the restore
 * simulation's recovery time, RTO: all built), which CLOUD_STAGES_BUILT guards. CLD-1 publishes CLD01–CLD02; the island joins ISLAND_IDS after network-servers.
 */
const outline = (id: string) => cloudFromBlueprint(id, 's', 45);
const ids = Array.from({ length: 15 }, (_, i) => `CLD${String(i + 1).padStart(2, '0')}`);

describe('cloudFromBlueprint (CLD_SHAPES)', () => {
  it('maps all fifteen lessons, each row matching the blueprint activity, with a registered activity its capabilities own', () => {
    expect(Object.keys(CLD_SHAPES)).toEqual(ids);
    for (const id of ids) {
      const s = CLD_SHAPES[id];
      expect(s.blueprint, id).toBe(planning.plannedLessons.find(l => l.lessonId === id)!.activity);
      expect(LESSON_ACTIVITIES, id).toContain(s.activity);
    }
    const row = (id: string) => { const s = CLD_SHAPES[id]; return [s.activity, s.capabilities, s.stages]; };
    expect(row('CLD01')).toEqual(['case-analysis', ['case-analysis'], ['CA1', 'CA7']]);
    expect(row('CLD02')).toEqual(['case-analysis', ['case-analysis'], ['CA1', 'CA2', 'CA7']]);
    expect(row('CLD03')).toEqual(['terminal-sim', ['terminal'], ['E7', 'E8', 'E41']]);
    expect(row('CLD04')).toEqual(['packet-journey', ['network-protocol'], []]);
    expect(row('CLD07')).toEqual(['architecture-diagram', ['architecture-diagram', 'network-protocol'], []]);
    expect(row('CLD08')).toEqual(['case-analysis', ['case-analysis'], ['CA1', 'CA2']]);
    expect(row('CLD12')).toEqual(['case-analysis', ['case-analysis'], ['CA1', 'CA2', 'CA9']]);
    expect(row('CLD13')).toEqual(['kpi-dashboard', ['case-analysis'], ['CA1', 'CA7', 'CA8', 'CA9']]);
    expect(row('CLD14')).toEqual(['architecture-diagram', ['architecture-diagram'], ['RTO']]);
    expect(row('CLD15')).toEqual(['challenge-stages', ['terminal', 'architecture-diagram', 'visualization'], ['E41', 'E42', 'E43', 'E44', 'RTO']]);
    // Every case-analysis stage a row names is built (CA5 is not; CA6 and CA10 are not used).
    for (const id of ids) for (const st of CLD_SHAPES[id].stages.filter(x => x.startsWith('CA'))) expect(CASE_STAGES_BUILT, `${id} ${st}`).toContain(st);
  });
  it('builds the blueprint outline: slug, title, objectives, concepts and prerequisites are the blueprint\'s', () => {
    for (const id of ['CLD01', 'CLD02', 'CLD04', 'CLD05']) {
      const b = planning.plannedLessons.find(l => l.lessonId === id)!;
      expect(outline(id)).toMatchObject({ slug: b.slug, title: b.title, objectives: b.learningObjectives, concepts: b.concepts, prerequisites: b.prerequisites, blueprintId: id, activity: CLD_SHAPES[id].activity });
    }
    expect(outline('CLD04').prerequisites).toEqual(['CLD02', 'SRV01']);
  });
  it('every cloud stage a row names is built; lessons of other islands are refused', () => {
    expect(CLOUD_STAGES_BUILT).toEqual(['E41', 'E42', 'E43', 'E44', 'RTO']);
    expect(new Set(ids.flatMap(id => CLD_SHAPES[id].stages.filter(x => /^(E4\d|RTO)$/.test(x))))).toEqual(new Set(CLOUD_STAGES_BUILT));
    expect(outline('CLD03')).toMatchObject({ blueprintId: 'CLD03', activity: CLD_SHAPES.CLD03.activity });
    for (const id of ['CLD09', 'CLD10', 'CLD11']) expect(outline(id)).toMatchObject({ blueprintId: id, activity: 'terminal-sim' });
    expect(outline('CLD14')).toMatchObject({ blueprintId: 'CLD14', activity: 'architecture-diagram' });
    expect(outline('CLD15')).toMatchObject({ blueprintId: 'CLD15', activity: 'challenge-stages' });
    expect(() => outline('KUB12')).toThrow(/not a cloud infrastructure lesson/);
    expect(() => outline('OPS01')).toThrow(/not a cloud infrastructure lesson/);
    expect(() => kubeFromBlueprint('CLD03', 's', 40)).toThrow(/not a Kubernetes and reliability lesson/);
    expect(() => opsFromBlueprint('CLD01', 's', 40)).toThrow(/not an AI engineering lesson/);
  });
  it('registers no new activity: the blueprint\'s case-study-board, decision-simulation and cost-calculator stay planned names, and no lesson uses pipeline-diagram (the devops-explorer\'s since OPS09) or the devops-explorer\'s rollout simulator', () => {
    for (const a of ['case-study-board', 'decision-simulation', 'cost-calculator']) expect(LESSON_ACTIVITIES).not.toContain(a);
    expect(lessons.filter(l => l.islandId === 'cloud-infrastructure' && l.activity === 'pipeline-diagram')).toEqual([]);
    for (const id of ids) expect(CLD_SHAPES[id].capabilities, id).not.toContain('devops-explorer');
  });
});

describe('the cloud-infrastructure island: published from CLD-1 (CLD01–CLD02), CLD-2 (CLD03–CLD05), CLD-3a (CLD06–CLD07), CLD-3b (CLD08), CLD-4 (CLD09–CLD10), CLD-5 (CLD11–CLD13) and CLD-6 (CLD14–CLD15)', () => {
  it('is a curriculum island between network-servers and devops-cicd with all of CLD01–CLD15 written in id order and in their units', () => {
    expect(PREPARED_ISLAND_IDS).toEqual(['ai-agents']); // AG-1, waiting for its first lesson
    expect(ISLAND_IDS.indexOf('cloud-infrastructure')).toBe(ISLAND_IDS.indexOf('network-servers') + 1);
    expect(ISLAND_IDS.indexOf('devops-cicd')).toBe(ISLAND_IDS.indexOf('cloud-infrastructure') + 1);
    expect(ISLAND_PREFIX['cloud-infrastructure']).toBe('CLD');
    const written = lessons.filter(l => l.islandId === 'cloud-infrastructure');
    expect(written.map(l => l.lessonId)).toEqual(['CLD01', 'CLD02', 'CLD03', 'CLD04', 'CLD05', 'CLD06', 'CLD07', 'CLD08', 'CLD09', 'CLD10', 'CLD11', 'CLD12', 'CLD13', 'CLD14', 'CLD15']);
    expect(UNITS['cloud-infrastructure']).toMatchObject([{ title: '雲端的基本概念', lessonIds: ['CLD01', 'CLD02'] }, { title: '運算、網路與身分', lessonIds: ['CLD03', 'CLD04', 'CLD05'] }, { title: '儲存與資料庫', lessonIds: ['CLD06', 'CLD07'] }, { title: '供應商的服務對照', lessonIds: ['CLD08'] }, { title: '基礎設施即程式碼', lessonIds: ['CLD09', 'CLD10', 'CLD11'] }, { title: '安全與成本', lessonIds: ['CLD12', 'CLD13'] }, { title: '災難復原', lessonIds: ['CLD14'] }, { title: '綜合專題', lessonIds: ['CLD15'] }]);
    expect(UNITS['cloud-infrastructure'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    for (const l of written) {
      expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
      expect([l.capabilities, l.activity], l.lessonId).toEqual([CLD_SHAPES[l.lessonId].capabilities, CLD_SHAPES[l.lessonId].activity]);
      // Each declared capability has its content, and there is no other (CLD07 has the simulations and a firewall task, CLD14 the simulations only, CLD15 the terminal, the choice of a plan and its six stages).
      const c = curriculum.contents[l.lessonId]!, has = { 'case-analysis': !!c.cases, terminal: !!c.terminal, 'architecture-diagram': !!c.ops, 'network-protocol': !!c.network, visualization: !!c.visualization };
      expect(Object.entries(has).filter(([, present]) => present).map(([capability]) => capability).sort(), l.lessonId).toEqual([...l.capabilities].sort());
    }
    const planned = lessonsOfIsland('cloud-infrastructure');
    expect(planned.map(l => l.lessonId)).toEqual(ids);
    expect(planned.every(l => l.lessonStatus === 'complete' && l.href === `/curriculum/${l.slug}`)).toBe(true);
    // Its lessons open on their own; its 3D landscape stays the planned one (IslandConfig.mapState, set by hand).
    expect(getIsland('cloud-infrastructure')).toMatchObject({ status: 'complete', mapState: 'planned' });
  });

  it('gives a number blank only a unit the learner may type after the number (CASE_UNIT): the reference answer is written with it', () => {
    // CLD-1 integration: 次/秒 and ms are not in CASE_UNIT, so 「500 次/秒」 was refused as 「填一個數字」; those blanks name
    // the unit in their label and carry none.
    const units = lessons.filter(l => l.islandId === 'cloud-infrastructure').flatMap(l => curriculum.contents[l.lessonId]!.cases?.exercises ?? [])
      .flatMap(e => e.kind === 'table' ? e.blanks.flatMap(b => 'query' in b ? [[e.id, b.id, 'unit' in b.query ? b.query.unit : undefined] as const] : []) : []);
    expect(units.length).toBeGreaterThan(0);
    for (const [exercise, blank, unit] of units) if (unit) expect(CASE_UNIT.test(unit), `${exercise} ${blank}: ${unit}`).toBe(true);
  });

  it('scores every number blank as typed: the bare number passes, a wrong number is value.wrong, an unsupported unit is value.format', () => {
    let checked = 0;
    for (const l of lessons.filter(x => x.islandId === 'cloud-infrastructure')) {
      const cases = curriculum.contents[l.lessonId]!.cases;
      if (!cases) continue; // CLD03 is a terminal lesson, CLD04 a packet journey
      for (const e of cases.exercises) {
        if (e.kind !== 'table') continue;
        const s = resolveScenario(scenarioOf(cases.scenarios, e)), reference = referenceCaseAnswer(e, s);
        expect(checkCaseAnswer(e, s, reference).ok, e.id).toBe(true);
        for (const b of e.blanks) {
          if (!('query' in b)) continue;
          const want = caseQueryValue(b.query, s);
          if (want.type !== 'number') continue;
          const id = `${e.id} ${b.id}`, with_ = (text: string) => checkCaseAnswer(e, s, { ...reference, [b.id]: text });
          expect(with_(String(want.value)).ok, `${id}: the bare number`).toBe(true);
          expect(with_(String(want.value + 1)).failures.map(f => f.rule), `${id}: a wrong number`).toContain('value.wrong');
          // Units the case checker does not read (CASE_UNIT): the statement tells the learner to leave them out.
          for (const suffix of [' 次/秒', ' ms', ' rps', ' Mbps', ' GB', ' IOPS', ' 機器小時']) expect(with_(`${want.value}${suffix}`).failures.map(f => f.rule), `${id}:${suffix}`).toContain('value.format');
          checked++;
        }
      }
    }
    expect(checked).toBe(30); // CLD01: sep, total, saved, months, even; CLD02: b, isle; CLD05: passing; CLD06: archived, fee, restore, after, expire; CLD12: passing, rate, opened, reads, closed; CLD13: hosts, network, total, share, c, d, saved, cost, share, shop, forecast, over.
  });
  it('CLD07 (CLD-3a): the managed database lesson pairs DB19\'s system simulations with a firewall task; every ops answer is the simulator\'s and every mistake fails', () => {
    // tests/curriculum-db.test.ts runs these checks for the databases island only.
    const l = lessons.find(x => x.lessonId === 'CLD07')!;
    expect([l.capabilities, l.activity]).toEqual([['architecture-diagram', 'network-protocol'], 'architecture-diagram']);
    const c = curriculum.contents.CLD07!, ops = c.ops!;
    for (const b of ops.backups) expect(planRestore(b.plan, b.failureAt), b.id).toBeDefined();
    for (const r of ops.replication) expect(simulateReplication(r.scenario).reads.length, r.id).toBeGreaterThan(0);
    expect(ops.exercises.length).toBeGreaterThanOrEqual(3);
    for (const e of ops.exercises) {
      expect(checkOpsAnswer(e, expectedOpsAnswer(e)), e.id).toEqual({ ok: true, messages: [] });
      for (const m of e.mistakes) expect(checkOpsAnswer(e, m.answer).ok, `${e.id} mistake: ${m.why}`).toBe(false);
    }
    expect(c.network!.exercises.map(e => e.task)).toEqual(['firewall']);
  });
  it('CLD14 (CLD-6): every number that the recovery lesson quotes is the simulator\'s, and its tasks cover one answer, two that cost the same, and none', () => {
    const l = lessons.find(x => x.lessonId === 'CLD14')!;
    expect([l.capabilities, l.activity]).toEqual([['architecture-diagram'], 'architecture-diagram']);
    const c = curriculum.contents.CLD14!, ops = c.ops!, text = JSON.stringify(c.sections);
    const [region] = ops.backups, at = (failureAt: number, logEvery = region.plan.logEvery) => { const plan = { ...region.plan, logEvery }, r = planRestore(plan, failureAt)!; return [r.recoveryPoint, r.dataLoss, r.restoreMinutes, downtime(plan, failureAt, region.steps!)]; };
    expect([region.failureAt, region.plan.logEvery]).toEqual([2000, 15]);
    expect(at(2000)).toEqual([1995, 5, 65, 185]); expect(at(1619)).toEqual([1605, 14, 135, 255]);
    expect(planRestore({ ...region.plan, logEvery: undefined }, 2000)).toMatchObject({ dataLoss: 380, restoreMinutes: 40 });
    expect(downtime({ ...region.plan, logEvery: undefined }, 2000, region.steps!)).toBe(160);
    const [replica] = ops.replication;
    expect(simulateReplication(replica.scenario)).toMatchObject({ lost: [{ at: 57 }, { at: 59 }], afterFailover: { orders: 122, points: 0 } });
    expect(simulateReplication({ ...replica.scenario, mode: 'sync' })).toMatchObject({ lost: [], afterFailover: { orders: 123, points: 80 } });
    // The changes of target that section 5 walks through, in its order.
    const [p] = ops.plans!, best = (rpo: number, rto: number, ...against: typeof p.target.against) => cheapestPlans(p.options, { rpo, rto, against }).map(o => `${o.id} ${o.monthly}`);
    expect(p.target).toEqual({ rpo: 60, rto: 240, against: ['region'] });
    expect([best(60, 240, 'region'), best(1440, 240, 'region'), best(2880, 240, 'region'), best(60, 120, 'region'), best(60, 60, 'region'), best(60, 120, 'region', 'delete')])
      .toEqual([['log 1900'], ['log 1900'], ['daily 1200'], ['pilot 11500'], ['warm 24000'], []]);
    expect(p.options.map(o => [judgePlan(o, p.target).loss, judgePlan(o, p.target).time])).toEqual([[5, 180], [1530, 160], [1560, 160], [15, 240], [1, 90], [1, 45]]);
    for (const n of ['185 分鐘', '255 分鐘', '160 分鐘', '380 分鐘', '25 小時 30 分鐘', '1,900 元', '1,200 元', '11,500 元', '24,000 元', '115,200 元', '60,000 元']) expect(text, n).toContain(n);
    expect([(11500 - 1900) * 12, 2.5 * 40 * 600, 15 * 730]).toEqual([115200, 60000, 10950]);
    for (const e of ops.exercises) {
      expect(checkOpsAnswer(e, expectedOpsAnswer(e)).ok, e.id).toBe(true);
      for (const m of e.mistakes) expect(checkOpsAnswer(e, m.answer).ok, `${e.id} mistake: ${m.why}`).toBe(false);
      // Every plan that is not an answer has its reason among the typical mistakes.
      if (e.task === 'choose-plan') expect([...e.mistakes.map(m => m.answer.plan), ...cheapestPlans(e.options, e.target).map(o => o.id)].sort(), e.id).toEqual([...new Set([...e.options.map(o => o.id), ...cheapestPlans(e.options, e.target).length ? ['none'] : []])].sort());
    }
    expect(ops.exercises.map(e => e.task === 'choose-plan' ? cheapestPlans(e.options, e.target).map(o => o.id) : expectedOpsAnswer(e)))
      .toEqual([{ recoveryPoint: 1380, dataLoss: 7, downtime: 203 }, ['log-15'], ['twice', 'live'], [], { lost: 4 }]);
    // The pair that the payments' solution proposes meets the targets, each plan for its own failure.
    const pay = ops.exercises[3]; if (pay.task !== 'choose-plan') throw new Error('cld14-ex-payments is a choice');
    const one = (id: string, f: 'region' | 'delete') => judgePlan(pay.options.find(o => o.id === id)!, { ...pay.target, against: [f] });
    expect([one('pilot', 'region'), one('same', 'delete')]).toMatchObject([{ loss: 1, time: 90, meets: true }, { loss: 5, time: 110, meets: true }]);
  });
  it('CLD08 (CLD-3b): the one lesson that names real vendors says when its names were checked, sends the reader to the official documentation, and gives no price, version or size', () => {
    const c = curriculum.contents.CLD08!, text = JSON.stringify(c);
    expect(c.cases!.exercises.map(e => [e.id, e.kind])).toEqual([['cld08-x-match', 'classify'], ['cld08-x-scope', 'classify'], ['cld08-x-compute', 'decision-table'], ['cld08-x-needs', 'classify'], ['cld08-x-lockin', 'classify']]);
    // Coordinator's decision of 2026-12-14 (CLD0_CLOUD_CAPABILITY.md §5): categories and names only, with the date of the check.
    expect(text.match(/2026 年 \d+ 月 \d+ 日/g)).toEqual(['2026 年 12 月 15 日', '2026 年 12 月 15 日']);
    // Review of #235: a service that is closed to new customers says so, and a one-to-many row is not given a number it does not have.
    expect(text).toMatch(/App Runner[^。]*不再接受新客戶/);
    expect(text).not.toMatch(/DynamoDB 對應到[^。]*兩個服務/);
    expect(text).toContain('以官方文件為準');
    expect(text).not.toMatch(/US\$|\$\d|\d+(?:\.\d+)? ?(?:美元|元|GB|TB|GiB|vCPU|IOPS)|\bv\d+(?:\.\d+)*\b/);
    // The lesson's own tables hold the same pairs as the reference answer of the matching exercise.
    const tables = c.sections.flatMap(s => s.blocks).flatMap(b => b.type === 'table' ? b.rows : []), match = c.cases!.exercises[0];
    if (match.kind !== 'classify') throw new Error('cld08-x-match is a classify exercise');
    const cards = c.cases!.scenarios.find(s => s.id === match.scenario)!.cards!;
    for (const card of cards) {
      const aws = card.text.split('：')[0], google = match.categories.find(x => x.id === match.answer[card.id])!.label;
      expect(tables.some(r => r.some(cell => cell === aws) && r.some(cell => cell === google)), `${aws} ↔ ${google}`).toBe(true);
    }
  });
  it('real vendor names stay in CLD08: the island\'s other lessons use the made-up 白鷺雲 only', () => {
    for (const l of lessons.filter(x => x.islandId === 'cloud-infrastructure' && x.lessonId !== 'CLD08')) {
      expect(JSON.stringify(curriculum.contents[l.lessonId]), l.lessonId).not.toMatch(/\b(?:AWS|Amazon|GCP|Google Cloud|Azure|EC2|Lambda|BigQuery)\b/);
    }
  });

  it('CLD09 and CLD10 (CLD-4): a folder that was applied before has a state that matches its account and its provider', () => {
    let applied = 0;
    for (const id of ['CLD09', 'CLD10'] as const) for (const m of curriculum.contents[id]!.terminal!.machines) {
      if (!m.files.some(f => f.path.endsWith('/terraform.tfstate'))) continue;
      applied++;
      const [plan, output] = replay(m, ['terraform plan', 'terraform output']).steps;
      // The learner's first plan may find the change the exercise is about, but never a resource the state or the account lacks.
      expect(plan.output, m.id).not.toMatch(/will be created|Error:/);
      expect(output.output, m.id).toMatch(/_ip = "\d+\.\d+\.\d+\.\d+"/);
    }
    expect(applied).toBe(7);
  });
  it('CLD09 (CLD-4): the state never enters Git — committing it and deleting it later does not pass', () => {
    const t = curriculum.contents.CLD09!.terminal!, x = t.exercises.find(e => e.id === 'cld09-ex-review')!;
    const late = ["sed -i 's/std-2/std-4/' main.tf", 'git add .', "git commit -qm 'Move web-1'", "printf '.terraform/\nterraform.tfstate*\n' > .gitignore", 'terraform apply -auto-approve',
      'git rm -r -q --cached .terraform terraform.tfstate', 'git add .', "git commit -qm 'Ignore the state'"];
    expect(checkTerminalExercise(x, t.machines, late).results.filter(r => !r.ok).map(r => r.message.split('，但')[1])).toEqual([expect.stringMatching(/^它的歷史裡有 \.terraform\//)]);
    // The same end without the detour is right, also with one pattern for the state and its backup.
    expect(checkTerminalExercise(x, t.machines, [late[3], late[0], 'git add .', late[2], late[4]]).ok).toBe(true);
  });
  it('CLD15 (CLD-6): the state of the drill is what Terraform writes for that configuration, so nothing but the account is missing', () => {
    const t = curriculum.contents.CLD15!.terminal!, at = (id: string) => t.machines.find(m => m.id === id)!, login = 'source ~/state.env';
    const pull = (id: string, ...commands: string[]) => JSON.parse(replay(at(id), [login, 'cd ~/consign/prod', ...commands, 'terraform state pull']).steps.at(-1)!.output) as Record<string, unknown>;
    const given = pull('cld15-drill'), written = pull('cld15-envs', 'terraform init', 'terraform apply -auto-approve');
    expect(given.resources).toHaveLength(17);
    for (const key of ['version', 'terraform_version', 'outputs', 'resources', 'check_results']) expect(given[key], key).toEqual(written[key]);
    expect(replay(at('cld15-drill'), [login, "terraform plan | grep -E '^Plan'"]).steps[1].output).toBe('Plan: 17 to add, 0 to change, 0 to destroy.');
  });
  it('CLD15 (CLD-6): the folders are valid and formatted, every password says that it is made up, and no host is real', () => {
    const t = curriculum.contents.CLD15!.terminal!, text = JSON.stringify(t);
    for (const id of ['cld15-rules', 'cld15-service', 'cld15-review', 'cld15-drill']) {
      const [, valid, here, modules] = replay(t.machines.find(m => m.id === id)!, ['terraform init > /dev/null', 'terraform validate', 'terraform fmt -check', 'cd ../modules/platform; terraform fmt -check']).steps;
      expect([valid.output, here.output, modules.output], id).toEqual([expect.stringContaining('Success!'), '', '']);
    }
    const given = [...text.matchAll(/(?:PASSWORD=|password\s*=\s*(?:\\+")?)([^\s"\\]+)/gi)].map(m => m[1]);
    expect(given.length).toBeGreaterThan(3);
    for (const p of given) expect(p).toMatch(/^(FAKE-|var\.)/);
    for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+)/g)) expect(host).toMatch(/\.example$/);
  });
  it('CLD15 (CLD-6): the costs, the times and the counts that the text quotes are the engine\'s and the comparer\'s', () => {
    const c = curriculum.contents.CLD15!, t = c.terminal!, text = JSON.stringify([c.sections, t.exercises, c.ops!.exercises]);
    const total = (id: string, commands: readonly string[]) => replay(t.machines.find(m => m.id === id)!, [...commands, 'egret billing | grep TOTAL']).steps.at(-1)!.output.split(/\s+/).slice(1).map(Number);
    const review = t.exercises.find(e => e.id === 'cld15-ex-review')!, test = t.exercises.find(e => e.id === 'cld15-ex-environments')!;
    expect(total('cld15-envs', ['source ~/state.env', 'cd ../prod', 'terraform init', 'terraform apply -auto-approve'])).toEqual([54.16, 39540]);
    expect(total('cld15-envs', test.solution.slice(0, test.solution.indexOf('cd ../prod')))[1]).toBe(6544);
    expect(total('cld15-review', review.solution)).toEqual([10.45, 7626]);
    const big = total('cld15-review', review.solution.filter(x => !x.includes('db-micro-1')))[1]; expect(big).toBe(15656);
    for (const n of [39540, 6544, 7626, 15656, 39540 + 1900, 39540 + 2600]) expect(text, String(n)).toContain(`${n.toLocaleString('en-US')} 元`);
    expect(Math.round(10.45 * 220 / 100) * 100).toBe(2300); expect(Math.round(1900 / 39540 * 100)).toBe(5);
    // Stage 6: the learner sets the targets; what the reference answer says of each plan, and what happens with a shorter RTO.
    const [p] = c.ops!.plans!, best = (rpo: number, rto: number) => cheapestPlans(p.options, { rpo, rto, against: ['region', 'delete'] }).map(o => `${o.id} ${o.monthly}`);
    expect([best(60, 240), best(60, 120), best(p.target.rpo, p.target.rto), best(1440, 480), best(60, 480)]).toEqual([['code 1900'], [], [], ['hand 1500'], ['hand 1500']]);
    expect(p.options.map(o => [o.id, judgePlan(o, p.target).loss, judgePlan(o, p.target).time])).toEqual([['same', 5, 160], ['daily', 1530, 140], ['hand', 25, 310], ['code', 25, 200], ['replica', 1, 90]]);
    expect([p.rpos.includes(60), p.rtos.includes(240)]).toEqual([true, true]);
    const [x] = c.ops!.exercises; if (x.task !== 'choose-plan') throw new Error(x.task);
    expect(cheapestPlans(x.options, x.target).map(o => o.id)).toEqual(['often']);
    expect(x.options.map(o => [o.id, judgePlan(o, x.target).loss, judgePlan(o, x.target).time])).toEqual([['same', 5, 170], ['code', 25, 225], ['often', 25, 165], ['replica', 1, 90], ['both', 25, 165]]);
    for (const m of x.mistakes) expect(checkOpsAnswer(x, m.answer).ok, m.why).toBe(false);
    expect([...x.mistakes.map(m => m.answer.plan), 'often'].sort()).toEqual([...x.options.map(o => o.id), 'none'].sort());
  });
  it('CLD15 (CLD-6): other right answers pass; what looks right but is not does not', () => {
    const t = curriculum.contents.CLD15!.terminal!, find = (id: string) => t.exercises.find(e => e.id === id)!;
    const wrong = (id: string, commands: readonly string[]) => checkTerminalExercise(find(id), t.machines, commands).results.filter(r => !r.ok).map(r => r.message);
    const { solution: network } = find('cld15-ex-network'), { solution: rules } = find('cld15-ex-rules'), { solution: service } = find('cld15-ex-service'), { solution: both } = find('cld15-ex-environments'), { solution: drill } = find('cld15-ex-drill');
    const call = network.find(x => x.startsWith('cat > main.tf'))!;
    expect(call).toContain('prefix = "10.42"');
    // The order of the arguments is the learner's, and so is the file that a rule is written in.
    expect(wrong('cld15-ex-network', network.map(x => x === call ? x.replace(/ {2}env .*\n/, '').replace('}\n', '  env    = "prod"\n}\n') : x))).toEqual([]);
    expect(wrong('cld15-ex-rules', rules.map(x => x.includes('"db_postgres"') ? x.replace('rules.tf', 'database-rules.tf') : x))).toEqual([]);
    // A range that covers just the app group's subnets lets in the same hosts today; the statement asks for the group, which the review's batch host shows the reason for.
    expect(wrong('cld15-ex-rules', rules.map(x => x.includes('"db_postgres"') ? x.replace(/source_group {3}= \S+/, 'cidr           = "10.42.8.0/21"') : x))).toEqual([expect.stringContaining('egret_ingress_rule.db_postgres 的 source_group')]);
    const range = "sed -i '/\"db_postgres\"/,/^}/ s|cidr .*|cidr           = \"10.43.8.0/21\"|' ../modules/platform/rules.tf";
    expect(wrong('cld15-ex-review', find('cld15-ex-review').solution.map(x => x.includes('/"db_postgres"/') ? range : x))).toEqual([expect.stringContaining('但 test-batch 也連得到')]);
    // Applying the draft first and correcting it afterwards ends in the same place; so do prod before test and -reconfigure after a wrong address.
    const init = service.findIndex(x => x.startsWith('terraform init'));
    expect(wrong('cld15-ex-service', [service[init], 'terraform apply -auto-approve', ...service.slice(1, init), ...service.slice(init + 1)])).toEqual([]);
    const cut = both.indexOf('cd ../prod');
    expect(wrong('cld15-ex-environments', [both[0], ...both.slice(cut, cut + 4), 'cd ../test', ...both.slice(1, cut)])).toEqual([]);
    const copied = ['cp ../prod/backend.tf .', both.find(x => x.startsWith('cat > main.tf'))!, 'terraform init', 'sed -i s/prod/test/ backend.tf'];
    expect(wrong('cld15-ex-environments', [both[0], both[1], ...copied, 'terraform init -reconfigure', 'terraform apply -auto-approve', ...both.slice(cut)])).toEqual([]);
    // What the text says of the two ways out: -migrate-state brings prod's state along, -reconfigure does not.
    const live = [both[0], 'cd ../prod', 'terraform init', 'terraform apply -auto-approve', 'cd ../test', both[1], ...copied], plan = "terraform plan | grep -E '^Plan'";
    const after = (way: string) => replay(t.machines.find(m => m.id === 'cld15-envs')!, [...live, 'terraform init', way, plan]).steps;
    expect(after('terraform init').at(-2)!.output).toContain('Backend configuration changed');
    expect([after('echo yes | terraform init -migrate-state').at(-1)!.output, after('terraform init -reconfigure').at(-1)!.output]).toEqual(['Plan: 17 to add, 0 to change, 17 to destroy.', 'Plan: 17 to add, 0 to change, 0 to destroy.']);
    // Every check of the review is needed: leaving one of Kai's changes as it was fails.
    const review = find('cld15-ex-review').solution, fixes = review.filter(x => x.startsWith('sed -i'));
    expect(fixes).toHaveLength(6);
    for (const fix of fixes) expect(wrong('cld15-ex-review', review.filter(x => x !== fix)), fix).not.toEqual([]);
    // The answer alone, without rebuilding, is not enough.
    expect(wrong('cld15-ex-drill', drill.filter(x => !x.startsWith('terraform')))).not.toEqual([]);
  });
  it('CLD11 (CLD-5): a folder that was applied before has a state that matches its account, on the laptop or on the server', () => {
    const plans: Record<string, string> = {};
    for (const m of curriculum.contents.CLD11!.terminal!.machines) {
      const [, plan, valid, format] = replay(m, ['source ~/state.env', "terraform plan -lock=false | grep -E '^Plan|^No changes'", 'terraform validate', 'terraform fmt -check']).steps;
      plans[m.id] = plan.output; expect([valid.output, format.output], m.id).toEqual([expect.stringContaining('Success!'), '']);
    }
    const none = 'No changes. Your infrastructure matches the configuration.';
    // The lock lab's configuration is one change ahead (the job that was cancelled); the lost lab has no state at all.
    expect(plans).toEqual({ 'cld11-site': none, 'cld11-team-lab': none, 'cld11-lock-lab': 'Plan: 0 to add, 1 to change, 0 to destroy.', 'cld11-module-lab': none, 'cld11-lost-lab': 'Plan: 3 to add, 0 to change, 0 to destroy.', 'cld11-move-lab': none });
  });
  it('CLD11 (CLD-5): every password says that it is made up, and the lesson has no real server or cloud', () => {
    const t = curriculum.contents.CLD11!.terminal!, text = JSON.stringify(t);
    const given = [...text.matchAll(/(?:PASSWORD=|password\s*=\s*(?:\\+")?)([^\s"\\]+)/gi)].map(m => m[1]);
    expect(given.length).toBeGreaterThan(3);
    for (const p of given) expect(p).toMatch(/^(FAKE-|var\.|\$\{var\.)/);
    for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+)/g)) expect(host).toMatch(/\.example$/);
  });
  it('CLD11 (CLD-5): other right answers pass, and the lock of a job at work has to stay', () => {
    const t = curriculum.contents.CLD11!.terminal!, find = (id: string) => t.exercises.find(e => e.id === id)!;
    const wrong = (id: string, commands: string[]) => checkTerminalExercise(find(id), t.machines, ['source ~/state.env', ...commands]).results.filter(r => !r.ok).map(r => r.message);
    const solution = (id: string) => find(id).solution;
    // Forgetting the two resources and importing them at their new addresses is as good as moving them.
    const moves = solution('cld11-ex-move').filter(c => c.startsWith('terraform state mv'));
    const rest = solution('cld11-ex-move').filter(c => !moves.includes(c)), init = rest.findIndex(c => c.startsWith('terraform init'));
    expect(moves).toHaveLength(2);
    expect(wrong('cld11-ex-move', [...rest.slice(0, init + 1), 'terraform state rm egret_vm.web egret_static_ip.web', 'terraform import module.web.egret_vm.main vm-0001', 'terraform import module.web.egret_static_ip.main 198.51.100.20'])).toEqual([]);
    // The lock: -force asks nothing; with the plan read first or not.
    const id = solution('cld11-ex-unlock').join('\n').match(/force-unlock ([0-9a-f-]{36})/)![1];
    expect(wrong('cld11-ex-unlock', [`terraform force-unlock -force ${id}`, 'echo yes | terraform apply'])).toEqual([]);
    // prod's job is at work: unlocking it fails both exercises, whatever else is right.
    const prod = t.machines.find(m => m.id === 'cld11-lock-lab')!, held = replay(prod, ['source ~/state.env', 'cd ../prod', 'terraform plan 2>&1 | grep ID=']).steps[2].output.match(/ID=([0-9a-f-]{36})/)![1];
    expect(held).not.toBe(id);
    for (const x of ['cld11-ex-unlock', 'cld11-ex-wait']) expect(wrong(x, [...solution(x), 'cd ~/infra/prod', `terraform force-unlock -force ${held}`]), x).toEqual([expect.stringContaining('lighthouse/prod 這份 state 應該還鎖著')]);
    // The lesson says that the ID is no safeguard: the http backend does not compare it, the folder decides. dev's ID in prod's folder unlocks prod and leaves dev locked.
    const mixed = replay(prod, ['source ~/state.env', 'cd ../prod', `terraform force-unlock -force ${id}`, 'terraform plan 2>&1 | grep -c ID=', 'cd ../dev', 'terraform plan 2>&1 | grep ID=']).steps;
    expect(mixed[2].output).toContain('successfully unlocked'); expect(mixed[3].output.trim()).toBe('0'); expect(mixed[5].output).toContain(id);
    for (const x of ['cld11-ex-unlock', 'cld11-ex-wait']) expect(wrong(x, [...solution(x), 'cd ~/infra/prod', `terraform force-unlock -force ${id}`]), x).toEqual([expect.stringContaining('lighthouse/prod 這份 state 應該還鎖著')]);
    // A state backup that enters Git with its password does not pass, also when it is deleted later.
    expect(wrong('cld11-ex-remote', [...solution('cld11-ex-remote').filter(c => !/gitignore|^rm /.test(c)), "printf 'terraform.tfstate*\\n' >> .gitignore", 'git rm -q --cached terraform.tfstate.backup terraform.tfstate', 'git add .', "git commit -qm 'Ignore the state'"])).toEqual([expect.stringContaining('它的歷史裡有 terraform.tfstate')]);
  });
  it('CLD10 (CLD-4): other right answers pass — one file or many, an IP attached by a local value, a state reached after a detour', () => {
    const t = curriculum.contents.CLD10!.terminal!, find = (id: string) => t.exercises.find(e => e.id === id)!, ok = (id: string, commands: string[]) => checkTerminalExercise(find(id), t.machines, commands).results.filter(r => !r.ok).map(r => r.message);
    const [write] = find('cld10-ex-write').solution;
    expect(ok('cld10-ex-write', [write.replace('cat > web.tf', 'cat >> keypair.tf'), 'terraform init', 'echo yes | terraform apply'])).toEqual([]);
    expect(ok('cld10-ex-write', [write.replace('vm = egret_vm.web.id', 'vm = local.web').replace("<<'EOF'\n", "<<'EOF'\nlocals {\n  web = egret_vm.web.id\n}\n\n"), 'terraform init', 'terraform apply -auto-approve'])).toEqual([]);
    expect(ok('cld10-ex-remove', ["sed -i '/report_ip/,$d' outputs.tf", 'rm report.tf', 'terraform apply -auto-approve'])).toEqual([]);
    // Once the machine was replaced its data is gone: putting the old image back builds an empty one.
    expect(ok('cld10-ex-plan', ['terraform apply -auto-approve', "sed -i 's/ubuntu-24.04/ubuntu-22.04/' web.tf", 'terraform apply -auto-approve'])[0]).toMatch(/，但它的磁碟上沒有 \/srv\/orders\.csv/);
  });
});
