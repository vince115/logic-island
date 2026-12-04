/*
 * W13 (FE-3): the declarations of the test API a page's test files import, for the module checker. They are this site's
 * own, written by hand for exactly the teaching subset the frame implements (tests-frame.ts): the module names are
 * Vitest's and Testing Library's, so a test reads as it would in a real project, but nothing of those packages is used
 * or copied. A matcher or a query outside the subset is therefore a type error (TS2339), not a test that silently passes.
 *
 * Only the compiler's worker imports this module, the first time a page has test files (`*.test.ts`, `*.test.tsx`); the
 * checker adds them to the program only for such a page, so on any other page `import … from 'vitest'` is TS2307, as
 * the frame's registry has no such module there either.
 */
const pkg = (name: string) => JSON.stringify({ name, types: 'index.d.ts', exports: { '.': { types: './index.d.ts' } } });

const VITEST = `/** Logic Island's teaching subset of Vitest's API (not Vitest itself): what the frame's test runner implements. */
type Awaitable<T> = T | Promise<T>;
type Procedure = (...args: any[]) => any;
/** A test's body: synchronous, or async (the runner awaits it on the page's virtual clock). */
export type TestFunction = () => Awaitable<void>;
export interface TestAPI {
  (name: string, fn: TestFunction): void;
  /** Not run; counted as skipped. */
  skip(name: string, fn: TestFunction): void;
  /** In its file, only the tests (and suites) marked only run; the others are skipped. */
  only(name: string, fn: TestFunction): void;
}
export interface SuiteAPI {
  /** A group of tests; its callback runs at once, while the file is loaded (it may not be async). */
  (name: string, fn: () => void): void;
  skip(name: string, fn: () => void): void;
  only(name: string, fn: () => void): void;
}
export declare const describe: SuiteAPI;
export declare const it: TestAPI;
export declare const test: TestAPI;
/** Runs before each test of its suite (and of the suites inside it). */
export declare function beforeEach(fn: () => Awaitable<void>): void;
/** Runs after each test of its suite, even a failed one. */
export declare function afterEach(fn: () => Awaitable<void>): void;

export interface Matchers<R> {
  /** Object.is equality. */
  toBe(expected: unknown): R;
  /** Deep equality (properties whose value is undefined are ignored). */
  toEqual(expected: unknown): R;
  /** Deep equality that also compares undefined properties and the kinds of objects. */
  toStrictEqual(expected: unknown): R;
  toBeTruthy(): R;
  toBeFalsy(): R;
  toBeNull(): R;
  toBeUndefined(): R;
  toBeDefined(): R;
  /** An array item (===) or a part of a string. */
  toContain(item: unknown): R;
  toHaveLength(length: number): R;
  toBeGreaterThan(value: number | bigint): R;
  toBeLessThan(value: number | bigint): R;
  /** The function throws (an error whose message includes the text, or matches the RegExp). With .rejects: the reason. */
  toThrow(expected?: string | RegExp): R;
  /** A string that includes the text, or matches the RegExp. */
  toMatch(expected: string | RegExp): R;
  /** A mock (vi.fn, vi.spyOn) was called. */
  toHaveBeenCalled(): R;
  toHaveBeenCalledTimes(times: number): R;
  /** At least one call had these arguments (compared as toEqual does). */
  toHaveBeenCalledWith(...args: unknown[]): R;
  /** The element is in the document. (In a real project these DOM matchers come from @testing-library/jest-dom.) */
  toBeInTheDocument(): R;
  /** Its text, whitespace collapsed, includes the text or matches the RegExp. */
  toHaveTextContent(text: string | RegExp): R;
  toBeDisabled(): R;
  toBeEnabled(): R;
  toHaveAttribute(name: string, value?: string): R;
  /** A form control's value: a number for type="number", an array for a multiple select. Without an argument: any value. */
  toHaveValue(value?: string | number | string[] | null): R;
  toBeChecked(): R;
  toHaveFocus(): R;
  toBeVisible(): R;
}
export interface Assertion<T> extends Matchers<void> {
  readonly not: Matchers<void>;
  /** The promise must fulfil; the matcher looks at its value. Await the result. */
  readonly resolves: AsyncAssertion;
  /** The promise must reject; the matcher looks at the reason. Await the result. */
  readonly rejects: AsyncAssertion;
}
export interface AsyncAssertion extends Matchers<Promise<void>> {
  readonly not: Matchers<Promise<void>>;
}
export declare function expect<T>(actual: T): Assertion<T>;

/** A test double: a function that records its calls and answers as told. */
export interface Mock<T extends Procedure = Procedure> {
  (...args: Parameters<T>): ReturnType<T>;
  readonly mock: { readonly calls: Parameters<T>[] };
  mockReturnValue(value: ReturnType<T>): this;
  mockResolvedValue(value: Awaited<ReturnType<T>>): this;
  mockImplementation(fn: T): this;
  /** For vi.spyOn: puts the original method back. For vi.fn: forgets its calls and what it was told to return. */
  mockRestore(): void;
}
type Methods<T> = { [K in keyof T]-?: T[K] extends Procedure ? K : never }[keyof T];
export declare const vi: {
  fn<T extends Procedure = Procedure>(implementation?: T): Mock<T>;
  /** Replaces the method with a mock that calls the original (until told otherwise); restored after the test file. */
  spyOn<T extends object, K extends Methods<T>>(object: T, method: K): Mock<T[K] extends Procedure ? T[K] : never>;
};
`;

const REACT = `/** Logic Island's teaching subset of Testing Library's React API (not the library itself). */
import type { ReactElement } from 'react';

/** Exactly this text (whitespace collapsed), or a RegExp for part of it. */
export type Matcher = string | RegExp;
export interface ByRoleOptions {
  /** The accessible name: exactly (whitespace collapsed), or a RegExp. */
  name?: string | RegExp;
}
export interface WaitForOptions { timeout?: number; interval?: number }
export interface Queries {
  getByRole(role: string, options?: ByRoleOptions): HTMLElement;
  getAllByRole(role: string, options?: ByRoleOptions): HTMLElement[];
  queryByRole(role: string, options?: ByRoleOptions): HTMLElement | null;
  queryAllByRole(role: string, options?: ByRoleOptions): HTMLElement[];
  findByRole(role: string, options?: ByRoleOptions): Promise<HTMLElement>;
  findAllByRole(role: string, options?: ByRoleOptions): Promise<HTMLElement[]>;
  getByText(text: Matcher): HTMLElement;
  getAllByText(text: Matcher): HTMLElement[];
  queryByText(text: Matcher): HTMLElement | null;
  queryAllByText(text: Matcher): HTMLElement[];
  findByText(text: Matcher): Promise<HTMLElement>;
  findAllByText(text: Matcher): Promise<HTMLElement[]>;
  getByLabelText(text: Matcher): HTMLElement;
  getAllByLabelText(text: Matcher): HTMLElement[];
  queryByLabelText(text: Matcher): HTMLElement | null;
  queryAllByLabelText(text: Matcher): HTMLElement[];
  findByLabelText(text: Matcher): Promise<HTMLElement>;
  findAllByLabelText(text: Matcher): Promise<HTMLElement[]>;
  getByPlaceholderText(text: Matcher): HTMLElement;
  getAllByPlaceholderText(text: Matcher): HTMLElement[];
  queryByPlaceholderText(text: Matcher): HTMLElement | null;
  queryAllByPlaceholderText(text: Matcher): HTMLElement[];
  findByPlaceholderText(text: Matcher): Promise<HTMLElement>;
  findAllByPlaceholderText(text: Matcher): Promise<HTMLElement[]>;
  getByTestId(id: Matcher): HTMLElement;
  getAllByTestId(id: Matcher): HTMLElement[];
  queryByTestId(id: Matcher): HTMLElement | null;
  queryAllByTestId(id: Matcher): HTMLElement[];
  findByTestId(id: Matcher): Promise<HTMLElement>;
  findAllByTestId(id: Matcher): Promise<HTMLElement[]>;
}
/** The queries, over the whole document body. */
export declare const screen: Queries;
/** The queries, inside one element. */
export declare function within(element: HTMLElement): Queries;
export interface RenderResult {
  /** The element the component was rendered into (a div added to document.body). */
  container: HTMLElement;
  unmount(): void;
  rerender(ui: ReactElement): void;
}
/** Renders into a fresh container in document.body; unmounted and removed after each test. */
export declare function render(ui: ReactElement): RenderResult;
export declare function cleanup(): void;
/** Calls the callback until it stops throwing (on the page's virtual clock: no real waiting); 1000 ms by default. */
export declare function waitFor<T>(callback: () => T | Promise<T>, options?: WaitForOptions): Promise<T>;
`;

const USER_EVENT = `/** Logic Island's teaching subset of user-event (not the library itself). */
export interface UserEvent {
  click(element: Element): Promise<void>;
  /** Clicks the element, then types: each character a key press and an input event. {Enter}, {Backspace}… name keys. */
  type(element: Element, text: string): Promise<void>;
  clear(element: Element): Promise<void>;
  /** Keys pressed on the focused element: characters, or {Enter}, {Escape}, {Backspace}, {Tab}, {ArrowDown}… */
  keyboard(text: string): Promise<void>;
  selectOptions(element: Element, values: string | string[]): Promise<void>;
  tab(options?: { shift?: boolean }): Promise<void>;
}
declare const userEvent: { setup(): UserEvent };
export default userEvent;
`;

/** The test API's declaration packages, by their path in the checker's node_modules. */
export const TS_TEST_PACKAGES: Record<string, string> = {
  '/node_modules/vitest/package.json': pkg('vitest'),
  '/node_modules/vitest/index.d.ts': VITEST,
  '/node_modules/@testing-library/react/package.json': pkg('@testing-library/react'),
  '/node_modules/@testing-library/react/index.d.ts': REACT,
  '/node_modules/@testing-library/user-event/package.json': pkg('@testing-library/user-event'),
  '/node_modules/@testing-library/user-event/index.d.ts': USER_EVENT,
};
