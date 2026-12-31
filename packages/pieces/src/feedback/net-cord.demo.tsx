import type { PieceMeta } from '../kit/meta.ts';
import { NetCord } from './net-cord.tsx';

export const meta: PieceMeta = {
  title: 'Net cord',
  summary: 'A message that fails to send is lobbed, clips the net, hops once on the cord and drops back on your side, waiting for a retry.',
  play: 'click',
  mood: 'loud',
  tags: ['send', 'error', 'retry', 'message', 'tennis'],
  controls: { message: { type: 'text', value: 'Is it in size M?' } },
  height: 340,
};

export default function Demo({ message = 'Is it in size M?' }: { message?: string }) {
  return <NetCord key={message} message={message} />;
}
