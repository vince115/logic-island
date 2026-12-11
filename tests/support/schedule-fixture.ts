import type { CaseScenario } from '@/lib/case/types';

/*
 * CA6: a schedule worked out by hand (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §28). Days from 0:
 *   A 3 (0–3), B 4 after A (3–7), C 2 after A (3–5, float 2), D 5 after B and C (7–12), E 3 after A (3–6, float 6),
 *   F 2 after D and E (12–14). Total 14, one critical path A → B → D → F.
 * C taking 4 days keeps 14 with a second path A → C → D → F; 5 days makes 15 on that path alone; D taking 3 makes 12.
 * The velocity of the last 3 of 18, 24, 21, 27 is 72 ÷ 3 = 24.0; 100 points are 4.17 → 5 sprints (4 at 27, 5 at 21).
 */
export const schedule = (worked = false): CaseScenario => ({
  id: 'plan', title: '社團網站的時程', description: '六個工作要排進時程。',
  schedule: {
    tasks: [
      { id: 'A', name: '訪談需求', days: 3, after: [] }, { id: 'B', name: '設計畫面', days: 4, after: ['A'] }, { id: 'C', name: '建資料庫', days: 2, after: ['A'] },
      { id: 'D', name: '寫程式', days: 5, after: ['B', 'C'] }, { id: 'E', name: '準備資料', days: 3, after: ['A'] }, { id: 'F', name: '測試', days: 2, after: ['D', 'E'] },
    ],
    changes: [{ label: 'C 多 2 天', days: { C: 4 } }, { label: 'C 多 3 天', days: { C: 5 } }, { label: 'D 少 2 天', days: { D: 3 } }],
    ...worked ? { worked: true } : {},
  },
});
export const velocity = (worked = false): CaseScenario => ({
  id: 'speed', title: '社團網站的四個 Sprint', description: '團隊完成了四個 Sprint。', velocity: { sprints: [18, 24, 21, 27], last: 3, remaining: 100, ...worked ? { worked: true } : {} },
});
