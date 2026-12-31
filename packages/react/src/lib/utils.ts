import { createCn } from 'cn/config';

/**
 * `cn` with the two radii of our own, so that `rounded-loose` and `rounded-cut`
 * are replaced by a later radius like any other.
 */
export const cn = createCn({ extend: { theme: { radius: ['cut', 'loose'] } } });
