import type { PieceMeta } from '../kit/meta.ts';
import { TipUpSeat } from './tip-up-seat.tsx';

export const meta: PieceMeta = {
  title: 'Tip up seat',
  summary: 'Reserve a place and the seat on the card folds down with your name on it, give it back and it springs up and bangs twice.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'booking', 'reserve', 'seat', 'theatre'],
  controls: { name: { type: 'text', value: 'Noor Haddad' } },
  height: 360,
};

export default function Demo({ name = 'Noor Haddad' }: { name?: string }) {
  return (
    <TipUpSeat name={name}>
      <strong>Boot fitting evening</strong>
      Tuesday 12 January, Stockholm
    </TipUpSeat>
  );
}
