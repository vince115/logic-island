import type { ScalingExplorer } from '@/lib/ml/budget';

/** ENG-LLM-A: the law and the lists the coordinator checked (2026-12-16); LLM06 uses them. */
const steps = (from: number, to: number) => { const out: number[] = []; for (let k = from; k <= to; k++) for (const m of [1, 1.5, 2, 3, 5, 7]) out.push(Number(`${m}e${k}`)); return out; };
export const SIZES = steps(8, 12);
export const SCALING: ScalingExplorer = { type: 'scaling', id: 's-law', title: '規模與預算', description: '看損失怎麼下降，再分配同一份預算。', views: ['curve', 'budget'],
  law: { floor: 2, a: 400, p: 0.35, b: 1200, q: 0.35 }, sizes: SIZES, tokens: steps(10, 13), budgets: [1e23, 1e21, 1e22, 1e24], answers: [0, 1e12, 1e13], size: 1e10, read: 1e12 };
