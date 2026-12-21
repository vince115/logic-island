import type { TeamData, TeamExplorer } from '@/lib/agent/team';

/* AG15: a small team that can be worked out by hand. Three jobs, one of which needs another, one of which has a detail that is easy to miss. */
export const TEAM_DATA: TeamData = {
  request: 'find out three things',
  model: { base: 100, full: 20, one: 5, request: 10, report: 30, pick: 5, check: 10, seconds: 2, window: 1000, more: 50 },
  tasks: [
    { id: 'a', label: 'the price', reads: 100, seconds: 4, writes: 20 },
    { id: 'b', label: 'the yearly cost', reads: 200, seconds: 6, writes: 40, needs: 'a' },
    { id: 'c', label: 'the guarantee', reads: 150, seconds: 5, writes: 30, gap: 'the years' },
  ],
  overlaps: [{ a: 'a', b: 'c', reads: 50, seconds: 1 }],
  cases: [
    { id: 'small', label: 'little to read', tasks: ['a'], size: 50 },
    { id: 'three', label: 'all three', tasks: ['a', 'b', 'c'] },
    { id: 'old', label: 'all three, the price is out of date', tasks: ['a', 'b', 'c'], stale: 'a' },
  ],
};
export const TEAM: TeamExplorer = {
  ...TEAM_DATA, view: 'team', id: 'tm', title: 'a team', description: 'd', case: 'three', settings: { arch: 'team', brief: 'full', format: 'fixed', check: false }, switches: ['arch', 'brief', 'format', 'check'],
};
/** The same, with a window so small that one agent cannot keep everything. */
export const TIGHT: TeamExplorer = { ...TEAM, id: 'tight', model: { ...TEAM_DATA.model, window: 500 } };
