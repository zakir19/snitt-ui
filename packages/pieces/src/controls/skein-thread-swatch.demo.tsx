import type { PieceMeta } from '../kit/meta.ts';
import { SkeinThreadSwatch } from './skein-thread-swatch.tsx';

export const meta: PieceMeta = {
  title: 'Skein thread swatch',
  summary: 'The ball of yarn you choose rolls a little and pays out a thread that runs up to the product name and loops under it.',
  play: 'click',
  mood: 'quiet',
  tags: ['swatch', 'colour', 'yarn', 'radio', 'product'],
  controls: { product: { type: 'text', value: 'Fjäll wool sweater' } },
  height: 300,
};

export default function Demo({ product = 'Fjäll wool sweater' }: { product?: string }) {
  return (
    <SkeinThreadSwatch
      product={product}
      defaultValue="moss"
      colors={[
        { value: 'fjord', label: 'Fjord blue', color: 'var(--sp-1)' },
        { value: 'lingon', label: 'Lingonberry', color: 'var(--sp-5)' },
        { value: 'heather', label: 'Heather', color: 'var(--sp-7)' },
        { value: 'moss', label: 'Moss green', color: 'var(--sp-4)' },
      ]}
    />
  );
}
