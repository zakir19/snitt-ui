import type { PieceMeta } from '../kit/meta.ts';
import { KnotStrength } from './knot-strength.tsx';

export const meta: PieceMeta = {
  title: 'Knot strength',
  summary: 'A rope under the password field goes from a loop to a tight knot as the password grows stronger, and a weak knot slips when you leave.',
  play: 'type',
  mood: 'loud',
  tags: ['password', 'strength', 'meter', 'rope', 'knot'],
  controls: { label: { type: 'text', value: 'New password' } },
  height: 280,
};

export default function Demo({ label = 'New password' }: { label?: string }) {
  return <KnotStrength label={label} />;
}
