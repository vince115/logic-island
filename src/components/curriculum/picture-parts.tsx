import styles from './ml-explorer.module.css';

/* ENG-GEN2: small pictures as a board of lamps, the same in both themes: the darker a lamp, the nearer its number is to 0. */
const shade = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
/** `pixels` 0 dark … 1 bright; anything outside is drawn as the nearer end. */
export function Lamps({ pixels, label }: { pixels: readonly number[]; label: string }) {
  const side = Math.round(Math.sqrt(pixels.length));
  return <svg className={styles.lamps} viewBox={`0 0 ${side * 10} ${side * 10}`} role="img" aria-label={label}>
    <rect width={side * 10} height={side * 10} className={styles.board}/>
    {pixels.map((v, i) => <rect key={i} x={i % side * 10 + 0.5} y={Math.floor(i / side) * 10 + 0.5} width={9} height={9} rx={1.5} className={styles.lamp} fillOpacity={shade(v)}/>)}
  </svg>;
}
/** Pictures side by side, each with a line below. */
export const LampRow = ({ name, items }: { name: string; items: { pixels: readonly number[]; label: string; below: React.ReactNode }[] }) => <ul className={styles.lampRow} aria-label={name}>{items.map((i, k) => <li key={k}><Lamps pixels={i.pixels} label={i.label}/><span>{i.below}</span></li>)}</ul>;
/** Said above every explorer of generated things. */
export const TOY = '這是在你的瀏覽器裡當場計算的示意模型，資料由課程自製；畫面不是真正的圖像、聲音或影片模型的輸出。';
export const ToyNote = ({ children }: { children?: React.ReactNode }) => <p className={styles.illustrative}>{TOY}{children}</p>;
