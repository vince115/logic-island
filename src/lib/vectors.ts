/* Vectors as lists of numbers: used by the language engines (src/lib/llm) and the agent engines (src/lib/agent). A file of its own, so that a lesson that needs a
   cosine does not download the explorers' engine with it (LLM-LAZY, e2e/terminal-files.spec.ts). */
export function dot(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) throw new Error(`vectors of ${a.length} and ${b.length} dimensions`);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
export const norm = (a: readonly number[]) => Math.sqrt(dot(a, a));
export function cosine(a: readonly number[], b: readonly number[]): number {
  const n = norm(a) * norm(b);
  if (!(n > 0)) throw new Error('cosine similarity of a zero vector');
  return dot(a, b) / n;
}
