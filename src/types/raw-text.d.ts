/*
 * FE-0 (W11): a module asked for with `?raw` is a file's text (Turbopack: the `?raw` rules in next.config.ts; Vite, which
 * runs the tests, does this itself). Used for the TypeScript compiler's library declarations and license texts.
 */
declare module '*?raw' {
  const text: string;
  export default text;
}
