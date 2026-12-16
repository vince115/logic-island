'use client';

import styles from './llm-explorer.module.css';

/** One of a few settings, as a row of buttons: what the decoder, chat and call explorers are set with. */
export function Choice<T extends string | number>({ name, all, value, set }: { name: string; all: readonly { value: T; label: string }[]; value: T; set: (v: T) => void }) {
  return <><p className={styles.field} aria-hidden>{name}</p><div className={styles.presets} role="group" aria-label={name}>
    {all.map(o => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => set(o.value)}>{o.label}</button>)}
  </div></>;
}
