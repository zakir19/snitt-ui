import type { PieceMeta } from '../kit/meta.ts';
import { SemaphoreArmButton } from './semaphore-arm-button.tsx';

export const meta: PieceMeta = {
  title: 'Semaphore arm button',
  summary: 'A railway signal on the button stands at stop while the form is missing something, and drops to clear when it is complete.',
  play: 'type',
  mood: 'quiet',
  tags: ['button', 'form', 'submit', 'railway', 'validation'],
  controls: { label: { type: 'text', value: 'Send parcel' } },
  height: 280,
};

export default function Demo({ label = 'Send parcel' }: { label?: string }) {
  return (
    // "dialog" keeps the demo from leaving the page when it is sent.
    <form className="sp" method="dialog" style={{ display: 'grid', gap: 36, justifyItems: 'center', width: 'min(100%, 272px)' }}>
      <label style={{ display: 'grid', gap: 6, width: '100%', fontWeight: 600, fontSize: 14 }}>
        First and last name
        <input
          required
          pattern=".*\S+\s+\S+.*"
          title="Write a first and a last name."
          autoComplete="name"
          style={{ height: 44, padding: '0 12px', border: '1.5px solid var(--sp-edge)', borderRadius: 10, background: 'var(--sp-card)', fontWeight: 400, fontSize: 16 }}
        />
      </label>
      <SemaphoreArmButton>{label}</SemaphoreArmButton>
    </form>
  );
}
