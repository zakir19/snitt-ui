import type { PieceMeta } from '../kit/meta.ts';
import { LongLead } from './long-lead.tsx';

export const meta: PieceMeta = {
  title: 'Long lead',
  summary: 'The autonomy setting is a dog lead: each step longer lets the agent trot past another gate, and it pulls taut at the next.',
  play: 'drag',
  mood: 'loud',
  tags: ['agent', 'autonomy', 'permissions', 'slider', 'approval'],
  height: 350,
};

export default function Demo() {
  return <LongLead />;
}
