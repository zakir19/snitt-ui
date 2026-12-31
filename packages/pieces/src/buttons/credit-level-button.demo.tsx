import type { PieceMeta } from '../kit/meta.ts';
import { CreditLevelButton } from './credit-level-button.tsx';

export const meta: PieceMeta = {
  title: 'Credit level button',
  summary: 'The water in the button is the credit you have left, pointing shows where it will fall to, and pressing drains it there.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'credits', 'generate', 'gauge', 'quota'],
  controls: { label: { type: 'text', value: 'Write description' }, cost: { type: 'range', min: 10, max: 100, step: 10, value: 40 } },
  height: 220,
};

export default function Demo({ label = 'Write description', cost = 40 }: { label?: string; cost?: number }) {
  return <CreditLevelButton cost={cost}>{label}</CreditLevelButton>;
}
