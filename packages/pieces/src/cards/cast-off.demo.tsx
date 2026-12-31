import type { PieceMeta } from '../kit/meta.ts';
import { CastOff } from './cast-off.tsx';

export const meta: PieceMeta = {
  title: 'Cast off',
  summary: 'Lift the rope loop off its cleat and the card drifts away, turning slowly, while the next one noses in and is made fast.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'queue', 'next', 'done', 'harbour'],
  controls: { action: { type: 'text', value: 'Mark as shipped' } },
  height: 340,
};

const orders = [
  ['Order 1042', 'Maja Lindqvist, Uppsala', '2 shell jackets'],
  ['Order 1043', 'Aksel Berg, Bergen', '1 pair of boots'],
  ['Order 1044', 'Noor Haddad, Malmö', '3 wool base layers'],
];

export default function Demo({ action = 'Mark as shipped' }: { action?: string }) {
  return (
    <CastOff
      action={action}
      items={orders.map(([name, who, what]) => (
        <>
          <strong>{name}</strong>
          {who}
          <p style={{ marginTop: 18, color: 'var(--sp-ink)', fontSize: 15 }}>{what}</p>
        </>
      ))}
    />
  );
}
