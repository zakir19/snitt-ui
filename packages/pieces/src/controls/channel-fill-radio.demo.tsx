import type { PieceMeta } from '../kit/meta.ts';
import { ChannelFillRadio } from './channel-fill-radio.tsx';

export const meta: PieceMeta = {
  title: 'Channel fill radio',
  summary: 'Pick an option and the water drains from the old well, runs along the channel and fills the new one.',
  play: 'click',
  mood: 'quiet',
  tags: ['radio', 'form', 'water', 'choice', 'irrigation'],
  controls: { legend: { type: 'text', value: 'Delivery' } },
  height: 300,
};

export default function Demo({ legend = 'Delivery' }: { legend?: string }) {
  return (
    <ChannelFillRadio
      legend={legend}
      defaultValue="workshop"
      options={[
        { value: 'post', label: 'Post office', hint: 'Free, 2 to 4 days' },
        { value: 'home', label: 'Home in the evening', hint: '€6, the next day' },
        { value: 'workshop', label: 'The workshop in Umeå', hint: 'Free, ready on Friday' },
      ]}
    />
  );
}
