import type { PieceMeta } from '../kit/meta.ts';
import { ThawUnlock } from './thaw-unlock.tsx';

export const meta: PieceMeta = {
  title: 'Thaw unlock',
  summary: 'A locked card sits inside a slab of ice, and unlocking melts it from the top down, its edge turning round and dripping until the card is dry.',
  play: 'click',
  mood: 'loud',
  tags: ['card', 'paywall', 'locked', 'ice', 'reveal'],
  controls: { action: { type: 'text', value: 'Unlock with Crew' } },
  height: 320,
};

const repairs = [
  ['Zip replaced', '3 Nov'],
  ['Seams retaped', '12 Jun'],
  ['Cuff patched', '28 Jan'],
  ['Reproofed', '2 Sep'],
];

export default function Demo({ action = 'Unlock with Crew' }: { action?: string }) {
  return (
    <ThawUnlock action={action}>
      <strong style={{ fontSize: 16 }}>Repair history</strong>
      <ul style={{ marginTop: 8 }}>
        {repairs.map(([name, date]) => (
          <li key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid var(--sp-line)' }}>
            <span>{name}</span>
            <span style={{ color: 'var(--sp-quiet)' }}>{date}</span>
          </li>
        ))}
      </ul>
    </ThawUnlock>
  );
}
