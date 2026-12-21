import type { FaultsExplorer } from '@/lib/agent/faults';

/* AE1 `faults` (AG22): a small shop with a card gateway, two text-message providers and a stock lookup. Every number is made up for the tests. */
export const FAULTS: FaultsExplorer = {
  view: 'faults', id: 'f', title: 't', description: 'd', case: 'busy',
  tools: [
    { id: 'pay', label: '刷卡', effect: '一筆扣款', ms: 1200, early: 300, tokens: 90, keyed: true },
    { id: 'sms', label: '簡訊', effect: '一則簡訊', ms: 800, early: 300, tokens: 60 },
    { id: 'sms2', label: '備用簡訊', effect: '一則簡訊', ms: 1500, early: 400, tokens: 60 },
    { id: 'stock', label: '查庫存', ms: 600, early: 300, tokens: 120 },
  ],
  cases: [
    { id: 'busy', label: '忙線一次', text: 't', tool: 'pay', items: ['a', 'b', 'c'], faults: [{ tool: 'pay', call: 2, when: 'before', kind: 'temporary' }], degraded: 'later' },
    { id: 'lost', label: '回應遺失', text: 't', tool: 'pay', items: ['a', 'b', 'c'], faults: [{ tool: 'pay', call: 2, when: 'after', kind: 'temporary' }], degraded: 'later' },
    { id: 'wrong', label: '請求有誤', text: 't', tool: 'pay', items: ['a', 'b', 'c'], faults: [{ tool: 'pay', call: 2, when: 'before', kind: 'permanent' }], degraded: 'later' },
    { id: 'down', label: '整個掛掉', text: 't', tool: 'sms', backup: 'sms2', items: ['a', 'b', 'c'], faults: [{ tool: 'sms', call: 1, when: 'before', kind: 'temporary', lasts: 20 }], degraded: 'later' },
    { id: 'slow', label: '很慢', text: 't', tool: 'pay', items: ['a', 'b', 'c'], faults: [{ tool: 'pay', call: 1, when: 'slow', kind: 'temporary', ms: 3000 }], degraded: 'later' },
    { id: 'read', label: '只是查詢', text: 't', tool: 'stock', items: ['x', 'y', 'z'], faults: [{ tool: 'stock', call: 1, when: 'before', kind: 'temporary' }], degraded: 'later' },
    { id: 'asked', label: '要求等待', text: 't', tool: 'pay', items: ['a'], faults: [{ tool: 'pay', call: 1, when: 'before', kind: 'temporary', asks: 3 }], degraded: 'later' },
  ],
  policy: { base: 500, cap: 4000 }, seed: 7, crowd: 40, timeouts: [1000, 2000, 5000], retries: [0, 1, 2, 3, 5], breakers: [0, 2, 3], base: 200, reply: 50, errorTokens: 40,
  settings: { timeout: 2000, retries: 2, wait: 'exponential', key: false, retry: 'temporary', backup: false, breaker: 0, degrade: false },
  switches: ['timeout', 'retries', 'wait', 'key', 'retry', 'backup', 'breaker', 'degrade'],
};
