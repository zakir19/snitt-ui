import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Reveal, RevealGroup } from './reveal.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const waiting = (id: string) => () => page.getByTestId(id).element().getAttribute('data-reveal');
const opacity = (id: string) => () => getComputedStyle(page.getByTestId(id).element()).opacity;

function Page({ children }: { children?: React.ReactNode }) {
  return (
    <div data-testid="scroller" style={{ height: 200, overflowY: 'auto' }}>
      <Reveal data-testid="first" style={{ height: 80 }}>
        First
      </Reveal>
      <div style={{ height: 400 }} />
      {children}
      <Reveal data-testid="later" style={{ height: 80 }}>
        <button type="button">Later</button>
      </Reveal>
    </div>
  );
}

const scroller = () => page.getByTestId('scroller').element() as HTMLElement;

describe('Reveal', () => {
  it('leaves the first screen alone and brings the rest in when it is reached, once', async () => {
    await render(<Page />);
    await expect.poll(waiting('later')).toBe('waiting');
    expect(waiting('first')()).toBeNull();
    expect(opacity('later')()).toBe('0');
    scroller().scrollTop = 9999;
    await expect.poll(waiting('later')).toBeNull();
    await expect.poll(opacity('later')).toBe('1');
    scroller().scrollTop = 0;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(waiting('later')()).toBeNull();
  });

  it('is visible in the markup from the server', () => {
    const markup = renderToString(<Reveal>Text</Reveal>);
    expect(markup).not.toContain('data-reveal=');
  });

  it('shows at once when focus moves into it', async () => {
    await render(<Page />);
    await expect.poll(waiting('later')).toBe('waiting');
    page.getByRole('button', { name: 'Later' }).element().focus({ preventScroll: true });
    expect(waiting('later')()).toBeNull();
  });

  it('starts the members of a group one after the other', async () => {
    await render(
      <Page>
        <RevealGroup style={{ display: 'flex' }}>
          {['a', 'b', 'c'].map((id) => (
            <Reveal key={id} data-testid={id} style={{ height: 60 }}>
              {id}
            </Reveal>
          ))}
        </RevealGroup>
      </Page>,
    );
    await expect.poll(waiting('c')).toBe('waiting');
    scroller().scrollTop = 420;
    await expect.poll(waiting('c')).toBeNull();
    const delays = ['a', 'b', 'c'].map((id) => page.getByTestId(id).element().getAnimations()[0]?.effect?.getTiming().delay);
    expect(delays).toEqual([0, 25, 50]);
  });

  it('only fades with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Page />);
    await expect.poll(waiting('later')).toBe('waiting');
    scroller().scrollTop = 9999;
    await expect.poll(waiting('later')).toBeNull();
    expect(page.getByTestId('later').element().getAnimations()).toHaveLength(1);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });
});
