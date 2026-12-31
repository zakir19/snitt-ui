import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Prose } from './prose.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const style = (element: Element) => getComputedStyle(element);

describe('Prose', () => {
  it('gives headings and lists their look back', async () => {
    const { container } = await render(
      <Prose style={{ width: 600 }}>
        <h2>Title</h2>
        <p>Text</p>
        <ul>
          <li>One</li>
        </ul>
      </Prose>,
    );
    const size = (selector: string) => Number.parseFloat(style(container.querySelector(selector)!).fontSize);
    expect(size('h2')).toBeGreaterThan(size('p'));
    expect(style(container.querySelector('ul')!).listStyleType).toBe('square');
  });

  it('grows with its container, not with the screen', async () => {
    const { container } = await render(
      <>
        <Prose style={{ width: 240 }}>
          <p>Narrow</p>
        </Prose>
        <Prose style={{ width: 900 }}>
          <p>Wide</p>
        </Prose>
      </>,
    );
    const [narrow, wide] = [...container.querySelectorAll('p')].map((p) => Number.parseFloat(style(p).fontSize));
    expect(narrow).toBeLessThan(wide!);
  });

  it('leaves marked parts alone and lets a class win', async () => {
    const { container } = await render(
      <Prose>
        <div data-not-prose>
          <a href="#a">Plain</a>
        </div>
        <ul className="list-none">
          <li>One</li>
        </ul>
      </Prose>,
    );
    expect(style(container.querySelector('a')!).textDecorationLine).toBe('none');
    expect(style(container.querySelector('ul')!).listStyleType).toBe('none');
  });

  it('keeps a long word and a wide table inside', async () => {
    const { container } = await render(
      <Prose style={{ width: 200 }}>
        <p>{'x'.repeat(200)}</p>
        <table>
          <tbody>
            <tr>
              {Array.from({ length: 12 }, (_, index) => (
                <td key={index}>Column</td>
              ))}
            </tr>
          </tbody>
        </table>
      </Prose>,
    );
    const prose = container.firstElementChild!;
    expect(prose.scrollWidth).toBeLessThanOrEqual(prose.clientWidth + 2);
  });
});
