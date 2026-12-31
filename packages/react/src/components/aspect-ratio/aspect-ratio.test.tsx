import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { AspectRatio } from './aspect-ratio.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const size = () => (document.querySelector('[data-slot=aspect-ratio]') as HTMLElement).getBoundingClientRect();
const box = (ratio: number) => (
  <div style={{ width: 160 }}>
    <AspectRatio ratio={ratio}>
      <div style={{ height: 900 }}>Tall content</div>
    </AspectRatio>
  </div>
);

describe('AspectRatio', () => {
  it('keeps its shape whatever is inside, and reshapes', async () => {
    const { rerender } = await render(box(16 / 9));
    expect(size().height).toBeCloseTo(90, 0);
    await rerender(box(1));
    await settled();
    expect(size().height).toBeCloseTo(160, 0);
  });
});
