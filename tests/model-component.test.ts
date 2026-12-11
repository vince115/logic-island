import { describe, expect, it } from 'vitest';
import { textWidth } from '@/lib/diagram/geometry';
import { assertionMessage, fromReference } from '@/lib/model/assert';
import { architecture, classes } from '@/lib/model/build';
import { c4Difference } from '@/lib/model/c4';
import { activeRules, checkList, checkModel, referenceItem } from '@/lib/model/check';
import { layoutComponent } from '@/lib/model/component-layout';
import { layoutFlow } from '@/lib/model/flow-layout';
import { straighten } from '@/lib/model/flow-straight';
import { dependencies, impactLines, impactOf } from '@/lib/model/impact';
import { mayJoin, mayStart, PROFILES } from '@/lib/model/profiles';
import { COMPONENT_PROFILE } from '@/lib/model/profiles-component';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel } from '@/lib/model/rules';
import { lineText } from '@/lib/model/state';
import { describeModel } from '@/lib/model/text';
import type { ModelAssertion, ModelDiagram, ModelExercise } from '@/lib/model/types';
import { modelContentProblems } from '@/lib/model/validate';
import { c4Content, CALLS, containerExercise, containers, context, CONTEXT, DEALS, EVENTS, FILTERS, INSIDE, layered, layeredContent, layeredExample, layeredExercise, LAYERS, mvc, OUTSIDE, PARTS, pipeline, PIPES, SERVICES, services, SHOP, withCall } from './support/component-fixture';

/*
 * MD6 (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.2, §5.6.1–§5.6.4, §7, "MD6 實作紀錄"): architecture diagrams.
 * What breaks each style, what C4's two views must agree on (missing, extra, the other way round), what a change affects
 * in class and architecture diagrams (worked out by hand), the validator, the text version and the drawing's layout.
 * The editor is tests/model-component-dom.test.tsx.
 */

const id = (d: ModelDiagram, name: string) => [...d.nodes, ...d.groups ?? []].find(n => n.name === name)!.id;
const messages = (d: ModelDiagram, rule: string, ctx = {}) => ruleFailures(d, [rule], ctx).map(f => f.message);
const marked = (d: ModelDiagram, rule: string, ctx = {}) => ruleFailures(d, [rule], ctx).map(f => f.elements);
const broken = (d: ModelDiagram, ctx = {}) => [...new Set(ruleFailures(d, alwaysRules('component'), ctx).map(f => f.rule))];
type Bare = ModelAssertion extends infer A ? A extends ModelAssertion ? Omit<A, 'id' | 'label'> : never : never;
const ask = (a: Bare, d: ModelDiagram = layered()) => assertionMessage({ id: 'T', label: 't', ...a } as ModelAssertion, d);
const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const STYLES = ['style.layered', 'style.layered-strict', 'style.mvc', 'style.pipeline', 'style.events-via-queue', 'style.own-database'];

describe('the notation', () => {
  it('tells from the profile which elements a relationship joins; the other notations as before', () => {
    const x = COMPONENT_PROFILE.edges, pairs = (kind: string) => Object.keys(COMPONENT_PROFILE.nodes).flatMap(a => Object.keys(COMPONENT_PROFILE.nodes).filter(b => mayJoin(x[kind], a, b)).map(b => `${a}>${b}`));
    expect(pairs('use').every(p => p.startsWith('person>'))).toBe(true);
    expect(pairs('use')).toHaveLength(8);
    expect(pairs('read')).toEqual(pairs('write'));
    expect(pairs('read').every(p => p.endsWith('>database') && !p.startsWith('external') && !p.startsWith('person'))).toBe(true);
    expect(pairs('publish')).toEqual(pairs('subscribe'));
    expect(pairs('publish').every(p => p.endsWith('>queue'))).toBe(true);
    expect(pairs('pipe')).toHaveLength(9);
    // A call may be drawn to a database, so comp.ends can say what to draw instead; never to or from a person.
    expect([mayJoin(x.call, 'service', 'database'), mayJoin(x.call, 'person', 'service'), mayJoin(x.call, 'service', 'person')]).toEqual([true, false, false]);
    expect([mayStart(x.read, 'service'), mayStart(x.read, 'database'), mayStart(x.use, 'person')]).toEqual([true, false, true]);
    for (const [name, p] of Object.entries(PROFILES)) if (name !== 'component') for (const e of Object.values(p.edges)) {
      expect(e.joins, name).toBeUndefined();
      for (const [f, t] of e.ends) expect([mayStart(e, f), mayJoin(e, f, t)]).toEqual([true, true]);
    }
  });
  it('checks six rules always and six styles only when asked; every one but C4 context is said to be this site\'s own', () => {
    expect(alwaysRules('component')).toEqual(['comp.ends', 'comp.duplicate', 'model.duplicate-edge', 'c4.context', 'c4.container', 'c4.refine']);
    expect(optionalRules('component')).toEqual(STYLES);
    for (const r of COMPONENT_PROFILE.rules) {
      const own = r !== 'c4.context';
      expect(ruleLabel('component', r).startsWith(own ? '本課的規則：' : 'C4 的規定：'), r).toBe(true);
      expect(!!ruleDef(r)!.note, r).toBe(own);
      expect(ruleLabel('component', r)).not.toContain('UML 與 C4 的規定');
    }
  });
  it('lists C4\'s rules only for the view they are about', () => {
    const c4 = (e: ModelExercise) => activeRules(e).filter(r => r.startsWith('c4.'));
    expect(c4(layeredExercise())).toEqual([]);
    expect(c4(containerExercise())).toEqual(['c4.container', 'c4.refine']);
    expect(c4(containerExercise({ solution: context() }))).toEqual(['c4.context']);
    expect(checkList(containerExercise()).map(x => x.id)).toEqual(['comp.ends', 'comp.duplicate', 'model.duplicate-edge', 'c4.container', 'c4.refine', 'q-site', 'distractors']);
    expect(referenceItem('component').label).toContain('種類、所在的層或邊界、方向與說明');
  });
  it('the fixtures keep every always-checked rule', () => {
    for (const d of [layered(), services(), pipeline(), mvc(['call', '商品畫面', '購物控制器']), context()]) expect(broken(d)).toEqual([]);
    expect(broken(containers(), CONTEXT)).toEqual([]);
  });
});

describe('relationships and names', () => {
  it('a database or a queue never starts one, and is not called', () => {
    const d = withCall(['call', '訂單庫', '訂單存取'], ['call', '庫存管理', '訂單庫']);
    expect(messages(d, 'comp.ends')).toEqual([
      '資料庫「訂單庫」連到元件「訂單存取」：資料庫不會主動連出去，要由使用它的一方連向它（本課的規則：資料庫與佇列只被讀寫、發布與訂閱）。',
      '元件「庫存管理」呼叫資料庫「訂單庫」：對資料庫用「讀取」或「寫入」（本課的規則：資料庫與佇列只被讀寫、發布與訂閱）。']);
    expect(marked(d, 'comp.ends')).toEqual([['e6'], ['e7']]);
    expect(messages(services({ links: [...EVENTS, ['call', '出貨服務', '訂單事件']] }), 'comp.ends')).toEqual(['服務「出貨服務」呼叫佇列「訂單事件」：對佇列用「發布」或「訂閱」（本課的規則：資料庫與佇列只被讀寫、發布與訂閱）。']);
    expect(messages(services({ links: [['subscribe', '訂單事件', '通知服務']] }), 'comp.ends')[0]).toContain('佇列「訂單事件」連到服務「通知服務」：佇列不會主動連出去');
  });
  it('each kind joins what it may, two different elements, both in the diagram', () => {
    const one = (...link: NonNullable<Parameters<typeof architecture>[0]['links']>[number]) => messages(architecture({ nodes: [...OUTSIDE, ['service', '甲'], ['service', '乙'], ['queue', '丙'], ['database', '丁']], links: [link] }), 'comp.ends');
    expect(one('use', '顧客', '甲')).toEqual([]);
    expect(one('call', '物流系統', '甲')).toEqual([]);
    expect(one('publish', '物流系統', '丙')).toEqual([]);
    expect(one('call', '顧客', '甲')).toEqual(['「呼叫」連接系統的各個部分與外部系統：「顧客」是人物、「甲」是服務（本課的規則：每種關係連接固定的種類）。']);
    expect(one('use', '甲', '乙')).toEqual(['「使用」從人物連到系統、外部系統或它們的一部分：「甲」是服務、「乙」是服務（本課的規則：每種關係連接固定的種類）。']);
    expect(one('read', '甲', '乙')[0]).toContain('「讀取」從系統的一個部分連到資料庫');
    expect(one('pipe', '甲', '丁')[0]).toContain('「管線」連接兩個元件、服務或容器');
    expect(one('call', '甲', '甲')).toEqual(['服務「甲」不能和自己有呼叫（本課的規則：關係連接兩個不同的元素）。']);
    expect(one('call', '甲', '沒有的')).toEqual(['有一條呼叫的一端不在圖上。']);
    expect(one('include', '甲', '乙')).toEqual(['include 不是架構圖的關係。']);
  });
  it('asks for distinct names, also between an element and a layer; one relationship of a kind between two elements, except for different events', () => {
    const d = layered({ nodes: [...PARTS, ['component', '購物頁', '業務層'], ['component', '資料層', '業務層']] });
    expect(messages(d, 'comp.duplicate')).toEqual(['「購物頁」畫了 2 次（本課的規則：每個元素的名稱都不同）。', '「資料層」畫了 2 次（本課的規則：每個元素的名稱都不同）。']);
    expect(marked(d, 'comp.duplicate')).toEqual([['n1', 'n6'], ['n7', 'g3']]);
    expect(messages(withCall(CALLS[0]), 'model.duplicate-edge')).toHaveLength(1);
    expect(messages(services({ links: [...EVENTS, ['publish', '訂單服務', '訂單事件', '訂單取消']] }), 'model.duplicate-edge')).toEqual([]);
    expect(messages(services({ links: [...EVENTS, EVENTS[0]] }), 'model.duplicate-edge')).toHaveLength(1);
  });
});

describe('the styles', () => {
  it('every style accepts its own fixture', () => {
    expect(ruleFailures(layered(), ['style.layered', 'style.layered-strict'])).toEqual([]);
    expect(ruleFailures(services(), ['style.events-via-queue', 'style.own-database'])).toEqual([]);
    expect(ruleFailures(pipeline(), ['style.pipeline'])).toEqual([]);
    expect(ruleFailures(mvc(['call', '商品畫面', '購物控制器'], ['call', '購物控制器', '購物車'], ['call', '商品畫面', '購物車'], ['call', '購物控制器', '商品畫面']), ['style.mvc'])).toEqual([]);
  });
  it('layered: never upwards, whatever the relationship; a call inside a layer or past one is fine', () => {
    expect(messages(withCall(['call', '訂單存取', '購物頁']), 'style.layered')).toEqual(['下層「資料層」的元件「訂單存取」呼叫了上層「介面層」的元件「購物頁」（本課的規則：分層只連到同一層或更下面的層）。']);
    expect(messages(withCall(['pipe', '庫存管理', '購物頁']), 'style.layered')).toEqual(['下層「業務層」的元件「庫存管理」以管線連到上層「介面層」的元件「購物頁」（本課的規則：分層只連到同一層或更下面的層）。']);
    expect(marked(withCall(['call', '訂單存取', '購物頁']), 'style.layered')).toEqual([['e6']]);
    expect(messages(withCall(['call', '購物頁', '訂單存取'], ['call', '庫存管理', '訂單管理']), 'style.layered')).toEqual([]);
  });
  it('layered: the order of the layers is their order in the diagram', () => {
    expect(messages(layered({ layers: ['業務層', '介面層', '資料層'] }), 'style.layered')).toEqual(['下層「介面層」的元件「購物頁」呼叫了上層「業務層」的元件「訂單管理」（本課的規則：分層只連到同一層或更下面的層）。']);
  });
  it('layered: every part is in a layer, what stands outside is left alone, and a diagram without layers is told', () => {
    const d = layered({ nodes: [...PARTS, ['service', '報表'], ['person', '顧客'], ['external-system', '金流'], ['queue', '事件']], links: [...CALLS, ['call', '報表', '購物頁'], ['use', '顧客', '購物頁'], ['call', '金流', '訂單管理']] });
    expect(messages(d, 'style.layered')).toEqual(['服務「報表」不在任何一層裡（本課的規則：分層的圖裡，每個元件都在一層裡）。']);
    expect(marked(d, 'style.layered')).toEqual([[id(d, '報表')]]);
    expect(messages(pipeline(), 'style.layered')).toEqual(['圖上還沒有畫出任何一層（本課的規則：分層只連到同一層或更下面的層）。']);
    // A boundary is not a layer, beside layers or alone.
    expect(messages(containers(), 'style.layered')).toHaveLength(1);
    expect(messages(architecture({ layers: ['甲層'], boundary: '系統', nodes: [['component', '甲', '甲層'], ['component', '乙', '系統']], links: [['call', '乙', '甲']] }), 'style.layered')).toEqual(['元件「乙」不在任何一層裡（本課的規則：分層的圖裡，每個元件都在一層裡）。']);
  });
  it('strict layers: only to the next one; with one layer drawn there is nothing to skip', () => {
    expect(messages(withCall(['call', '購物頁', '訂單存取']), 'style.layered-strict')).toEqual(['「介面層」的元件「購物頁」呼叫了「資料層」的元件「訂單存取」，跳過了「業務層」（本課的規則：嚴格分層只連到同一層或緊鄰的下一層）。']);
    expect(messages(withCall(['call', '訂單存取', '購物頁']), 'style.layered-strict')).toEqual([]);
    const four = architecture({ layers: ['甲層', '乙層', '丙層', '丁層'], nodes: [['component', '甲', '甲層'], ['component', '丁', '丁層']], links: [['call', '甲', '丁']] });
    expect(messages(four, 'style.layered-strict')[0]).toContain('跳過了「乙層」、「丙層」');
    expect(messages(pipeline(), 'style.layered-strict')).toEqual([]);
  });
  it('MVC: the model depends on neither the view nor the controller', () => {
    expect(messages(mvc(['call', '購物車', '商品畫面'], ['call', '購物車', '購物控制器']), 'style.mvc')).toEqual([
      '模型「購物車」呼叫了畫面「商品畫面」（本課的規則：MVC 的模型不依賴畫面與控制器）。', '模型「購物車」呼叫了控制器「購物控制器」（本課的規則：MVC 的模型不依賴畫面與控制器）。']);
    const two = architecture({ nodes: [['model', '購物車'], ['model', '會員'], ['database', '庫']], links: [['call', '購物車', '會員'], ['read', '會員', '庫']] });
    expect(messages(two, 'style.mvc')).toEqual([]);
  });
  it('pipes and filters: one line, without forks, joins, loops, gaps or loose filters', () => {
    const tail = '（本課的規則：過濾器用管線接成一條，不分岔也不成環）。';
    const pipes = (...links: NonNullable<Parameters<typeof architecture>[0]['links']>) => messages(pipeline({ links }), 'style.pipeline');
    expect(pipes()).toEqual([`圖上還沒有任何管線${tail}`]);
    expect(pipes(...PIPES.slice(0, 2))).toEqual([`元件「輸出」沒有接在管線上${tail}`]);
    expect(pipes(PIPES[0], PIPES[2])).toEqual([`管線斷成了 2 段，起點分別是「讀檔」、「統計」${tail}`]);
    expect(pipes(...PIPES, ['pipe', '輸出', '讀檔'])).toEqual([`管線繞成了一圈：「讀檔」 → 「清理」 → 「統計」 → 「輸出」 → 「讀檔」${tail}`]);
    expect(pipes(PIPES[0], ['pipe', '讀檔', '統計'], PIPES[2])).toEqual([`元件「讀檔」的輸出分給了「清理」、「統計」${tail}`]);
    expect(pipes(['pipe', '讀檔', '統計'], ['pipe', '清理', '統計'], PIPES[2])).toEqual([`元件「統計」同時接了「讀檔」、「清理」的輸出${tail}`]);
    // A database the filters read is no filter.
    expect(messages(pipeline({ nodes: [...FILTERS, ['database', '檔案']], links: [...PIPES, ['read', '讀檔', '檔案']] }), 'style.pipeline')).toEqual([]);
  });
  it('events: no service deals with another but through a queue', () => {
    expect(messages(services({ links: [...EVENTS, ['call', '訂單服務', '通知服務'], ['pipe', '出貨服務', '通知服務']] }), 'style.events-via-queue')).toEqual([
      '服務「訂單服務」直接呼叫服務「通知服務」（本課的規則：服務之間只經由佇列傳事件）。', '服務「出貨服務」直接以管線連到服務「通知服務」（本課的規則：服務之間只經由佇列傳事件）。']);
    const page = services({ nodes: [...SERVICES, ['component', '畫面']], links: [...EVENTS, ['call', '畫面', '訂單服務']] });
    expect(messages(page, 'style.events-via-queue')).toEqual([]);
  });
  it('a database of one\'s own: one user each, however often it reads and writes', () => {
    expect(messages(services({ links: [...EVENTS, ['read', '訂單服務', '訂單庫']] }), 'style.own-database')).toEqual([]);
    const shared = services({ links: [...EVENTS, ['read', '通知服務', '訂單庫'], ['read', '出貨服務', '訂單庫']] });
    expect(messages(shared, 'style.own-database')).toEqual(['資料庫「訂單庫」被 3 個對象讀寫：「訂單服務」、「通知服務」、「出貨服務」（本課的規則：每個資料庫只屬於一個服務）。']);
    expect(marked(shared, 'style.own-database')).toEqual([[id(shared, '訂單庫')]]);
    expect(messages(services({ links: [...EVENTS, ['read', '通知服務', '訂單庫']] }), 'style.own-database')).toEqual(['資料庫「訂單庫」被 2 個對象讀寫：「訂單服務」、「通知服務」（本課的規則：每個資料庫只屬於一個服務）。']);
  });
});

describe('C4: the context diagram', () => {
  it('has exactly one system, and around it only people and external systems', () => {
    expect(messages(context(), 'c4.context')).toEqual([]);
    expect(messages(context({ nodes: OUTSIDE, links: [] }), 'c4.context')).toEqual(['脈絡圖要有恰好一個系統，這張圖有 0 個。']);
    expect(messages(context({ nodes: [['system', '網路商店'], ['system', '後台'], ...OUTSIDE] }), 'c4.context')).toEqual(['脈絡圖要有恰好一個系統，這張圖有 2 個。']);
    expect(messages(context({ nodes: [['system', '網路商店'], ...OUTSIDE, ['database', '商店庫'], ['container', '訂單API']] }), 'c4.context')).toEqual([
      '資料庫「商店庫」在系統的裡面：脈絡圖把整個系統畫成一個方塊，裡面的東西到容器圖才畫。', '容器「訂單API」在系統的裡面：脈絡圖把整個系統畫成一個方塊，裡面的東西到容器圖才畫。']);
    expect(messages(context({ boundary: '公司' }), 'c4.context')).toEqual(['脈絡圖不畫系統邊界「公司」：系統只是一個方塊。']);
  });
  it('says nothing about a diagram that is no context diagram', () => {
    expect(messages(layered(), 'c4.context')).toEqual([]);
    expect(messages(containers(), 'c4.context')).toEqual([]);
    expect(messages(context({ view: undefined, nodes: OUTSIDE, links: [] }), 'c4.context')).toEqual([]);
  });
});

describe('C4: the container diagram', () => {
  const tail = '（本課的規則：容器都畫在系統邊界裡，人物與外部系統在外面）。';
  it('opens one system: containers inside the boundary, the rest outside', () => {
    expect(messages(containers(), 'c4.container')).toEqual([]);
    expect(messages(containers({ boundary: undefined, nodes: INSIDE.map(([k, n]) => [k, n]) }), 'c4.container')).toEqual([`圖上還沒有系統邊界${tail}`]);
    expect(messages(containers({ nodes: INSIDE.map(([k, n, w]) => [k, n, n === '訂單API' ? undefined : w] as [string, string, string?]) }), 'c4.container')).toEqual([`容器「訂單API」畫在系統邊界外${tail}`]);
    expect(messages(containers({ nodes: [...INSIDE.slice(0, 3), ['person', '顧客', '網路商店'], ...OUTSIDE.slice(1)] }), 'c4.container')).toEqual([`人物「顧客」畫在系統邊界裡${tail}`]);
    expect(messages(containers({ nodes: [...INSIDE, ['system', '商店'], ['component', '購物車', '網路商店']] }), 'c4.container')).toEqual([`系統「商店」在容器圖裡要打開，畫成系統邊界${tail}`, `元件「購物車」是容器裡面的東西，容器圖還不畫它${tail}`]);
    expect(messages(layered(), 'c4.container')).toEqual([]);
  });
  const refine = '（本課的規則：容器圖與脈絡圖往來的對象與方向都相同）。';
  it('deals with the same parties in the same directions as the context diagram', () => {
    expect(messages(containers(), 'c4.refine', CONTEXT)).toEqual([]);
    // One relationship may become several, with other words on the lines.
    expect(messages(containers({ links: [...DEALS, ['use', '顧客', '訂單API', '查訂單'], ['call', '購物網站', '金流服務']] }), 'c4.refine', CONTEXT)).toEqual([]);
    expect(c4Difference(containers(), CONTEXT)).toEqual({ system: '網路商店', missing: [], extra: [], strangers: [] });
  });
  it('names what is missing', () => {
    const d = containers({ links: DEALS.filter(([, a, b]) => a !== '顧客' && b !== '金流服務') });
    expect(messages(d, 'c4.refine', CONTEXT)).toEqual([`脈絡圖有「顧客」連到「網路商店」，這張圖裡沒有任何容器接這件事${refine}`, `脈絡圖有「網路商店」連到「金流服務」，這張圖裡沒有任何容器做這件事${refine}`]);
    expect(marked(d, 'c4.refine', CONTEXT)).toEqual([[id(d, '顧客')], [id(d, '金流服務')]]);
    const gone = containers({ nodes: INSIDE.slice(0, 5), links: DEALS.slice(0, 4) });
    expect(marked(gone, 'c4.refine', CONTEXT)).toEqual([[]]);
  });
  it('names what is the other way round, once', () => {
    const d = containers({ links: [...DEALS.slice(0, 4), ['call', '訂單API', '物流系統']] });
    expect(messages(d, 'c4.refine', CONTEXT)).toEqual([`方向與脈絡圖相反：脈絡圖是「物流系統」連到「網路商店」，這張圖是「訂單API」連到「物流系統」${refine}`]);
    expect(marked(d, 'c4.refine', CONTEXT)).toEqual([['ke5']]);
  });
  it('names what is extra: another direction, or a party the context diagram does not know', () => {
    const both = containers({ links: [...DEALS, ['call', '金流服務', '訂單API', '通知'], ['call', '金流服務', '購物網站']] });
    expect(messages(both, 'c4.refine', CONTEXT)).toEqual([`這張圖有「金流服務」連到「訂單API」，脈絡圖沒有這個方向的關係${refine}`]);
    expect(marked(both, 'c4.refine', CONTEXT)).toEqual([['ke6', 'ke7']]);
    const more = containers({ nodes: [...INSIDE, ['external-system', '供應商']], links: [...DEALS, ['call', '訂單API', '供應商']] });
    expect(messages(more, 'c4.refine', CONTEXT)).toEqual([`「供應商」沒有出現在脈絡圖：打開系統不會多出外面的對象${refine}`]);
    expect(messages(containers({ nodes: [...INSIDE, ['person', '店員']] }), 'c4.refine', CONTEXT)).toHaveLength(1);
  });
  it('compares names as the learner reads them, and only the system the diagram opens', () => {
    const wide = { 'shop-context': context({ nodes: [['system', '網路商店'], ['person', ' 顧客 '], ...OUTSIDE.slice(1)], links: [['use', ' 顧客 ', '網路商店'], ['call', '網路商店', '金流服務'], ['call', '物流系統', '網路商店'], ['call', '金流服務', '物流系統']] }) };
    expect(messages(containers(), 'c4.refine', wide)).toEqual([]);
    // Outside parties dealing with each other are no business of the system's.
    expect(messages(containers({ links: [...DEALS, ['call', '物流系統', '金流服務']] }), 'c4.refine', CONTEXT)).toEqual([]);
  });
  it('checks nothing without the context diagram', () => {
    expect(messages(containers(), 'c4.refine')).toEqual([]);
    expect(messages(containers({ refines: undefined }), 'c4.refine', CONTEXT)).toEqual([]);
    expect(messages(containers({ refines: { ...SHOP, node: 'x' } }), 'c4.refine', CONTEXT)).toEqual([]);
  });
});

describe('what a change affects', () => {
  const names = (d: ModelDiagram, of: string) => { const x = impactOf(d, id(d, of)), say = (ids: string[]) => ids.map(i => d.nodes.find(n => n.id === i)!.name); return [say(x.direct), say(x.indirect)]; };
  it('in layers: what calls it, and what calls that; never what it calls', () => {
    expect(names(layered(), '購物頁')).toEqual([[], []]);
    expect(names(layered(), '訂單管理')).toEqual([['購物頁'], []]);
    expect(names(layered(), '訂單存取')).toEqual([['訂單管理'], ['購物頁']]);
    expect(names(layered(), '訂單庫')).toEqual([['訂單存取'], ['購物頁', '訂單管理']]);
  });
  it('through a queue: the subscribers of what is published, not the publisher', () => {
    expect(names(services(), '訂單服務')).toEqual([['出貨服務', '通知服務'], []]);
    expect(names(services(), '通知服務')).toEqual([[], []]);
    expect(names(services(), '訂單事件')).toEqual([['訂單服務', '出貨服務', '通知服務'], []]);
    // Two publishers of one queue do not affect each other.
    const two = services({ nodes: [...SERVICES, ['service', '退貨服務']], links: [...EVENTS, ['publish', '退貨服務', '訂單事件', '訂單退貨']] });
    expect(names(two, '退貨服務')).toEqual([[], []]);
    // What goes into another queue does not reach it.
    const other = services({ nodes: [...SERVICES, ['queue', '退貨事件']], links: [['publish', '訂單服務', '退貨事件'], ['subscribe', '通知服務', '訂單事件']] });
    expect(names(other, '訂單服務')).toEqual([[], []]);
    expect(names(services({ links: [['publish', '訂單服務', '訂單事件'], ['subscribe', '通知服務', '訂單事件', '任何事']] }), '訂單服務')).toEqual([['通知服務'], []]);
  });
  it('through a direct call, in contrast, the caller too', () => {
    const direct = services({ links: [['call', '訂單服務', '通知服務'], ['call', '訂單服務', '出貨服務']] });
    expect(names(direct, '通知服務')).toEqual([['訂單服務'], []]);
    expect(names(direct, '訂單服務')).toEqual([[], []]);
  });
  it('along a pipe: the filters after it; a loop stops', () => {
    expect(names(pipeline(), '清理')).toEqual([['統計'], ['輸出']]);
    expect(names(pipeline({ links: [...PIPES, ['pipe', '輸出', '讀檔']] }), '清理')).toEqual([['統計'], ['讀檔', '輸出']]);
  });
  it('the people who use it', () => expect(names(containers(), '訂單API')).toEqual([['購物網站', '物流系統'], ['顧客']]));
  it('in a class diagram: every relationship in its direction, an association both ways', () => {
    const d = classes({ nodes: [['abstract', '付款方式'], ['class', '刷卡'], ['class', '訂單'], ['class', '明細'], ['interface', '可列印'], ['class', '報表'], ['class', '顧客'], ['class', '地址']],
      links: [['generalization', '刷卡', '付款方式'], ['navigable', '訂單', '付款方式'], ['composition', '訂單', '明細'], ['realization', '訂單', '可列印'], ['dependency', '報表', '可列印'], ['association', '顧客', '訂單'], ['aggregation', '顧客', '地址']] });
    expect(names(d, '付款方式')).toEqual([['刷卡', '訂單'], ['顧客']]);
    expect(names(d, '明細')).toEqual([['訂單'], ['顧客']]);
    expect(names(d, '可列印')).toEqual([['訂單', '報表'], ['顧客']]);
    expect(names(d, '顧客')).toEqual([['訂單'], []]);
    expect(names(d, '地址')).toEqual([['顧客'], ['訂單']]);
    expect(names(d, '刷卡')).toEqual([[], []]);
    expect(dependencies(d).filter(([a]) => a === id(d, '顧客'))).toHaveLength(2);
    expect(dependencies(classes({ nodes: [['class', '員工']], links: [['association', '員工', '員工']] }))).toEqual([]);
  });
  it('is written out for an example', () => {
    expect(impactLines(layered(), ['訂單存取', '購物頁', '訂單管理', '沒有的'])).toEqual([
      '改動「訂單存取」：直接依賴它的是「訂單管理」，再經由它們依賴它的是「購物頁」，一共 2 個要檢查。', '改動「購物頁」：圖上沒有別的元素依賴它。', '改動「訂單管理」：直接依賴它的是「購物頁」，一共 1 個要檢查。']);
  });
  it('as a check: exactly these, or none of these, with the way the change takes', () => {
    expect(ask({ check: 'impact', of: '訂單存取', is: ['購物頁', '訂單管理'] })).toBeUndefined();
    expect(ask({ check: 'impact', of: '訂單存取', spares: ['庫存管理'] })).toBeUndefined();
    expect(ask({ check: 'impact', of: '購物頁', is: [] })).toBeUndefined();
    expect(ask({ check: 'impact', of: '訂單存取', is: ['訂單管理'] })).toBe('依你的圖，改動「訂單存取」會影響「購物頁」（依賴的順序：「購物頁」 → 「訂單管理」 → 「訂單存取」），但它不應該受影響。');
    expect(ask({ check: 'impact', of: '訂單管理', spares: ['購物頁'] })).toBe('依你的圖，改動「訂單管理」會影響「購物頁」（依賴的順序：「購物頁」 → 「訂單管理」），但它不應該受影響。');
    expect(ask({ check: 'impact', of: '購物頁', is: ['訂單管理'] })).toBe('依你的圖，改動「購物頁」不會影響「訂單管理」，但它應該受影響。');
    expect(ask({ check: 'impact', of: '購物頁', is: ['報表'], spares: ['金流'] })).toBe('要先畫出「報表」與「金流」，才能檢查改動「購物頁」會影響誰。');
    // The shortest way, and from a loop.
    const loop = pipeline({ links: [...PIPES, ['pipe', '輸出', '讀檔'], ['call', '輸出', '清理']] });
    expect(ask({ check: 'impact', of: '清理', spares: ['讀檔'] }, loop)).toContain('「讀檔」 → 「輸出」 → 「清理」');
  });
});

describe('an exercise', () => {
  it('accepts the reference and refuses each mistake on its own item', () => {
    const e = layeredExercise(), c = containerExercise();
    expect(checkModel(e, e.solution).failures).toEqual([]);
    expect(checkModel(c, c.solution).failures).toEqual([]);
    for (const x of [e, c]) for (const m of x.mistakes) expect(checkModel(x, m.diagram).failures.map(f => f.rule), m.why).toContain(m.rule);
  });
  it('asks from a reference for every layer, element and relationship', () => {
    const checks = fromReference(layered());
    expect(checks.filter(c => c.check === 'node')).toHaveLength(LAYERS.length + PARTS.length);
    expect(checks.find(c => c.id === 'ref:node:訂單存取')).toMatchObject({ kind: 'component', in: '資料層' });
    expect(checks.filter(c => c.check === 'edge')).toHaveLength(CALLS.length);
    const asked = fromReference(services()).filter(c => c.check === 'edge');
    expect(asked[0]).toMatchObject({ id: 'ref:edge:publish:訂單服務>訂單事件:訂單成立', edgeLabel: '訂單成立' });
    const wrong = services({ links: [['publish', '訂單服務', '訂單事件', '訂單取消'], ...EVENTS.slice(1)] });
    expect(asked.map(a => assertionMessage(a, wrong)).filter(Boolean)).toEqual(['「訂單服務」 發布 「訂單事件」 的說明不對。']);
  });
});

describe('the validator', () => {
  it('accepts the fixtures', () => {
    expect(modelContentProblems(layeredContent())).toEqual([]);
    expect(modelContentProblems(c4Content())).toEqual([]);
  });
  const first = (c: Parameters<typeof modelContentProblems>[0]) => modelContentProblems(c)[0];
  it('keeps views and refines to the notations that have them', () => {
    const shown = (diagram: ModelDiagram) => first(layeredContent({}, { diagram, impact: undefined }));
    expect(shown({ ...layered(), refines: SHOP })).toBe('diagram layered-example: only a DFD refines a process of another diagram, and a C4 container diagram a system');
    expect(shown({ ...context(), refines: SHOP })).toBe('diagram layered-example: a context diagram is the top level and refines nothing');
    expect(shown({ notation: 'class', nodes: [], edges: [], view: 'context' })).toBe('diagram layered-example: only a DFD or an architecture diagram can be a context view');
    expect(shown({ notation: 'dfd', nodes: [], edges: [], view: 'container' })).toBe('diagram layered-example: the dfd notation has no container view');
    expect(shown({ ...containers(), refines: { diagram: '', node: 'x' } })).toBe('diagram layered-example: refines needs a diagram and a process');
  });
  it('a container diagram opens the system of a context diagram', () => {
    const opened = (refines: ModelDiagram['refines']) => first(c4Content({}, { diagram: containers({ refines }) }));
    expect(opened(undefined)).toBeUndefined();
    expect(opened({ diagram: 'nowhere', node: 'cn1' })).toBe('diagram shop-containers: refines nowhere, which is not a diagram it can refer to');
    expect(opened({ diagram: 'shop-context', node: 'cn2' })).toBe('diagram shop-containers: refines shop-context:cn2, which is not the system of a C4 context diagram');
    expect(opened({ diagram: 'shop-containers', node: 'cn1' })).toBe('diagram shop-containers: refines itself');
    // A diagram with a system that is no context diagram is not one to open.
    const plain = c4Content({}, {});
    plain.diagrams[0] = { ...plain.diagrams[0], diagram: context({ view: undefined }) };
    expect(modelContentProblems(plain)).toContain('diagram shop-containers: refines shop-context:cn1, which is not the system of a C4 context diagram');
  });
  it('an example breaks only what it says it shows', () => {
    const d = withCall(['call', '訂單存取', '購物頁']);
    expect(first(layeredContent({}, { diagram: d, shows: ['style.layered'], impact: undefined }))).toBeUndefined();
    expect(first(layeredContent({}, { diagram: withCall(['call', '訂單庫', '訂單存取']) }))).toBe('diagram layered-example: breaks comp.ends, which it does not say it shows');
    expect(first(c4Content({}, { diagram: containers({ links: DEALS.slice(1) }) }))).toBe('diagram shop-containers: breaks c4.refine, which it does not say it shows');
    expect(first(layeredContent({}, { at: { n1: [0, 0] } }))).toContain('at gives grid cells');
  });
  it('an example\'s changes are of its own elements, in a class or architecture diagram', () => {
    const at = 'diagram layered-example: ';
    expect(first(layeredContent({}, { impact: [] }))).toBe(`${at}impact needs 1–6 distinct elements`);
    expect(first(layeredContent({}, { impact: ['購物頁', ' 購物頁'] }))).toBe(`${at}impact needs 1–6 distinct elements`);
    expect(first(layeredContent({}, { impact: ['介面層'] }))).toBe(`${at}impact names 介面層, which is not in the diagram`);
    expect(first(layeredContent({}, { diagram: { notation: 'state', nodes: [], edges: [] } }))).toBe(`${at}impact follows a change only in class and architecture diagrams`);
  });
  it('a check of a change names terms, and says what is affected or spared', () => {
    const problem = (c: Bare) => first(layeredContent({ checks: [{ id: 'q', label: 'q', ...c } as ModelAssertion], mistakes: layeredExercise().mistakes.slice(0, 3) }));
    const at = 'exercise layered-exercise: check q';
    expect(problem({ check: 'impact', of: '購物頁', is: [] })).toBeUndefined();
    expect(problem({ check: 'impact', of: '購物頁' })).toBe(`${at} needs what is affected (is) or what is spared (spares)`);
    expect(problem({ check: 'impact', of: '購物頁', spares: [] })).toBe(`${at} needs what is affected (is) or what is spared (spares)`);
    expect(problem({ check: 'impact', of: '購物頁', spares: ['購物頁'] })).toBe(`${at} names an element twice`);
    expect(problem({ check: 'impact', of: '顧客', is: [] })).toBe(`${at} names 顧客, which is not a term`);
  });
  it('an optional rule of another style may be turned on, and checked in one diagram only', () => {
    expect(first(layeredContent({ rules: ['style.layered', 'style.layered-strict', 'style.mvc'] }))).toBeUndefined();
    expect(first(layeredContent({ rules: ['comp.ends'] }))).toContain('turns on comp.ends, which is not an optional rule of the component notation');
  });
});

describe('the text version', () => {
  it('says each layer\'s place, each element\'s kind and who starts each relationship', () => {
    const lines = describeModel(layered());
    expect(lines.slice(0, 3)).toEqual(['層「介面層」（由上到下第 1 層）：裡面有元件「購物頁」。', '層「業務層」（由上到下第 2 層）：裡面有元件「訂單管理」、元件「庫存管理」。', '層「資料層」（由上到下第 3 層）：裡面有元件「訂單存取」。']);
    expect(lines).toContain('元件「購物頁」（在層「介面層」內）。');
    expect(lines).toContain('資料庫「訂單庫」（在層外）。');
    expect(lines.slice(-2)).toEqual(['元件「訂單存取」從資料庫「訂單庫」讀取資料。', '元件「訂單存取」把資料寫入資料庫「訂單庫」。']);
    expect(describeModel(services()).filter(l => l.includes('事件「'))).toEqual(['服務「訂單服務」把事件「訂單成立」發布到佇列「訂單事件」。', '服務「出貨服務」訂閱佇列「訂單事件」的事件「訂單成立」。', '服務「通知服務」訂閱佇列「訂單事件」的事件「訂單成立」。']);
    expect(describeModel(pipeline()).at(-1)).toBe('元件「統計」的輸出經由管線送進元件「輸出」。');
  });
  it('starts a C4 diagram with which view it is', () => {
    expect(describeModel(context())[0]).toBe('這張是 C4 的脈絡圖：整個系統畫成一個方塊，只畫它與人物、外部系統的關係。');
    expect(describeModel(containers(), new Map(), CONTEXT)[0]).toBe('這張是 C4 的容器圖：把系統「網路商店」打開來，畫出裡面的容器。');
    expect(describeModel(containers())[0]).toBe('這張是 C4 的容器圖：把系統打開來，畫出裡面的容器。');
    expect(describeModel(context()).slice(-3)).toEqual(['人物「顧客」使用系統「網路商店」：購物。', '系統「網路商店」呼叫外部系統「金流服務」：請款。', '外部系統「物流系統」呼叫系統「網路商店」。']);
    expect(describeModel(containers())).toContain('系統邊界「網路商店」：裡面有容器「購物網站」、容器「訂單API」、資料庫「商店庫」。');
  });
});

describe('the drawing', () => {
  const all = () => [layered(), services(), pipeline(), mvc(['call', '商品畫面', '購物控制器'], ['call', '購物控制器', '購物車']), context(), containers()];
  it('covers nothing: boxes apart, inside the drawing, wide enough for their names, every line on its two ends', () => {
    for (const d of all()) {
      const l = layoutComponent(d), boxes = [...l.nodes.values()];
      expect(boxes).toHaveLength(d.nodes.length);
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => expect(overlap(a, b), `${a.id} ${b.id}`).toBe(false)));
      for (const n of d.nodes) expect(l.nodes.get(n.id)!.sw).toBeGreaterThanOrEqual(textWidth(n.name) + 16);
      for (const b of boxes) expect([b.x >= 0, b.y >= 0, b.x + b.width <= l.width, b.y + b.height <= l.height]).toEqual([true, true, true, true]);
      for (const e of l.edges) {
        const touches = (nodeId: string, p: { x: number; y: number }) => { const b = l.nodes.get(nodeId)!; return (p.x === b.sx || p.x === b.sx + b.sw) && p.y >= b.sy && p.y <= b.sy + b.sh; };
        expect([touches(e.edge.from, e.points[0]), touches(e.edge.to, e.points.at(-1)!)], `${d.nodes[0].name} ${e.edge.id}`).toEqual([true, true]);
        // The arrow points into the target: away from it is where the line comes from.
        const [p, q] = [e.points.at(-2)!, e.points.at(-1)!];
        expect([Math.sign(p.x - q.x), e.out.y]).toEqual([e.out.x, 0]);
      }
    }
  });
  it('stacks the layers from top to bottom, whatever calls what', () => {
    const l = layoutComponent(withCall(['call', '訂單存取', '購物頁'])), top = (name: string) => l.bands.find(b => b.group?.name === name)!;
    expect(l.bands.map(b => b.group?.name)).toEqual([...LAYERS, undefined]);
    expect(top('介面層').y + top('介面層').height).toBeLessThanOrEqual(top('業務層').y);
    for (const [, name, layer] of PARTS) if (layer) { const b = top(layer), n = l.nodes.get(id(layered(), name))!; expect([n.y >= b.y, n.y + n.height <= b.y + b.height]).toEqual([true, true]); }
  });
  it('puts a queue between its publisher and its subscribers, whose lines still end at the queue', () => {
    const d = services(), l = layoutComponent(d), x = (name: string) => l.nodes.get(id(d, name))!;
    expect(x('訂單服務').sx).toBeLessThan(x('訂單事件').sx);
    expect(x('訂單事件').sx).toBeLessThan(x('出貨服務').sx);
    const line = l.edges.find(e => e.edge.kind === 'subscribe')!;
    expect(line.edge).toEqual(d.edges[1]);
    expect([line.points[0].x, line.points.at(-1)!.x, line.out]).toEqual([x('出貨服務').sx, x('訂單事件').sx + x('訂單事件').sw, { x: 1, y: 0 }]);
  });
  it('puts the people above the boundary, in a band that is not drawn', () => {
    const l = layoutComponent(containers()), customer = l.nodes.get(id(containers(), '顧客'))!, shop = l.bands.find(b => b.group)!;
    expect(l.bands.map(b => b.group?.name)).toEqual([undefined, '網路商店', undefined]);
    expect(customer.y + customer.height).toBeLessThan(shop.y);
    // Without a boundary or layers there is one band, with the people in it.
    expect(layoutComponent(context()).bands).toHaveLength(1);
    expect(layoutComponent(layered()).nodes).toEqual(layoutFlow(layered()).nodes);
  });
  it('is the same every time, and changes nothing in the diagram', () => {
    for (const d of all()) { const before = JSON.stringify(d); expect(layoutComponent(d)).toEqual(layoutComponent(d)); expect(JSON.stringify(d)).toBe(before); }
  });
  it('labels a line with what it does, never over a box or another label', () => {
    expect([...layered().edges, ...services().edges.slice(0, 2), ...pipeline().edges.slice(0, 1), context().edges[0]].map(e => lineText({ notation: 'component' }, e)))
      .toEqual(['', '', '', '讀取', '寫入', '發布：訂單成立', '訂閱：訂單成立', '管線', '購物']);
    for (const d of all()) {
      const l = layoutComponent(d), labels = l.edges.flatMap(e => { const text = lineText(d, e.edge), w = textWidth(text); return text ? [{ id: text, x: e.label.x - w / 2, y: e.label.y - 11, width: w, height: 13 }] : []; });
      labels.forEach((a, i) => { for (const b of [...labels.slice(i + 1), ...l.nodes.values()]) expect(overlap(a, b), `${a.id} ${b.id}`).toBe(false); });
    }
  });
  it('holds that for 300 made-up diagrams: no label on another line either, no line through a box', () => {
    let seed = 20261212;
    const random = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
    for (let k = 0; k < 300; k++) {
      const layers = k % 3 ? [] : LAYERS, count = 3 + random(6), kinds = ['component', 'service', 'database', 'queue'], links = ['call', 'read', 'write', 'publish', 'subscribe'];
      const nodes = [...Array(count).keys()].map((i): [string, string, string?] => [kinds[random(4)], `元件${'甲乙丙丁戊己庚辛'[i]}`, ...layers.length && random(5) ? [layers[random(3)]] : []] as [string, string, string?]);
      const d = architecture({ layers, nodes, links: [...Array(count + random(count)).keys()].flatMap(() => {
        const [a, b] = [random(count), random(count)];
        return a === b ? [] : [[links[random(5)], nodes[a][1], nodes[b][1], ...random(3) ? [] : ['訂單成立']] as [string, string, string, string?]];
      }) });
      const l = layoutComponent(d), boxes = [...l.nodes.values()].map(n => ({ id: n.id, x: n.sx, y: n.sy, width: n.sw, height: n.sh }));
      const lines = l.edges.map(e => ({ id: e.edge.id, parts: e.points.slice(1).map((q, i) => ({ x: Math.min(q.x, e.points[i].x), y: Math.min(q.y, e.points[i].y), width: Math.abs(q.x - e.points[i].x), height: Math.abs(q.y - e.points[i].y) })) }));
      const labels = l.edges.flatMap(e => { const text = lineText(d, e.edge), w = textWidth(text); return text ? [{ id: e.edge.id, x: e.label.x - w / 2, y: e.label.y - 11, width: w, height: 13 }] : []; });
      labels.forEach((a, i) => {
        for (const b of [...labels.slice(i + 1), ...boxes]) expect(overlap(a, b), `${k}: ${a.id} on ${b.id}`).toBe(false);
        for (const line of lines) if (line.id !== a.id) expect(line.parts.some(part => overlap(a, part)), `${k}: ${a.id} on the line ${line.id}`).toBe(false);
      });
      for (const line of lines) for (const b of boxes) expect(line.parts.some(part => overlap({ ...b, x: b.x + 1, y: b.y + 1, width: b.width - 2, height: b.height - 2 }, part)), `${k}: the line ${line.id} through ${b.id}`).toBe(false);
    }
  });
  it('keeps a line straight where nothing is in its way', () => {
    // One relationship each: one turn at most, and none between two elements on one line.
    const bends = (d: ReturnType<typeof layered>) => layoutComponent(d).edges.map(e => e.points.filter((p, i, all) => i && i < all.length - 1 && (all[i - 1].y === p.y) !== (p.y === all[i + 1].y)).length);
    expect(bends(pipeline())).toEqual([0, 0, 0]);
    expect(bends(layered({ links: CALLS.slice(0, 4) }))).toEqual([2, 2, 2, 2]);
  });
  it('gives each line in a label column the height it comes in at, else the one it goes on at, else the nearest free one', () => {
    const column = (borders: number[], ...lines: [label: boolean, ...ys: number[]][]) => { const c = lines.map(([label, ...ys]) => ({ label, ys, at: 1 })); straighten(c, borders); return c.map(x => x.ys[1]); };
    // Alone; two at one height, where the second goes on elsewhere; three, where the third has only its own place left.
    expect(column([], [false, 100, 50, 200])).toEqual([100]);
    expect(column([], [false, 100, 50, 200], [false, 100, 60, 300])).toEqual([100, 300]);
    expect(column([], [false, 100, 50, 100], [false, 100, 60, 100])).toEqual([100, 60]);
    expect(column([], [false, 100, 100, 100], [false, 100, 100, 100], [false, 93, 100, 93])).toEqual([100, 108, 92]);
    // A label chooses first, and keeps 20 above its line and 6 below free (26 from another label); a line may pass 8 from a line.
    expect(column([], [false, 90, 50, 200], [true, 100, 70, 200])).toEqual([200, 100]);
    expect(column([], [false, 80, 50, 200], [true, 100, 70, 200])).toEqual([80, 100]);
    expect(column([], [false, 105, 50, 200], [true, 100, 70, 200])).toEqual([200, 100]);
    expect(column([], [false, 106, 50, 200], [true, 100, 70, 200])).toEqual([106, 100]);
    expect(column([], [true, 125, 60, 300], [true, 100, 50, 200])).toEqual([300, 100]);
    expect(column([], [true, 126, 60, 300], [true, 100, 50, 200])).toEqual([126, 100]);
    expect(column([], [false, 92, 60, 300], [false, 100, 50, 200])).toEqual([92, 100]);
    // No label on a band's edge; a line may cross it.
    expect(column([95], [true, 100, 50, 200], [false, 95, 60, 95])).toEqual([200, 95]);
    expect(column([80, 106], [true, 100, 50, 200])).toEqual([100]);
  });
  it('example and exercise share one fixture', () => expect(layeredExample().diagram).toEqual(layeredExercise().solution));
});
