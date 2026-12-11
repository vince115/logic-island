import type { NotationProfile } from './profiles';

/*
 * MD5: the notations of behaviour, kept beside profiles.ts (which holds the others) so each file stays short: UML
 * activity diagrams and UML state machines. Plain literals only, like profiles.ts: nothing runs at import.
 */

/**
 * The site's UML activity subset (§5.2): an initial node, final nodes, actions, decisions and merges, forks and joins,
 * control flows (a decision's carry guards, `else` at most once) and partitions (swimlanes). It shares BPMN's flow core
 * and layered layout. Not in the subset: object flows, interruptible regions, flow final nodes, signals.
 */
export const ACTIVITY_PROFILE: NotationProfile = {
  name: '活動圖',
  standard: 'UML',
  nodes: { initial: '起始點', final: '終點', action: '動作', decision: '決策', merge: '合併', fork: '分叉', join: '匯合' },
  groups: { partition: { label: '泳道', max: 6 } },
  edges: {
    flow: { label: '控制流', directed: true, kinded: true, labelName: '守衛', option: '下一步',
      endsText: '起始點、動作、決策、合併、分叉或匯合到動作、決策、合併、分叉、匯合或終點（起始點沒有流入、終點沒有流出）',
      ends: [
        ['initial', 'action'], ['initial', 'decision'], ['initial', 'merge'], ['initial', 'fork'], ['initial', 'join'], ['initial', 'final'],
        ['action', 'action'], ['action', 'decision'], ['action', 'merge'], ['action', 'fork'], ['action', 'join'], ['action', 'final'],
        ['decision', 'action'], ['decision', 'decision'], ['decision', 'merge'], ['decision', 'fork'], ['decision', 'join'], ['decision', 'final'],
        ['merge', 'action'], ['merge', 'decision'], ['merge', 'merge'], ['merge', 'fork'], ['merge', 'join'], ['merge', 'final'],
        ['fork', 'action'], ['fork', 'decision'], ['fork', 'merge'], ['fork', 'fork'], ['fork', 'join'], ['fork', 'final'],
        ['join', 'action'], ['join', 'decision'], ['join', 'merge'], ['join', 'fork'], ['join', 'join'], ['join', 'final']],
      sentence: (a, b, label) => !label ? `${a}之後是${b}。` : label.trim().toLowerCase() === 'else' ? `${a}在其他守衛都不成立時（else）接到${b}。` : `${a}在「${label}」成立時接到${b}。` },
  },
  rules: ['model.ends', 'act.duplicate', 'model.duplicate-edge', 'act.start-end', 'act.unreachable', 'act.dead-end', 'act.node-degree', 'act.degree',
    'act.guards', 'act.loop', 'act.pairing', 'act.partition'],
  insideByDefault: ['initial', 'final', 'action', 'decision', 'merge', 'fork', 'join'],
  placeOnAdd: true,
  flow: { edge: 'flow', start: ['initial'], end: ['final'], task: ['action'], xor: ['decision', 'merge'], and: ['fork', 'join'] },
  pathEdges: ['flow'],
  layout: 'layered',
  reference: '種類、所在的泳道、方向與守衛',
};

/**
 * The site's UML state machine subset (§5.2): an initial pseudostate, states and final states, and transitions 「事件
 * [守衛] / 動作」 (`label`, `guard`, `action`), also from a state to itself. Not in the subset: composite and history
 * states, orthogonal regions, choices and junctions, entry, exit and do activities, completion transitions.
 */
export const STATE_PROFILE: NotationProfile = {
  name: '狀態圖',
  standard: 'UML',
  nodes: { initial: '起始點', state: '狀態', final: '結束狀態' },
  groups: {},
  relation: '轉移',
  edges: {
    transition: { label: '轉移', directed: true, kinded: true, self: true, labelName: '事件', byLabel: true, option: '收到事件時換到另一個狀態', roles: ['從', '到'],
      endsText: '起始點到狀態，狀態到狀態（可以是自己）或結束狀態（起始點沒有流入、結束狀態沒有流出）',
      ends: [['initial', 'state'], ['state', 'state'], ['state', 'final']],
      sentence: (a, b, label, x) => {
        const does = x?.action ? `，並執行「${x.action}」` : '', guard = x?.guard ? `「${x.guard}」` : '';
        if (x?.kinds?.[0] === 'initial') return `一開始${label || guard ? `（轉移上寫了${label ? `「${label}」` : ''}${guard}）` : ''}在${b}${does}。`;
        const when = label ? `收到「${label}」${guard && `而且${guard}成立`}時` : `（沒有寫事件${guard && `，守衛是${guard}`}）`;
        return `${a}${when}，${a === b ? '留在原來的狀態' : `換到${b}`}${does}。`;
      } },
  },
  rules: ['model.ends', 'model.duplicate', 'state.initial', 'state.unreachable', 'state.event', 'state.nondeterministic', 'state.dead-end', 'state.unhandled'],
  insideByDefault: [],
  pathEdges: ['transition'],
  layout: 'layered',
  layoutRoots: ['initial'],
  labelColumns: true,
  reference: '種類、方向、事件、守衛與動作',
};
