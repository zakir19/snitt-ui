import type { PieceMeta } from '../kit/meta.ts';
import { SmokeSignalSend } from './smoke-signal-send.tsx';

export const meta: PieceMeta = {
  title: 'Smoke signal send',
  summary: 'A small blanket lifts off the button three times, and each lift lets a round puff of smoke climb away, lean with the wind and thin out.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'send', 'smoke', 'signal', 'fire'],
  controls: { label: { type: 'text', value: 'Send the order' }, wind: { type: 'range', min: -1, max: 1, step: 0.1, value: 0.7 } },
  height: 340,
};

export default function Demo({ label = 'Send the order', wind = 0.7 }: { label?: string; wind?: number }) {
  return <SmokeSignalSend wind={wind}>{label}</SmokeSignalSend>;
}
