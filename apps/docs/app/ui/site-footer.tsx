import { Link } from 'react-router';
import { COFFEE, MAKER, SOURCE } from '../lib/site.ts';
import type { SiteData } from '../routes/site.tsx';
import { LogoMark } from './logo.tsx';
import { SpeedControl } from './speed-control.tsx';

const linkClass = 'rounded-sm text-muted-foreground transition-colors duration-120 sn-focus hover:text-foreground';

export function SiteFooter({ data }: { data: SiteData }) {
  return (
    <footer className="mx-auto mt-24 grid max-w-[96rem] page-cut px-3 pb-3 text-sm sm:px-5 sm:pb-5 lg:grid-cols-[1.4fr_1fr_1fr]">
      <section aria-label="Speed" className="page-piece grid content-between gap-10 rounded-t-3xl p-6 sm:p-8 lg:rounded-se-lg lg:rounded-es-3xl">
        <div className="grid justify-items-start gap-3">
          <h2 className="text-lg font-semibold">See how it moves</h2>
          <p className="max-w-sm text-muted-foreground">Slow the whole site down, then go back and press something.</p>
          <SpeedControl />
        </div>
        <div className="grid gap-2 text-muted-foreground">
          <p className="flex items-center gap-2">
            <LogoMark className="size-4 text-foreground" />
            Snitt {data.version}. MIT licence, all of it.
          </p>
          <p>
            Made by {MAKER}.{' '}
            {COFFEE ? (
              <a href={COFFEE} target="_blank" rel="noopener" className="rounded-sm text-foreground underline underline-offset-4 sn-focus">
                Buy me a coffee
              </a>
            ) : null}
          </p>
        </div>
      </section>
      <nav aria-label="Guides" className="page-piece grid content-start gap-4 p-6 sm:p-8">
        <h2 className="font-semibold">Guides</h2>
        <ul className="grid gap-2.5">
          {data.guides.slice(0, 7).map(({ name, title }) => (
            <li key={name}>
              <Link to={`/docs/${name}`} className={linkClass}>
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="For agents and tools" className="page-piece grid content-start gap-4 rounded-b-3xl p-6 sm:p-8 lg:rounded-se-3xl lg:rounded-es-lg">
        <h2 className="font-semibold">For agents and tools</h2>
        <ul className="grid gap-2.5">
          <li>
            <Link to="/docs/agents" className={linkClass}>
              Coding agents
            </Link>
          </li>
          {[
            ['/llms.txt', 'llms.txt'],
            ['/llms-full.txt', 'Everything in one file'],
            ['/r/registry.json', 'shadcn registry'],
            ...(SOURCE ? [[SOURCE, 'Source on GitHub']] : []),
          ].map(([href, title]) => (
            <li key={href}>
              <a href={href} className={linkClass}>
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
