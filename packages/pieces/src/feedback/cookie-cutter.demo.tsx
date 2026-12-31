import type { PieceMeta } from '../kit/meta.ts';
import { CookieCutter } from './cookie-cutter.tsx';

export const meta: PieceMeta = {
  title: 'Cookie cutter',
  summary: 'Copy brings a metal cutter down round the code, which lifts out an identical slab and drops it into the clipboard.',
  play: 'click',
  mood: 'quiet',
  tags: ['copy', 'clipboard', 'code', 'confirm', 'baking'],
  controls: { code: { type: 'text', value: 'REPAIR-4471' } },
  height: 300,
};

export default function Demo({ code = 'REPAIR-4471' }: { code?: string }) {
  return <CookieCutter code={code} />;
}
