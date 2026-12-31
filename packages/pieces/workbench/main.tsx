import { StrictMode, type ComponentType } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import type { PieceMeta } from '../src/kit/meta.ts';
import './workbench.css';

/**
 * One piece on an empty stage, straight from source.
 *
 *   /?p=text/ink-rise                 a piece
 *   &theme=dark &dir=rtl &ssr         dark, right to left, started from server markup
 *   /                                 the list
 */
const demos = import.meta.glob<{ default: ComponentType; meta: PieceMeta }>('../src/*/*.demo.tsx');

declare global {
  interface Window {
    stage?: { root: Root; problems: string[] };
  }
}

const query = new URLSearchParams(location.search);
const name = query.get('p');
document.documentElement.className = query.get('theme') ?? 'light';
document.documentElement.dir = query.get('dir') ?? 'ltr';
const container = document.getElementById('root') as HTMLElement;

if (name) {
  const load = demos[`../src/${name}.demo.tsx`];
  if (!load) throw new Error(`There is no ${name}.demo.tsx`);
  const { default: Demo, meta } = await load();
  container.className = 'stage';
  container.style.height = `${meta.height ?? 280}px`;
  container.toggleAttribute('data-bleed', Boolean(meta.bleed));
  const problems: string[] = [];
  const page = (
    <StrictMode>
      <Demo />
    </StrictMode>
  );
  if (query.has('ssr')) {
    const answer = await fetch(`/__ssr?p=${encodeURIComponent(name)}`);
    const markup = await answer.text();
    if (!answer.ok) throw new Error(`On the server: ${markup}`);
    container.innerHTML = /<body>([\s\S]*)<\/body>/.exec(markup)?.[1] ?? '';
    window.stage = { root: hydrateRoot(container, page, { onRecoverableError: (error) => problems.push(String(error)) }), problems };
  } else {
    const root = createRoot(container);
    root.render(page);
    window.stage = { root, problems };
  }
} else {
  createRoot(container).render(
    <ul style={{ columns: '4 200px', padding: 24, margin: 0, listStyle: 'none' }}>
      {Object.keys(demos).map((path) => {
        const piece = path.replace('../src/', '').replace('.demo.tsx', '');
        return (
          <li key={piece}>
            <a href={`?p=${piece}`}>{piece}</a>
          </li>
        );
      })}
    </ul>,
  );
}
container.dataset.ready = '';
