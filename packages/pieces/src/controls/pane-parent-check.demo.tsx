import type { PieceMeta } from '../kit/meta.ts';
import { PaneParentCheck } from './pane-parent-check.tsx';

export const meta: PieceMeta = {
  title: 'Pane parent check',
  summary: 'The group checkbox is a little window with one pane per child, so a mixed group shows exactly which ones are on.',
  play: 'click',
  mood: 'quiet',
  tags: ['checkbox', 'indeterminate', 'group', 'window', 'form'],
  controls: { label: { type: 'text', value: 'All emails' } },
  height: 300,
};

export default function Demo({ label = 'All emails' }: { label?: string }) {
  return (
    <PaneParentCheck
      label={label}
      defaultValue={['orders', 'events']}
      options={[
        { value: 'orders', label: 'Order updates' },
        { value: 'repairs', label: 'Repair status' },
        { value: 'arrivals', label: 'New arrivals' },
        { value: 'events', label: 'Workshop evenings' },
      ]}
    />
  );
}
