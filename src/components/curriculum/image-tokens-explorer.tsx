'use client';

import { useId, useState } from 'react';
import { fillsAfter, lettersAfter, patchesOf, sentAs, shrunk, type ImageTokensExplorer, type ImageTokensView, type PictureSize } from '@/lib/ml/image-tokens';
import { shownNumber } from '@/lib/ml/chart';
import { Choose, ExplorerFrame } from './ml-parts';
import { Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';
import own from './image-tokens-explorer.module.css';

/* GE11 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): a picture cut into patches, one token each. Nothing is sent anywhere. */
const LABELS: Record<ImageTokensView, string> = { cut: '一張圖怎麼切', compare: '換大小比較' };
const whole = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','), size = (s: PictureSize) => `${whole(s.width)} × ${whole(s.height)}`, px = (v: number) => `${Math.round(v * 10) / 10} px`;
const shrinkText = (by: number) => by === 1 ? '原來的大小' : `縮成 ${shownNumber(by * 100, 1)}%`;

export function ImageTokensExplorerView({ explorer: x }: { explorer: ImageTokensExplorer }) {
  const first = { picture: x.pictures[0].id, shrink: x.shrinks[0] };
  const [view, setView] = useState<ImageTokensView>(x.views[0]), [held, setHeld] = useState(first);
  return <ExplorerFrame kind="image-tokens" {...x} labels={LABELS} view={view} setView={setView} restore={() => setHeld(first)}>
    <p className={styles.illustrative}>每塊 {x.rule.patch} × {x.rule.patch} px，一塊是一個 token；最長邊超過 {whole(x.rule.edge)} px，或超過 {whole(x.rule.most)} 塊，就先縮小。這是其中一家服務的算法，別家不同。</p>
    {view === 'cut' ? <>
      <div className={styles.controls}>
        <Choose label="哪一張圖" value={held.picture} options={x.pictures.map(p => ({ id: p.id, label: p.label }))} set={picture => setHeld(h => ({ ...h, picture }))}/>
        <Choose label="先自己縮小" value={String(held.shrink)} options={x.shrinks.map(s => ({ id: String(s), label: shrinkText(s) }))} set={s => setHeld(h => ({ ...h, shrink: Number(s) }))}/>
      </div>
      <Cut x={x} {...held}/>
    </> : <>
      <p className={base.muted}>每張圖先自己縮小，再照上面的規則計算。最小的字太矮，模型就可能讀錯。</p>
      <Table name="每張圖、每種大小" head={['圖', '先自己縮小', '送出的大小', 'token', '最小的字']} rows={x.pictures.flatMap(p => x.shrinks.map(s => { const sent = sentAs(x, p.id, s); return [p.label, shrinkText(s), size(sent), whole(patchesOf(sent, x.rule.patch).tokens), px(lettersAfter(x, p.id, s))]; }))}/>
    </>}
  </ExplorerFrame>;
}
function Cut({ x, picture, shrink }: { x: ImageTokensExplorer; picture: string; shrink: number }) {
  const p = x.pictures.find(p => p.id === picture)!, asked = shrunk(p, shrink), sent = sentAs(x, picture, shrink), { across, down, tokens } = patchesOf(sent, x.rule.patch), same = sent.width === asked.width && sent.height === asked.height;
  // Ids with a colon do not work in url(#…).
  const id = useId().replace(/[^\w-]/g, ''), patch = x.rule.patch;
  return <>
    <svg className={own.picture} viewBox={`0 0 ${across * patch} ${down * patch}`} role="img" aria-label={`${p.label}切成橫 ${across} 塊、直 ${down} 塊`}>
      <defs><pattern id={id} width={patch} height={patch} patternUnits="userSpaceOnUse"><rect width={patch} height={patch} fill="none" strokeWidth={Math.max(across, down) * patch / 400}/></pattern></defs>
      <rect width={sent.width} height={sent.height} fill="var(--soft)" strokeWidth={Math.max(across, down) * patch / 160}/>
      <rect width={across * patch} height={down * patch} fill={`url(#${id})`} strokeWidth="0"/>
    </svg>
    <p className={styles.note} role="status" aria-live="polite">「{p.label}」用掉 <strong>{whole(tokens)} 個 token</strong>。{same ? '沒有超過上限，送出的大小不變。' : <>{size(asked)} 超過上限，會先縮成 <strong>{size(sent)}</strong>。</>}</p>
    <Table name="這張圖" head={['項目', '數值']} rows={[
      ['原來的大小', size(p)],
      ['送出的大小', size(sent)],
      ['切成幾塊', `橫 ${across} × 直 ${down}`],
      ['最小的字有多高', `${px(lettersAfter(x, picture, shrink))}（原來 ${px(p.letters)}）`],
      [`${whole(x.window)} 個 token 放得下`, `${whole(fillsAfter(x, picture, shrink))} 張`],
    ]}/>
  </>;
}
