import { StrictMode, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';

const demos = import.meta.glob<{ default: ComponentType }>('../src/*/*.demo.tsx');

/** What a server would send for a piece. */
export async function render(name: string): Promise<string> {
  const load = demos[`../src/${name}.demo.tsx`];
  if (!load) throw new Error(`There is no ${name}.demo.tsx`);
  const { default: Demo } = await load();
  return renderToString(
    <StrictMode>
      <Demo />
    </StrictMode>,
  );
}
