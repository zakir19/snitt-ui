import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Markdown } from './markdown.tsx';
import { complete, createBlockLexer, decode, safeUrl } from './parse.ts';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const root = (): HTMLElement => document.querySelector('[data-slot=markdown]') as HTMLElement;
const all = (selector: string): HTMLElement[] => [...root().querySelectorAll<HTMLElement>(selector)];

describe('addresses', () => {
  it('refuses every way of running script', () => {
    for (const href of [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      '  javascript:alert(1)',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      '&#106;avascript:alert(1)',
      'javascript&colon;alert(1)',
      '\u0001javascript:alert(1)',
      'vbscript:x',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'blob:https://a.example/1',
    ]) {
      expect(safeUrl(href, 'link'), href).toBeUndefined();
      expect(safeUrl(href, 'image'), href).toBeUndefined();
    }
  });

  it('never mistakes another site for this one', () => {
    for (const href of ['//evil.example/a', '/\\evil.example/a', '\\\\evil.example/a', 'https:evil.example']) {
      const url = safeUrl(href, 'image');
      expect(url?.href.startsWith('/') && url.href.startsWith('//'), href).toBeFalsy();
      if (url && url.origin === undefined) expect(new URL(url.href, location.href).origin, href).toBe(location.origin);
    }
    expect(safeUrl('/.//evil.example', 'image')).toBeUndefined();
    expect(safeUrl('pictures/a.png', 'image')).toEqual({ href: '/pictures/a.png', origin: undefined });
    expect(safeUrl('data:image/svg+xml;base64,AAAA', 'image')).toBeUndefined();
  });

  it('decodes references', () => {
    expect(decode('a &amp; b &lt; &#x41; &#66; &nope;')).toBe('a & b < A B &nope;');
  });
});

describe('complete', () => {
  it.each([
    ['Hello **bold', 'Hello **bold**'],
    ['Hello **', 'Hello'],
    ['an *idea', 'an *idea*'],
    ['run `npm i', 'run `npm i`'],
    ['run `', 'run '],
    ['see [the no', 'see the no'],
    ['see [the note](https://a.ex', 'see the note'],
    ['look ![cat](https://a.example/c', 'look '],
    ['Text\n\n-', 'Text\n'],
    ['Title\n=', 'Title'],
    ['| a | b |\n| -', ''],
    ['| a | b |\n| --- | --- |\n| 1', '| a | b |\n| --- | --- |\n| 1'],
    ['a <span cla', 'a '],
    ['2 * 3 is 6', '2 * 3 is 6'],
    ['a < b and `x**` stays', 'a < b and `x**` stays'],
    ['* item', '* item'],
    ['- [ ] task', '- [ ] task'],
    ['```js\nconst a = "**";\n``', '```js\nconst a = "**";'],
  ])('%j', (input, output) => {
    expect(complete(input).trimEnd()).toBe(output.trimEnd());
  });
});

describe('the block lexer', () => {
  it('gives the same blocks bit by bit as all at once', () => {
    const source = '# Title\n\nOne\n\n- a\n\n- b\n\nText\n---\n\n```\ncode\n\nmore\n```\n\n| a |\n| - |\n| 1 |\n\nEnd **x**';
    const lex = createBlockLexer();
    for (let length = 1; length <= source.length; length += 1) {
      const slice = source.slice(0, length);
      const shape = (blocks: ReturnType<typeof lex>): string => blocks.tokens.map((token) => `${token.type}:${token.raw}`).join('|');
      expect(shape(lex(slice))).toBe(shape(createBlockLexer()(slice)));
    }
  });
});

describe('Markdown', () => {
  it('turns no HTML into elements and no script into a link', async () => {
    await render(
      <Markdown>
        {[
          '<script>window.__ran = 1</script>',
          '<img src=x onerror="window.__ran = 2">',
          'inline <b onclick="x">bold</b> here<br>next <!-- hidden -->',
          '[a](javascript:alert(1)) [b](data:text/html,x)',
          '<javascript:alert(1)>',
          '[ref]\n\n[ref]: javascript:alert(1)',
          '| <iframe src=//evil.example> |\n| - |\n| x |',
        ].join('\n\n')}
      </Markdown>,
    );
    await expect.poll(() => root().textContent).toContain('bold');
    expect(all('script, img, b, iframe, a')).toEqual([]);
    expect(root().textContent).toContain('<script>');
    expect(root().textContent).not.toContain('hidden');
  });

  it('loads pictures only from named sites', async () => {
    const pixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    await render(
      <Markdown imageOrigins={['https://cdn.shop.example']}>
        {`![a](https://evil.example/p.png?secret=1) ![b](https://cdn.shop.example/b.png) ![c](${pixel}) ![d](//evil.example/d.png)`}
      </Markdown>,
    );
    await expect.poll(() => all('img').length).toBe(2);
    expect(all('img').map((img) => img.getAttribute('src'))).toEqual(['https://cdn.shop.example/b.png', pixel]);
    await expect.element(page.getByRole('link', { name: 'Image: a (evil.example)' })).toHaveAttribute('rel', 'noopener noreferrer nofollow');
  });

  it('never puts a link inside a link, and holds back pictures written by reference', async () => {
    await render(
      <Markdown>
        {'[![logo](https://evil.example/p.png)](https://shop.example) ![r][pic] <javascript:alert(1)>\n\n[pic]: https://evil.example/r.png'}
      </Markdown>,
    );
    await expect.element(page.getByRole('link', { name: 'Image: logo' })).toHaveAttribute('href', 'https://shop.example/');
    expect(all('img')).toEqual([]);
    expect(all('a a')).toEqual([]);
    expect(all('a').map((a) => a.getAttribute('href'))).toEqual(['https://shop.example/', 'https://evil.example/r.png']);
  });

  it('can keep links to named sites', async () => {
    await render(<Markdown linkOrigins={['https://shop.example']}>{'[in](https://shop.example/a) [out](https://evil.example)'}</Markdown>);
    await expect.element(page.getByRole('link', { name: 'in' })).toBeVisible();
    expect(page.getByRole('link', { name: 'out' }).query()).toBeNull();
    expect(root().textContent).toContain('out');
  });

  it('draws headings, lists, tasks, tables and code', async () => {
    await render(<Markdown>{'# A\n\n3. three\n\n- [x] yes\n- [ ] no\n\n| n |\n| -: |\n| 1 |\n\n```ts meta\nx\n```\n\na &amp; b[^1]\n\n[^1]: note'}</Markdown>);
    await expect.element(page.getByRole('heading', { name: 'A', level: 1 })).toBeVisible();
    expect(all('ol')[0]?.getAttribute('start')).toBe('3');
    await expect.element(page.getByRole('img', { name: 'Done' })).toBeVisible();
    await expect.element(page.getByRole('img', { name: 'To do' })).toBeVisible();
    await expect.element(page.getByRole('cell', { name: '1' })).toBeVisible();
    await expect.element(page.getByRole('group', { name: 'Code, ts, 1 line' })).toBeVisible();
    expect(root().textContent).toContain('a & b[^1]');
    expect(root().textContent).toContain('[^1]: note');
    expect(all('input')).toEqual([]);
  });

  it('follows the direction of each block', async () => {
    await render(<Markdown>{'Hello\n\nمرحبا'}</Markdown>);
    await expect.poll(() => all('p').map((p) => getComputedStyle(p).direction)).toEqual(['ltr', 'rtl']);
  });

  it('keeps finished blocks while a reply streams in', async () => {
    const full = 'First block.\n\nSecond **block** grows and [links](https://a.example) out.\n\n| a |\n| - |\n| 1 |';
    let flashed = '';
    function Example() {
      const [length, setLength] = useState(14);
      return (
        <>
          <button type="button" onClick={() => setLength((current) => current + 3)}>
            More
          </button>
          <Markdown streaming={length < full.length}>{full.slice(0, length)}</Markdown>
        </>
      );
    }
    await render(<Example />);
    await expect.poll(() => all('p').length).toBe(1);
    const first = all('p')[0];
    const watch = new MutationObserver(() => {
      flashed += /\*\*|\]\(|\|/.exec(root().textContent ?? '')?.[0] ?? '';
    });
    watch.observe(root(), { subtree: true, childList: true, characterData: true });
    const more = page.getByRole('button', { name: 'More' });
    for (let step = 0; step < 30; step += 1) await more.click();
    await expect.poll(() => all('table').length).toBe(1);
    watch.disconnect();
    expect(flashed).toBe('');
    expect(all('p')[0]).toBe(first);
  });

  it('takes your own elements', async () => {
    await render(<Markdown components={{ a: (props) => <a {...props} data-mine="" /> }}>{'[x](/a)'}</Markdown>);
    await expect.element(page.getByRole('link', { name: 'x' })).toHaveAttribute('data-mine');
  });

  it('survives nesting that would break a reader', async () => {
    for (const source of [`${'>'.repeat(20000)} deep`, `${'- '.repeat(3000)}deep`, `${'>'.repeat(200)} deep`]) {
      const screen = await render(<Markdown>{source}</Markdown>);
      await expect.poll(() => root().textContent).toContain('deep');
      await screen.unmount();
    }
    expect(complete(`${'['.repeat(40000)}x`).length).toBeGreaterThan(39000);
  });

  it('copes with a long table', async () => {
    await render(<Markdown>{`| n |\n| - |\n${Array.from({ length: 2000 }, (_, index) => `| ${index} |`).join('\n')}`}</Markdown>);
    await expect.poll(() => all('tr').length).toBe(2001);
  });
});
