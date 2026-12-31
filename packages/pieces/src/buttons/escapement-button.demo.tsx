import type { PieceMeta } from '../kit/meta.ts';
import { EscapementButton } from './escapement-button.tsx';

export const meta: PieceMeta = {
  title: 'Escapement button',
  summary: 'After a resend a little pallet rocks and lets a toothed wheel go on one tooth each second, and when the last tooth has passed the button is ready.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'resend', 'countdown', 'clock', 'wait'],
  controls: { label: { type: 'text', value: 'Resend code' }, seconds: { type: 'range', min: 6, max: 30, step: 1, value: 12 } },
  height: 200,
};

export default function Demo({ label = 'Resend code', seconds = 12 }: { label?: string; seconds?: number }) {
  return <EscapementButton seconds={seconds}>{label}</EscapementButton>;
}
