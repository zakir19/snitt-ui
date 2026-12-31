import { CheckIcon, CoffeeIcon } from 'lucide-react';
import { Link } from 'react-router';
import { COFFEE, MAKER } from '../lib/site.ts';
import { LogoMark } from '../ui/logo.tsx';
import { Head } from './head.tsx';
import type { HomeProps } from './page.tsx';

/** It costs nothing, and there is nothing behind it. */
export function Price({ components, blocks, pieces }: Pick<HomeProps, 'components' | 'blocks' | 'pieces'>) {
  const all = [
    `${components} components, as a package or as code`,
    `${blocks} finished screens with their code`,
    `${pieces} animated pieces`,
    'The theme engine and the command line',
    'The MIT licence: use it at work, change it, sell what you build',
  ];
  return (
    <section className="hm-section hm-price" data-tone="light" aria-labelledby="price">
      <i className="hm-nightfall" data-tone="dark" />
      <div className="hm-wide">
        <Head id="price" title="Free, and that is all of it">
          Every library has a page where you find out what you don’t get. This is ours.
        </Head>
        <div className="hm-plans">
          <article className="hm-plan">
            <h3>Free</h3>
            <p className="hm-sum">€0</p>
            <ul>
              {all.map((item) => (
                <li key={item}>
                  <CheckIcon aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/components" prefetch="intent" className="hm-pill hm-pill-large">
              Browse components
            </Link>
          </article>
          <article className="hm-plan hm-plan-none">
            <LogoMark className="hm-stamp" />
            <h3>Paid</h3>
            <p className="hm-sum">There isn’t one</p>
            <p>No pro version, no locked parts and no account. If you can see it on this site, you can have it.</p>
            {COFFEE ? (
              <>
                <p className="hm-maker">Snitt is made by {MAKER}. A coffee says thanks, and unlocks nothing.</p>
                <a href={COFFEE} target="_blank" rel="noopener" className="hm-pill hm-pill-large hm-coffee">
                  <CoffeeIcon aria-hidden="true" className="size-4" />
                  Buy me a coffee
                </a>
              </>
            ) : null}
          </article>
        </div>
      </div>
    </section>
  );
}
