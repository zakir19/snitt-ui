import { Link } from 'react-router';
import { COFFEE, MAKER, SOURCE } from '../lib/site.ts';
import { LogoMark } from '../ui/logo.tsx';
import { Horizon } from './horizon.tsx';
import { Start } from './start.tsx';

const FOOT: { to: string; title: string; isFile?: boolean }[] = [
  { to: '/components', title: 'Components' },
  { to: '/pieces', title: 'Pieces' },
  { to: '/blocks', title: 'Screens' },
  { to: '/themes', title: 'Themes' },
  { to: '/motion', title: 'Motion' },
  { to: '/docs/introduction', title: 'Guides' },
  { to: '/docs/accessibility', title: 'Accessibility' },
  { to: '/docs/agents', title: 'Agents' },
  { to: '/llms.txt', title: 'llms.txt', isFile: true },
  ...(SOURCE ? [{ to: SOURCE, title: 'GitHub', isFile: true }] : []),
  ...(COFFEE ? [{ to: COFFEE, title: 'Buy me a coffee', isFile: true }] : []),
];

export function End({ version }: { version: string }) {
  return (
    <section className="hm-end" data-tone="dark" aria-labelledby="end">
      <Horizon top={0.84} tall={300} />
      <div className="hm-wide">
        <div className="hm-end-words">
          <span className="hm-icon">
            <LogoMark />
          </span>
          <h2 id="end">Make it once, in your own colour</h2>
          <Start />
          <p className="hm-small">Free under the MIT licence. For React 19.2, with Tailwind or without.</p>
        </div>
        <footer className="hm-foot">
          <Link to="/" className="hm-brand group/brand" aria-label="Snitt, to the top">
            <LogoMark className="size-5" />
            Snitt
          </Link>
          <nav aria-label="Footer">
            {FOOT.map(({ to, title, isFile }) =>
              isFile ? (
                <a key={to} href={to} {...(to === COFFEE ? { target: '_blank', rel: 'noopener' } : null)}>
                  {title}
                </a>
              ) : (
                <Link key={to} to={to}>
                  {title}
                </Link>
              ),
            )}
          </nav>
          <p>
            Version {version}, made by {MAKER}. Snitt is Swedish for a cut.
          </p>
        </footer>
      </div>
    </section>
  );
}
