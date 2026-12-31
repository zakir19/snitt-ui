import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Stat, StatDelta, StatValue } from './stat.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const delta = () => document.querySelector('[data-slot=stat-delta]') as HTMLElement;
/** What a screen reader gets: without the decorative digits and the copies on their way out. */
const spoken = () => {
  const copy = delta().cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden], [data-ghost]').forEach((node) => node.remove());
  return copy.textContent?.replace(/\s+/g, ' ').trim();
};

describe('Stat', () => {
  it('says the direction in words', async () => {
    const { rerender } = await render(<StatDelta value={0.12}>since yesterday</StatDelta>);
    expect(spoken()).toBe('Up 12%since yesterday');
    await rerender(<StatDelta value={-0.05} />);
    expect(spoken()).toBe('Down 5%');
    await rerender(<StatDelta value={0} />);
    expect(spoken()).toBe('No change');
  });

  it('colours by whether the direction is good news', async () => {
    const colour = () => delta().firstElementChild!.className;
    const { rerender } = await render(<StatDelta value={0.1} />);
    expect(colour()).toContain('text-success-ink');
    await rerender(<StatDelta value={0.1} good="down" />);
    expect(colour()).toContain('text-destructive-ink');
    await rerender(<StatDelta value={-0.1} good="down" />);
    expect(colour()).toContain('text-success-ink');
    await rerender(<StatDelta value={-0.1} good="neither" />);
    expect(colour()).toContain('text-muted-foreground');
  });

  it('takes translated words in their own order', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ stat: { up: '{amount} mer' } }}>
        <StatDelta value={0.2} />
      </LocaleProvider>,
    );
    expect(spoken()).toBe('20\u00A0% mer'.replace('\u00A0', ' '));
  });

  it('rolls to a new value and reads it once', async () => {
    const { rerender } = await render(
      <Stat>
        <StatValue value={128} />
      </Stat>,
    );
    await rerender(
      <Stat>
        <StatValue value={131} />
      </Stat>,
    );
    await settled();
    const value = document.querySelector('[data-slot=stat-value]')!.cloneNode(true) as HTMLElement;
    value.querySelectorAll('[aria-hidden], [data-ghost]').forEach((node) => node.remove());
    expect(value.textContent).toBe('131');
  });
});

describe('StatDelta rounding', () => {
  it('calls a change that shows as zero no change', async () => {
    await render(<StatDelta value={0.0002} />);
    expect(spoken()).toBe('No change');
    expect(delta().dataset.direction).toBe('same');
  });
});
