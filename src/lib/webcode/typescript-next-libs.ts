/*
 * W14 (FE-4): the declarations of the `next/*` modules a Next app page imports, for the module checker. They are this
 * site's own, written by hand for exactly the subset the frame's model implements (next-frame.ts): the module names
 * are Next.js's, so a page reads as it would in a real project, but nothing of the `next` package is used or copied.
 * Anything outside the subset (a Link prop, a router method, a cookie store's set) is a type error, not a call that
 * silently does nothing.
 *
 * Only the compiler's worker imports this module, the first time a Next app page (one with app/ modules) is asked
 * about; the checker adds these packages to the program only for such a page, so on any other page `import … from
 * 'next/link'` is TS2307, as the frame's registry has no such module there either.
 */
const pkg = (name: string, exports: Record<string, string>) => JSON.stringify({ name, types: 'index.d.ts', exports: Object.fromEntries(Object.entries(exports).map(([path, file]) => [path, { types: file }])) });

const NEXT = `/** Logic Island's model of Next.js (not Next.js itself): the types a page may import from 'next'. */
/** A layout's or page's metadata: the model shows the title of the deepest segment that has one as the tab's title. */
export interface Metadata {
  title?: string | null;
  description?: string | null;
}
`;

const LINK = `/** Logic Island's model of next/link (not Next.js itself). */
import type { AnchorHTMLAttributes, JSX, ReactNode } from 'react';
export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** A path of the app (/books/2) or a URL. A path of the app navigates on the client: shared layouts stay. */
  href: string;
  /** Replace the current history entry instead of adding one. */
  replace?: boolean;
  /** Accepted; the model does not manage scrolling. */
  scroll?: boolean;
  /** Accepted; the model does not prefetch (a static route is already built). */
  prefetch?: boolean | 'auto' | null;
  children?: ReactNode;
}
/** A link that navigates on the client: the layouts the two routes share are kept, with their state. */
declare function Link(props: LinkProps): JSX.Element;
export default Link;
`;

const NAVIGATION = `/** Logic Island's model of next/navigation (not Next.js itself). */
/** Throws, so that the nearest not-found.tsx (or the default 404) renders instead of the segment. */
export declare function notFound(): never;
export interface AppRouterInstance {
  /** A client-side navigation to the path, adding a history entry. */
  push(href: string): void;
  /** A client-side navigation to the path, replacing the current history entry. */
  replace(href: string): void;
  back(): void;
  forward(): void;
  /** Renders the current route again on the server; client state is kept. */
  refresh(): void;
}
/** Client Components only. */
export declare function useRouter(): AppRouterInstance;
/** Client Components only: the current URL's pathname. */
export declare function usePathname(): string;
export type Params = Record<string, string | string[]>;
/** Client Components only: the current route's dynamic params. */
export declare function useParams<T extends Params = Params>(): T;
`;

const HEADERS = `/** Logic Island's model of next/headers (not Next.js itself): the request's cookies and headers, read only. */
export interface RequestCookie { name: string; value: string }
export interface ReadonlyRequestCookies {
  get(name: string): RequestCookie | undefined;
  getAll(name?: string): RequestCookie[];
  has(name: string): boolean;
  readonly size: number;
}
export type ReadonlyHeaders = Pick<Headers, 'get' | 'has' | 'forEach' | 'entries' | 'keys' | 'values'>;
/** Server Components only. Reading it renders the route at request time (dynamic). */
export declare function cookies(): Promise<ReadonlyRequestCookies>;
/** Server Components only. Reading it renders the route at request time (dynamic). */
export declare function headers(): Promise<ReadonlyHeaders>;
`;

/** The `next` package of the checker's node_modules: exactly the entry points the model offers. */
export const TS_NEXT_PACKAGES: Record<string, string> = {
  '/node_modules/next/package.json': pkg('next', { '.': './index.d.ts', './link': './link.d.ts', './navigation': './navigation.d.ts', './headers': './headers.d.ts' }),
  '/node_modules/next/index.d.ts': NEXT,
  '/node_modules/next/link.d.ts': LINK,
  '/node_modules/next/navigation.d.ts': NAVIGATION,
  '/node_modules/next/headers.d.ts': HEADERS,
};
