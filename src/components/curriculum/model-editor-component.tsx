'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { kindLabel, PROFILES, quote } from '@/lib/model/profiles';
import type { ModelDiagram, ModelGroup } from '@/lib/model/types';
import type { Change } from './model-editor-class';
import styles from './model-editor.module.css';

/*
 * MD6: the editor's part for architecture diagrams: a layer changes places with the one above or below it. The focus
 * stays on the button, or goes to the other one when the layer has reached the top or the bottom.
 */
export function GroupMove({ diagram, group, change }: { diagram: ModelDiagram; group: ModelGroup; change: Change }) {
  const p = PROFILES[diagram.notation], groups = diagram.groups ?? [];
  if (!p.groups[group.kind]?.ordered) return null;
  const like = groups.filter(g => g.kind === group.kind), at = like.indexOf(group);
  function move(step: -1 | 1) {
    const other = like[at + step];
    if (!other) return;
    const [here, back] = step < 0 ? ['up', 'down'] : ['down', 'up'], end = at + step === 0 || at + step === like.length - 1;
    change({ ...diagram, groups: groups.map(g => g === group ? other : g === other ? group : g) },
      `${quote(group.name)}現在是由上到下第 ${at + step + 1} 個${kindLabel(p, group.kind)}。`, `${end ? back : here}:${group.id}`);
  }
  return <>
    <button type="button" className={styles.button} data-focus={`up:${group.id}`} aria-label={`上移：${group.name}`} disabled={at === 0} onClick={() => move(-1)}><ArrowUp size={16} aria-hidden/>上移</button>
    <button type="button" className={styles.button} data-focus={`down:${group.id}`} aria-label={`下移：${group.name}`} disabled={at === like.length - 1} onClick={() => move(1)}><ArrowDown size={16} aria-hidden/>下移</button>
  </>;
}
