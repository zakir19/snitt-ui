import './tailwind.css';
import './home.css';
import { useEffect } from 'react';
import { SkipLink } from '@snitt-ui/react/visually-hidden';
import { Checked } from './checked.tsx';
import { End } from './end.tsx';
import { Film } from './film.tsx';
import { Hero } from './hero.tsx';
import { Install } from './install.tsx';
import { Own } from './own.tsx';
import { Parts } from './parts.tsx';
import { Pieces } from './pieces.tsx';
import { Price } from './price.tsx';
import { Questions } from './questions.tsx';
import { Screens } from './screens.tsx';
import { ThemeEngine } from './theme.tsx';
import { Top } from './top.tsx';
import { Touch } from './touch.tsx';

/**
 * The home page: what the library is, working, in the visitor's own colour.
 * Why it looks and reads like this is in docs/design/home.md.
 */

export interface HomeProps {
  version: string;
  components: number;
  blocks: number;
  pieces: number;
  /** What a piece weighs, in words, measured when the site is built. */
  weight: string;
  /** How tall the pieces on this page are, in pixels. */
  heights: Record<string, number>;
  /** Every component by category. */
  groups: { title: string; items: { name: string; title: string }[] }[];
}

export function Home(props: HomeProps) {
  useEffect(() => {
    // The page has its own light and dark parts, whatever the documentation is set to.
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    root.classList.remove('dark');
    return () => {
      if (wasDark) root.classList.add('dark');
    };
  }, []);
  return (
    <div className="hm light">
      <SkipLink href="#content" />
      <Top />
      <main id="content">
        <Hero version={props.version} components={props.components} blocks={props.blocks} />
        <Film />
        <Touch />
        <Parts components={props.components} groups={props.groups} />
        <ThemeEngine />
        <Own />
        <Install />
        <Screens blocks={props.blocks} />
        <Pieces pieces={props.pieces} weight={props.weight} heights={props.heights} />
        <Checked version={props.version} />
        <Price components={props.components} blocks={props.blocks} pieces={props.pieces} />
        <Questions />
        <End version={props.version} />
      </main>
    </div>
  );
}
