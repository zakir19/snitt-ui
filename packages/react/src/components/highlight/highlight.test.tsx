import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Highlight, highlightRanges } from './highlight.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const marks = (container: Element) => [...container.querySelectorAll('mark')].map((mark) => mark.textContent);

describe('Highlight', () => {
  it('marks every occurrence, ignoring case and accents, and keeps the original letters', async () => {
    const { container } = await render(<Highlight query="malmo">Malmö, MALMÖ and malmo</Highlight>);
    expect(marks(container)).toEqual(['Malmö', 'MALMÖ', 'malmo']);
    expect(container.textContent).toBe('Malmö, MALMÖ and malmo');
  });

  it('works when the text is already decomposed', async () => {
    const text = 'Cafe\u0301 Ek';
    const { container } = await render(<Highlight query="café">{text}</Highlight>);
    expect(marks(container)).toEqual(['Cafe\u0301']);
  });

  it('keeps its place after letters that change length when folded', () => {
    expect(highlightRanges('İzmir wool', 'wool')).toEqual([[6, 10]]);
    expect(highlightRanges('👕 wool', 'wool')).toEqual([[3, 7]]);
  });

  it('joins overlapping and touching matches and skips empty words', () => {
    expect(highlightRanges('raincoat', ['rain', 'inco', 'at', ' ', ''])).toEqual([[0, 8]]);
    expect(highlightRanges('raincoat', '')).toEqual([]);
  });

  it('can respect case and accents', () => {
    expect(highlightRanges('Ek ek', 'ek', { caseSensitive: true })).toEqual([[3, 5]]);
    expect(highlightRanges('Malmö', 'malmo', { ignoreAccents: false })).toEqual([]);
  });

  it('treats the query and the text as text', async () => {
    const { container } = await render(<Highlight query="<img">{'<img src=x> (a+b)*'}</Highlight>);
    expect(container.querySelector('img')).toBeNull();
    expect(marks(container)).toEqual(['<img']);
    expect(highlightRanges('(a+b)*', '+b)*')).toEqual([[2, 6]]);
  });

  it('copes with a very long text', () => {
    expect(highlightRanges('wool '.repeat(20_000), 'wool')).toHaveLength(20_000);
  });
});
