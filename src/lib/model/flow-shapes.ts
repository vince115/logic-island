import { textWidth, type BoxLayout } from '@/lib/diagram/geometry';
import type { ModelNode } from './types';

/* The shapes of the layered layout (flow-layout.ts): what each kind of element is drawn as, and how large. */

export type FlowShape = 'start' | 'end' | 'task' | 'xor' | 'and' | 'process' | 'store' | 'external' | 'initial' | 'final' | 'diamond' | 'bar';
const SHAPES: readonly FlowShape[] = ['start', 'end', 'task', 'xor', 'and', 'process', 'store', 'external', 'initial', 'final'];
const SHAPE_OF: Readonly<Record<string, FlowShape>> = { decision: 'diamond', merge: 'diamond', fork: 'bar', join: 'bar' };
export const BOXES: readonly FlowShape[] = ['task', 'process', 'store', 'external'];
export interface FlowNodeLayout extends BoxLayout {
  shape: FlowShape;
  /** The drawn shape inside the box: an event's or a gateway's name is written below its shape. */
  sx: number; sy: number; sw: number; sh: number;
}

export const EVENT = 34, GATEWAY = 44, NAME_BELOW = 20, POOL_HEAD = 26;
/** The shapes with their name below: width, height, and the least room beside them. */
const SMALL: Partial<Record<FlowShape, readonly [number, number, number]>> = { start: [EVENT, EVENT, 10], end: [EVENT, EVENT, 10], xor: [GATEWAY, GATEWAY, 8], and: [GATEWAY, GATEWAY, 8], diamond: [GATEWAY, GATEWAY, 8], initial: [20, 20, 10], final: [28, 28, 10], bar: [8, 60, 20] };

const shapeOf = (n: ModelNode): FlowShape => SHAPES.find(s => s === n.kind) ?? SHAPE_OF[n.kind] ?? 'task';
export function sizeOf(n: ModelNode): Omit<FlowNodeLayout, 'id' | 'x' | 'y' | 'sx' | 'sy'> & { offset: number } {
  const shape = shapeOf(n), tw = Math.ceil(textWidth(n.name));
  const small = SMALL[shape];
  if (small) { const [sw, sh, room] = small, w = Math.max(sw + room, tw + 8); return { shape, width: w, height: sh + NAME_BELOW, sw, sh, offset: (w - sw) / 2 }; }
  const [min, h, extra] = shape === 'process' ? [112, 60, 0] : shape === 'store' ? [128, 36, 34] : [100, 46, 0];
  const w = Math.max(min, tw + 28 + extra);
  return { shape, width: w, height: h, sw: w, sh: h, offset: 0 };
}
