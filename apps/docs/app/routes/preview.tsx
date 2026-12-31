import { lazy, Suspense, type ComponentType } from 'react';
import { data } from 'react-router';
import type { Route } from './+types/preview.ts';
import { getBlock } from '../lib/data.server.ts';

const modules = import.meta.glob<{ default: ComponentType }>(['../../../../packages/react/src/blocks/*/*.tsx', '!**/*.test.tsx']);
const loaded = new Map(
  Object.entries(modules).map(([path, load]) => [path.replace(/^.*\/blocks\//, '').replace('.tsx', ''), lazy(load)] as const),
);

export async function loader({ params }: Route.LoaderArgs) {
  const block = await getBlock(params.name);
  if (!block) throw data(null, { status: 404 });
  return { name: block.name, title: block.title };
}

export const meta = ({ loaderData }: Route.MetaArgs) => [{ title: `${loaderData?.title ?? 'Block'}, Snitt` }, { name: 'robots', content: 'noindex' }];

export default function PreviewPage({ loaderData }: Route.ComponentProps) {
  const Block = loaded.get(`${loaderData.name}/${loaderData.name}`);
  // oxlint-disable-next-line react/static-components - looked up, made once when the page loads
  return <Suspense>{Block ? <Block /> : null}</Suspense>;
}
