/*
 * The arithmetic of vectors, for every engine that ranks by similarity (the language-model explorers and the agent
 * explorers). On its own, so that an agent lesson does not download the embedding spaces of the language-model island
 * (LLM-LAZY, e2e/terminal-files.spec.ts).
 */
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
