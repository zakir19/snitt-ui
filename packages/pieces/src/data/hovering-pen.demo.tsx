import type { PieceMeta } from '../kit/meta.ts';
import { HoveringPen } from './hovering-pen.tsx';

export const meta: PieceMeta = {
  title: 'Hovering pen',
  summary: 'An agent waits with its pen trembling above the signature line, and approving lets it come down and sign your name.',
  play: 'click',
  mood: 'quiet',
  tags: ['approval', 'agent', 'signature', 'confirm', 'pen'],
  height: 360,
};

export default function Demo() {
  return <HoveringPen action="Send 42 refunds, €3,180" detail="The order agent cannot send money until you sign." />;
}
