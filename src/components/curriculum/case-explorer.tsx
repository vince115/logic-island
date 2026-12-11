'use client';

import type { ScheduleTask } from '@/lib/case/types';
import type { ExplorerData } from '@/lib/case/supply';
import { ScheduleExplorer } from './schedule-explorer';
import { SupplyExplorer } from './supply-explorer';

/** CA6, CA10: what explorer-lazy.tsx loads: the explorer of a worked supply chain, or of a worked schedule. */
export interface ExplorerProps { title: string; data: ExplorerData | { tasks: ScheduleTask[] } }
export function CaseExplorer({ title, data }: ExplorerProps) {
  return 'tasks' in data ? <ScheduleExplorer tasks={data.tasks} title={title}/> : <SupplyExplorer data={data} title={title}/>;
}
