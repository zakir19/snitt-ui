import type { PieceMeta } from '../kit/meta.ts';
import { LitmusTestButton } from './litmus-test-button.tsx';

export const meta: PieceMeta = {
  title: 'Litmus test button',
  summary: 'Pressing it dips a paper strip into the button, damp climbs slowly up the paper, and then it turns a colour with the answer beside it.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'test', 'connection', 'status', 'chemistry'],
  controls: { label: { type: 'text', value: 'Test connection' }, works: { type: 'switch', value: true } },
  height: 260,
};

export default function Demo({ label = 'Test connection', works = true }: { label?: string; works?: boolean }) {
  return <LitmusTestButton onTest={() => works}>{label}</LitmusTestButton>;
}
