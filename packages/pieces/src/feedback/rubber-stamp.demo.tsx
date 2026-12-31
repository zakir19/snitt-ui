import type { PieceMeta } from '../kit/meta.ts';
import { RubberStamp } from './rubber-stamp.tsx';

export const meta: PieceMeta = {
  title: 'Rubber stamp',
  summary: 'Approve something and a stamp falls on it, the paper gives way under it, and the ink stays a little uneven.',
  play: 'click',
  mood: 'loud',
  tags: ['success', 'approve', 'stamp', 'paper', 'confirm'],
  controls: { action: { type: 'text', value: 'Approve' }, mark: { type: 'text', value: 'Approved' } },
};

export default function Demo({ action = 'Approve', mark = 'Approved' }: { action?: string; mark?: string }) {
  return (
    <RubberStamp key={action + mark} action={action} mark={mark}>
      <div>
        <strong>Invoice 2041</strong>
        <p style={{ color: 'var(--sp-quiet)' }}>Fjell Fabrics, 12 rolls of shell cloth, €3,180</p>
      </div>
    </RubberStamp>
  );
}
