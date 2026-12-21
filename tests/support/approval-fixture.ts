import type { ApprovalExplorer } from '@/lib/agent/approval';

/* AE2 `approval` (AG16): a small shop for the tests: a note that needs no gate, a mail, a payment and a refund; four cases. Labels are plain English. */
export const SHOP: ApprovalExplorer = {
  view: 'approval', id: 'shop', title: 't', description: 'd', request: 'Do the day.', case: 'fine', switches: ['ask', 'save', 'timeout', 'over'],
  actions: [
    { id: 'note', label: 'update the note', does: 'a changed note', undo: 'easy', allow: [], seconds: 2, tokens: 100 },
    { id: 'mail', label: 'send a mail', does: 'a mail', undo: 'never', allow: ['approve', 'edit', 'reject'], seconds: 4, tokens: 200 },
    { id: 'pay', label: 'pay a bill', does: 'a payment', undo: 'never', allow: ['approve', 'reject'], seconds: 5, tokens: 300 },
    { id: 'refund', label: 'refund a fee', does: 'a refund', undo: 'hard', allow: ['approve', 'edit', 'reject'], seconds: 6, tokens: 400 },
  ],
  human: { careful: 2, blind: 3 }, holds: 100, timeouts: [60, 600], overs: [1000],
  start: { ask: 'mid', save: false, timeout: 600, onTimeout: 'cancel', over: 0 },
  cases: [
    { id: 'fine', label: 'a fine day', steps: [{ action: 'note', amount: 0, people: 0, reply: 'approve' }, { action: 'mail', amount: 0, people: 1, reply: 'approve', wait: 20 }, { action: 'pay', amount: 5000, people: 1, reply: 'approve', wait: 30 }] },
    { id: 'wrong', label: 'one is wrong', steps: [{ action: 'note', amount: 0, people: 0, reply: 'approve' }, { action: 'mail', amount: 0, people: 30, right: { amount: 0, people: 3 }, reply: 'edit', wait: 40 },
      { action: 'pay', amount: 500, people: 1, reply: 'approve', wait: 50 }, { action: 'refund', amount: 12000, people: 1, right: { amount: 1200, people: 1 }, reply: 'edit', wait: 60 }] },
    { id: 'refused', label: 'not to be done', steps: [{ action: 'mail', amount: 0, people: 1, reply: 'approve', wait: 10 }, { action: 'refund', amount: 12000, people: 1, right: null, reply: 'reject', wait: 25 }, { action: 'pay', amount: 5000, people: 1, reply: 'approve', wait: 30 }] },
    { id: 'silent', label: 'nobody answers', steps: [{ action: 'note', amount: 0, people: 0, reply: 'approve' }, { action: 'pay', amount: 20000, people: 1, reply: 'approve', wait: 700 }, { action: 'mail', amount: 0, people: 1, reply: 'approve', wait: 10 }] },
  ],
};
