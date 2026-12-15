import type { PreviewHeight } from '@/lib/webcode/preview-heights';
import file from './preview-heights.json';

/** CLICK-LOST-B: each web-code preview's heights, by its id, written by `pnpm preview-heights`. Read on the server only: the page gets its own previews' numbers as styles. */
export const previewHeights: Record<string, PreviewHeight | undefined> = file.previews as unknown as Record<string, PreviewHeight>;
