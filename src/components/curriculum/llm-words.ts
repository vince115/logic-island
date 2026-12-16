/* What the language-model explorers say and how they write it, shared by their files (llm-lazy.tsx). */
export const ILLUSTRATIVE = '示意資料：數值由課程撰寫，用來說明原理，不是任何真實模型的輸出。';
/** How a token is shown: a space as ␣ and a line break as ↵, so token edges are visible. */
export const shown = (text: string) => text.replace(/ /g, '␣').replace(/\n/g, '↵');
export const percent = (p: number) => `${(p * 100).toFixed(1)}%`;
export const fixed = (x: number, digits = 3) => x.toFixed(digits);
