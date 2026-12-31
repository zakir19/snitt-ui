import type { PieceMeta } from '../kit/meta.ts';
import { BarnDoor } from './barn-door.tsx';

export const meta: PieceMeta = {
  title: 'Barn door',
  summary: 'Advanced settings sit behind a door on two rollers, and sliding it aside sets it swinging under the wheels until it hangs still.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'settings', 'disclosure', 'door', 'pendulum'],
  height: 340,
};

export default function Demo() {
  return (
    <BarnDoor
      head={
        <>
          <strong style={{ fontSize: 16 }}>Checkout</strong>
          <p style={{ color: 'var(--sp-quiet)', margin: '4px 0 6px' }}>Free returns, payouts every Friday.</p>
        </>
      }
    >
      <label>
        <input type="checkbox" defaultChecked />
        Email each invoice
      </label>
      <label>
        <input type="checkbox" />
        Hold orders over €500
      </label>
      <label>
        <input type="checkbox" />
        Show supplier prices
      </label>
    </BarnDoor>
  );
}
