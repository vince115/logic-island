import type { CSSProperties } from 'react';

/** MD1/MD2: the inline styles model diagrams draw with (model-diagram.tsx, model-flow-view.tsx), so pages without models load no new CSS. */
export const SHAPE: CSSProperties = { fill: 'var(--soft)', stroke: 'var(--text)', strokeWidth: 1.4 };
export const INK: CSSProperties = { fill: 'none', stroke: 'var(--text)', strokeWidth: 1.4 };
export const PAPER: CSSProperties = { fill: 'var(--panel)', stroke: 'var(--text)', strokeWidth: 1.4 };
export const BAD: CSSProperties = { fill: 'none', stroke: 'var(--cur-bad, #b3261e)', strokeWidth: 2, strokeDasharray: '5 3' };
